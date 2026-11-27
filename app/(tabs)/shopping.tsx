import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';
import {
  ShoppingLine,
  fetchShoppingList,
  addCustomItem,
  toggleItemChecked,
  deleteShoppingItem,
  clearCheckedItems,
  syncShoppingListFromPlan,
  groupShoppingLinesByCategory,
  CATEGORY_ORDER,
  normalizeCategory,
} from '@/lib/shoppingList';
import { getMondayOfWeek, formatLocalDate } from '@/lib/mealPlan';
import { toast } from '@/store/toast';
import { haptic } from '@/lib/haptics';

export default function ShoppingScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 800;
  const { colors: themeColors, isDark } = useAppTheme();

  const [items, setItems] = useState<ShoppingLine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Modals & Collapsible state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  // Quick custom item input
  const [customName, setCustomName] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [customCategory, setCustomCategory] = useState('Produce');
  const [isInputExpanded, setIsInputExpanded] = useState(false);

  // Load shopping list
  const loadShoppingData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const data = await fetchShoppingList();
      setItems(data);
    } catch (err: any) {
      console.error('[ShoppingScreen] Failed to load shopping list:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadShoppingData();
  }, [loadShoppingData]);

  // Re-fetch when tab is focused (e.g. after generating from Planner tab)
  useFocusEffect(
    useCallback(() => {
      loadShoppingData();
    }, [loadShoppingData])
  );

  // Group items by category and sort checked items to the bottom
  const groupedItems = useMemo(() => {
    const rawGrouped = groupShoppingLinesByCategory(items);
    const sortedGrouped: Record<string, ShoppingLine[]> = {};

    for (const [cat, catItems] of Object.entries(rawGrouped)) {
      // Unchecked items first, then checked items at the bottom
      const unchecked = catItems.filter((i) => !i.checked);
      const checked = catItems.filter((i) => i.checked);
      sortedGrouped[cat] = [...unchecked, ...checked];
    }

    return sortedGrouped;
  }, [items]);

  // Metrics
  const totalCount = items.length;
  const completedCount = items.filter((i) => i.checked).length;
  const remainingCount = totalCount - completedCount;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  // Toggle Collapse of a Category
  const toggleCategoryCollapse = (category: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  // Toggle item check status (Optimistic update)
  const handleToggleItem = async (item: ShoppingLine) => {
    if (!item.id) return;

    haptic.light();
    const prevChecked = Boolean(item.checked);
    const nextChecked = !prevChecked;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, checked: nextChecked } : i))
    );

    try {
      await toggleItemChecked(item.id, prevChecked);
    } catch (err) {
      // Rollback on failure
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, checked: prevChecked } : i))
      );
      Alert.alert('Error', 'Could not update item. Please try again.');
    }
  };

  // Delete item with confirmation and Undo Toast
  const handleDeleteItem = async (item: ShoppingLine) => {
    if (!item.id) return;

    const performDelete = async () => {
      // Optimistic delete
      haptic.medium();
      setItems((prev) => prev.filter((i) => i.id !== item.id));

      toast.undo(`Removed "${item.name}"`, async () => {
        try {
          const restored = await addCustomItem(
            item.name,
            item.amount,
            item.unit,
            item.category
          );
          setItems((prev) => [restored, ...prev]);
          haptic.success();
        } catch (undoErr) {
          console.error('Failed to restore shopping item:', undoErr);
        }
      });

      try {
        await deleteShoppingItem(item.id!);
      } catch (err: any) {
        Alert.alert('Error', 'Failed to delete item.');
        loadShoppingData();
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Remove "${item.name}" from shopping list?`)) {
        await performDelete();
      }
    } else {
      Alert.alert('Remove Item', `Remove "${item.name}" from shopping list?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: performDelete },
      ]);
    }
  };

  // Clear all checked items
  const handleClearChecked = async () => {
    const performClear = async () => {
      haptic.medium();
      setItems((prev) => prev.filter((i) => !i.checked));
      toast.info('Completed items cleared from list');
      try {
        await clearCheckedItems();
      } catch (err) {
        Alert.alert('Error', 'Failed to clear checked items.');
        loadShoppingData();
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Clear all completed items from your list?')) {
        await performClear();
      }
    } else {
      Alert.alert('Clear Completed', 'Clear all checked items from your shopping list?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: performClear },
      ]);
    }
  };

  // Add custom manual item
  const handleAddCustomItem = async () => {
    if (!customName.trim()) return;

    try {
      setIsAdding(true);
      const parsedAmount = customAmount.trim() ? parseFloat(customAmount.trim()) : null;
      const newItem = await addCustomItem(
        customName.trim(),
        parsedAmount,
        customUnit.trim() || null,
        customCategory
      );

      setItems((prev) => [newItem, ...prev]);
      haptic.success();
      toast.success(`Added "${customName.trim()}" to list!`);
      setCustomName('');
      setCustomAmount('');
      setCustomUnit('');
      setIsInputExpanded(false);
    } catch (err: any) {
      console.error('[ShoppingScreen] Add custom item failed:', err);
      Alert.alert('Error', err?.message || 'Could not add custom item.');
    } finally {
      setIsAdding(false);
    }
  };

  // Generate from this week's meal plan
  const handleGenerateFromPlan = async () => {
    setShowConfirmModal(false);
    setIsSyncing(true);

    try {
      const today = new Date();
      const monday = getMondayOfWeek(today);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 12, 0, 0);

      const startStr = formatLocalDate(monday);
      const endStr = formatLocalDate(sunday);

      const updated = await syncShoppingListFromPlan(startStr, endStr);
      setItems(updated);
    } catch (err: any) {
      console.error('[ShoppingScreen] Generate from plan failed:', err);
      Alert.alert('Generate Shopping List', err?.message || 'Could not generate shopping list.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Category Icon helper
  const getCategoryIcon = (category: string): keyof typeof Ionicons.glyphMap => {
    switch (category) {
      case 'Produce':
        return 'leaf';
      case 'Dairy & Eggs':
        return 'egg';
      case 'Meat & Seafood':
        return 'fish';
      case 'Pantry & Grains':
        return 'nutrition';
      case 'Bakery':
        return 'pizza';
      case 'Frozen':
        return 'snow';
      case 'Spices & Seasonings':
        return 'flame';
      default:
        return 'basket';
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <View style={[styles.container, isDesktop && styles.containerWide]}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerTextGroup}>
            <Text style={[styles.title, { color: themeColors.text }]}>Shopping List</Text>
            <Text style={[styles.subtitle, { color: themeColors.muted }]}>
              {totalCount === 0
                ? 'Your list is empty'
                : `${completedCount} of ${totalCount} items gathered`}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Button
              label={isSyncing ? 'Generating...' : 'Plan Sync'}
              variant="primary"
              size="sm"
              loading={isSyncing}
              disabled={isSyncing}
              onPress={() => setShowConfirmModal(true)}
              leftIcon={<Ionicons name="sparkles" size={16} color={colors.white} />}
            />
          </View>
        </View>

        {/* Progress Card (Large text for store use) */}
        {totalCount > 0 && (
          <Card
            style={[
              styles.progressCard,
              {
                backgroundColor: isDark ? '#1E1916' : '#FFFFFF',
                borderColor: isDark ? '#38302B' : '#FFE8DC',
              },
            ]}
            interactive={false}
            elevation="subtle"
          >
            <View style={styles.progressTopRow}>
              <View>
                <Text style={[styles.progressLargeText, { color: isDark ? '#FFFFFF' : '#1A1412' }]}>
                  {completedCount} of {totalCount} items done
                </Text>
                <Text style={[styles.progressRemainingText, { color: isDark ? '#A89E96' : '#8C7D73' }]}>
                  {remainingCount === 0 ? '🎉 All items in your cart!' : `${remainingCount} items remaining`}
                </Text>
              </View>

              {completedCount > 0 && (
                <Pressable
                  onPress={handleClearChecked}
                  style={({ pressed }) => [styles.clearDoneButton, pressed && { opacity: 0.7 }]}
                >
                  <Ionicons name="checkmark-done" size={16} color={colors.danger} />
                  <Text style={styles.clearDoneText}>Clear Checked</Text>
                </Pressable>
              )}
            </View>

            <View style={[styles.progressBarTrack, { backgroundColor: isDark ? '#2D2520' : '#F7F3EE' }]}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progressPercent}%` as any, backgroundColor: themeColors.primary },
                  progressPercent === 100 && { backgroundColor: colors.success },
                ]}
              />
            </View>
          </Card>
        )}

        {/* Quick Add Custom Item Section */}
        <Card
          style={[
            styles.quickAddCard,
            {
              backgroundColor: isDark ? '#1E1916' : '#FFFFFF',
              borderColor: isDark ? '#38302B' : '#EFE7DC',
            },
          ]}
          interactive={false}
          elevation="subtle"
        >
          <View style={styles.quickAddRow}>
            <Ionicons name="add-circle" size={24} color={themeColors.primary} style={{ marginRight: spacing.xs }} />
            <TextInput
              placeholder="Add item (e.g. Apples, Oat milk, Bread)..."
              placeholderTextColor={isDark ? '#8A7E77' : '#8C7D73'}
              value={customName}
              onChangeText={setCustomName}
              style={[styles.quickAddInput, { color: isDark ? '#FFFFFF' : '#1A1412' }]}
              returnKeyType="done"
              onSubmitEditing={handleAddCustomItem}
            />
            {customName.trim().length > 0 && (
              <Button
                label="Add"
                variant="primary"
                size="sm"
                loading={isAdding}
                onPress={handleAddCustomItem}
                style={styles.quickAddSubmitBtn}
              />
            )}
          </View>

          {/* Expandable Category & Amount Row */}
          {(isInputExpanded || customName.trim().length > 0) && (
            <View style={[styles.customExpandedRow, { borderTopColor: isDark ? '#38302B' : '#EFE7DC' }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryPillsScroll}>
                {CATEGORY_ORDER.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setCustomCategory(cat)}
                    style={[
                      styles.categoryPill,
                      { backgroundColor: isDark ? '#2D2520' : '#F7F3EE' },
                      customCategory === cat && { backgroundColor: themeColors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryPillText,
                        { color: customCategory === cat ? colors.white : isDark ? '#D4C9C1' : '#594B42' },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.amountUnitInputsRow}>
                <TextInput
                  placeholder="Qty (e.g. 2)"
                  placeholderTextColor={isDark ? '#8A7E77' : '#8C7D73'}
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  keyboardType="numeric"
                  style={[
                    styles.smallInput,
                    {
                      backgroundColor: isDark ? '#2D2520' : '#F7F3EE',
                      color: isDark ? '#FFFFFF' : '#1A1412',
                      borderColor: isDark ? '#38302B' : '#EFE7DC',
                    },
                  ]}
                />
                <TextInput
                  placeholder="Unit (e.g. piece, g, cup)"
                  placeholderTextColor={isDark ? '#8A7E77' : '#8C7D73'}
                  value={customUnit}
                  onChangeText={setCustomUnit}
                  style={[
                    styles.smallInput,
                    {
                      flex: 1.5,
                      backgroundColor: isDark ? '#2D2520' : '#F7F3EE',
                      color: isDark ? '#FFFFFF' : '#1A1412',
                      borderColor: isDark ? '#38302B' : '#EFE7DC',
                    },
                  ]}
                />
              </View>
            </View>
          )}
        </Card>

        {/* Main List Body */}
        {isLoading && items.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading your grocery list...</Text>
          </View>
        ) : totalCount === 0 ? (
          <ScrollView
            contentContainerStyle={styles.emptyScroll}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadShoppingData(true)}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            <EmptyState
              icon="cart-outline"
              title="Shopping List is Empty"
              message="No ingredients in your cart yet. Automatically generate a smart checklist from your weekly meal plan, or add custom items."
              actionLabel="Generate from this week's plan"
              onAction={() => setShowConfirmModal(true)}
              style={styles.emptyContainer}
            />
          </ScrollView>
        ) : (
          <ScrollView
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => loadShoppingData(true)}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {Object.entries(groupedItems).map(([category, catItems]) => {
              const isCollapsed = Boolean(collapsedCategories[category]);
              const catCompleted = catItems.filter((i) => i.checked).length;
              const catTotal = catItems.length;

              return (
                <View key={category} style={styles.categorySection}>
                  {/* Collapsible Category Header with Big Tap Target */}
                  <Pressable
                    onPress={() => toggleCategoryCollapse(category)}
                    style={({ pressed }) => [
                      styles.categoryHeaderBtn,
                      {
                        backgroundColor: isDark ? '#1E1916' : '#FFFFFF',
                        borderColor: isDark ? '#38302B' : '#EFE7DC',
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <View style={[styles.categoryIconCircle, { backgroundColor: isDark ? '#332720' : '#FFF0E6' }]}>
                      <Ionicons
                        name={getCategoryIcon(category)}
                        size={18}
                        color={themeColors.primary}
                      />
                    </View>
                    <Text style={[styles.categoryTitle, { color: isDark ? '#FFFFFF' : '#1A1412' }]}>{category}</Text>
                    <View style={[styles.categoryCountBadge, { backgroundColor: isDark ? '#2D2520' : '#F7F3EE' }]}>
                      <Text style={[styles.categoryCountText, { color: isDark ? '#D4C9C1' : '#8C7D73' }]}>
                        {catCompleted}/{catTotal}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }} />

                    <Ionicons
                      name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                      size={20}
                      color={isDark ? '#A89E96' : '#8C7D73'}
                    />
                  </Pressable>

                  {/* Item List (Hidden if collapsed) */}
                  {!isCollapsed && (
                    <View
                      style={[
                        styles.itemsWrapper,
                        {
                          backgroundColor: isDark ? '#1E1916' : '#FFFFFF',
                          borderColor: isDark ? '#38302B' : '#EFE7DC',
                        },
                      ]}
                    >
                      {catItems.map((item, index) => {
                        const isChecked = Boolean(item.checked);

                        return (
                          <View
                            key={item.id || `${item.name}-${index}`}
                            style={[
                              styles.itemRow,
                              {
                                backgroundColor: isDark ? '#1E1916' : '#FFFFFF',
                                borderBottomColor: isDark ? '#38302B' : '#EFE7DC',
                              },
                              isChecked && { backgroundColor: isDark ? '#161210' : '#FAF8F5' },
                              index === catItems.length - 1 && { borderBottomWidth: 0 },
                            ]}
                          >
                            {/* Tap Target 1: Large Checkbox & Details */}
                            <Pressable
                              onPress={() => handleToggleItem(item)}
                              hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }}
                              style={({ pressed }) => [
                                styles.itemMainTapArea,
                                pressed && { opacity: 0.7 },
                              ]}
                            >
                              <View
                                style={[
                                  styles.checkbox,
                                  { borderColor: isDark ? '#4E443E' : '#D8D1C9' },
                                  isChecked && styles.checkboxChecked,
                                ]}
                              >
                                {isChecked && (
                                  <Ionicons name="checkmark" size={18} color={colors.white} />
                                )}
                              </View>

                              <View style={styles.itemDetails}>
                                <Text
                                  style={[
                                    styles.itemName,
                                    { color: isDark ? '#FFFFFF' : '#1A1412' },
                                    isChecked && [styles.itemNameChecked, { color: isDark ? '#7E726A' : '#9E9086' }],
                                  ]}
                                  numberOfLines={2}
                                >
                                  {item.name}
                                </Text>

                                <View style={styles.itemMetaRow}>
                                  {item.isCustom ? (
                                    <View style={[styles.customBadge, { backgroundColor: isDark ? '#1E293B' : '#EBF5FF' }]}>
                                      <Text style={[styles.customBadgeText, { color: isDark ? '#60A5FA' : '#0066CC' }]}>Custom Item</Text>
                                    </View>
                                  ) : item.recipeNames && item.recipeNames.length > 0 ? (
                                    <Text style={[styles.itemRecipeSource, { color: isDark ? '#A89E96' : '#8C7D73' }]} numberOfLines={1}>
                                      from {item.recipeNames.join(', ')}
                                    </Text>
                                  ) : null}
                                </View>
                              </View>
                            </Pressable>

                            {/* Amount Badge */}
                            <View
                              style={[
                                styles.amountBadge,
                                {
                                  backgroundColor: isDark ? '#2D2520' : '#F7F3EE',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.itemAmountText,
                                  { color: isDark ? '#FFFFFF' : '#3D312A' },
                                  isChecked && [styles.itemAmountTextChecked, { color: isDark ? '#7E726A' : '#9E9086' }],
                                ]}
                              >
                                {item.displayAmount}
                              </Text>
                            </View>

                            {/* Tap Target 2: Delete Item (Big 44px tap target) */}
                            <Pressable
                              onPress={() => handleDeleteItem(item)}
                              hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                              style={({ pressed }) => [
                                styles.deleteBtn,
                                pressed && { opacity: 0.5 },
                              ]}
                            >
                              <Ionicons name="trash-outline" size={18} color={colors.danger} />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )}

        {/* Generate Confirm Modal Sheet */}
        <Modal
          visible={showConfirmModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowConfirmModal(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowConfirmModal(false)}
          >
            <Pressable style={[styles.modalCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]} onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalIconCircle, { backgroundColor: themeColors.surfaceVariant }]}>
                <Ionicons name="sparkles" size={28} color={themeColors.primary} />
              </View>

              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Generate Shopping List?</Text>
              <Text style={[styles.modalMessage, { color: themeColors.muted }]}>
                This will scan your scheduled meal plan for this week (Monday through Sunday), scale ingredients to your planned servings, and combine identical items.
              </Text>
              <Text style={[styles.modalSubMessage, { color: themeColors.primary }]}>
                ✨ Any custom items you added will be preserved.
              </Text>

              <View style={styles.modalActionsRow}>
                <Button
                  label="Cancel"
                  variant="outline"
                  size="md"
                  onPress={() => setShowConfirmModal(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Generate List"
                  variant="primary"
                  size="md"
                  onPress={handleGenerateFromPlan}
                  style={{ flex: 1 }}
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  containerWide: {
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  headerTextGroup: {
    flex: 1,
    minWidth: 160,
    marginRight: spacing.sm,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: typography.sizes.xs + 1,
    color: colors.muted,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  progressCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: '#FFE8DC',
  },
  progressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  progressLargeText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  progressRemainingText: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
  },
  clearDoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    backgroundColor: '#FFEBEB',
  },
  clearDoneText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.danger,
  },
  progressBarTrack: {
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  quickAddCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickAddInput: {
    flex: 1,
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  quickAddSubmitBtn: {
    marginLeft: spacing.xs,
  },
  customExpandedRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  categoryPillsScroll: {
    gap: 6,
    paddingBottom: 4,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
  },
  categoryPillActive: {
    backgroundColor: colors.primary,
  },
  categoryPillText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.text,
    fontWeight: typography.weights.medium,
  },
  categoryPillTextActive: {
    color: colors.white,
    fontWeight: typography.weights.bold,
  },
  amountUnitInputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  smallInput: {
    flex: 1,
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: typography.sizes.xs,
    color: colors.text,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  emptyScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.card,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: 120,
    gap: spacing.md,
  },
  categorySection: {
    gap: 6,
  },
  categoryHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  categoryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  categoryTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    color: colors.text,
  },
  categoryCountBadge: {
    marginLeft: spacing.xs,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
  },
  categoryCountText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
    color: colors.muted,
  },
  itemsWrapper: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemRowChecked: {
    backgroundColor: '#FAF8F5',
  },
  itemMainTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  itemDetails: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  itemName: {
    fontSize: typography.sizes.md - 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    lineHeight: 22,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: colors.muted,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  customBadge: {
    backgroundColor: '#EBF5FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  customBadgeText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: '#0066CC',
  },
  itemRecipeSource: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
  },
  amountBadge: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
  },
  itemAmountText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    color: colors.primary,
  },
  itemAmountTextChecked: {
    color: colors.muted,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    ...shadows.card,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: typography.sizes.sm,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 20,
  },
  modalSubMessage: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontWeight: typography.weights.semibold,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
    width: '100%',
  },
});
