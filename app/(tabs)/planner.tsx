import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import {
  formatLocalDate,
  getMondayOfWeek,
  getWeekDays,
  formatWeekHeader,
  getWeekPlan,
  upsertMeal,
  updateMealServings,
  removeMeal,
  DayInfo,
} from '@/lib/mealPlan';
import { getRecipes } from '@/lib/db';
import { MealPlanWithRecipe, MealType, RecipeWithIngredients } from '@/types/database';
import { syncShoppingListFromPlan } from '@/lib/shoppingList';
import { toast } from '@/store/toast';
import { haptic } from '@/lib/haptics';
import { useAppTheme } from '@/store/theme';

const MEAL_SLOTS: Array<{
  type: MealType;
  label: string;
  emoji: string;
  timeRange: string;
}> = [
  { type: 'breakfast', label: 'Breakfast', emoji: '🥞', timeRange: '7:00 AM - 9:00 AM' },
  { type: 'lunch', label: 'Lunch', emoji: '🥗', timeRange: '12:30 PM - 2:00 PM' },
  { type: 'dinner', label: 'Dinner', emoji: '🍝', timeRange: '7:00 PM - 9:00 PM' },
  { type: 'snack', label: 'Snack', emoji: '🍎', timeRange: 'Anytime Healthy Bite' },
];

const FALLBACK_RECIPE_IMAGE =
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&w=600&q=80';

export default function PlannerScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors: themeColors, isDark } = useAppTheme();
  const isDesktop = width >= 800;

  const dayPillWidth = useMemo(() => {
    if (isDesktop) return 56;
    const available = width - spacing.md * 2 - 36;
    return Math.max(38, Math.floor(available / 7));
  }, [width, isDesktop]);

  // Selected week's Monday
  const [currentMonday, setCurrentMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  // Selected date string (YYYY-MM-DD)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => formatLocalDate(new Date()));

  // Meal plans for the current week
  const [weekPlans, setWeekPlans] = useState<MealPlanWithRecipe[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Available user recipes for picker
  const [availableRecipes, setAvailableRecipes] = useState<RecipeWithIngredients[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);

  // Picker Modal State
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [targetSlot, setTargetSlot] = useState<MealType>('dinner');
  const [searchQuery, setSearchQuery] = useState('');

  // Three-dots options menu modal
  const [activeMenuMeal, setActiveMenuMeal] = useState<MealPlanWithRecipe | null>(null);

  // Toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isGeneratingShopping, setIsGeneratingShopping] = useState(false);

  // Swipe detection coordinates for mobile
  const touchStartX = useRef<number>(0);

  // Compute 7-day strip
  const weekDays: DayInfo[] = useMemo(() => getWeekDays(currentMonday), [currentMonday]);
  const weekHeaderTitle: string = useMemo(() => formatWeekHeader(currentMonday), [currentMonday]);

  // Start & End dates of the current week (YYYY-MM-DD)
  const startDateStr = weekDays[0].dateStr;
  const endDateStr = weekDays[6].dateStr;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Fetch week's meal plans from Supabase
  const loadWeekPlan = useCallback(async () => {
    try {
      setIsLoadingPlans(true);
      setErrorMessage(null);
      const data = await getWeekPlan(startDateStr, endDateStr);
      setWeekPlans(data);
    } catch (err: any) {
      console.error('[PlannerScreen] Error loading week plan:', err);
      setErrorMessage(err.message || 'Could not load meal plans.');
    } finally {
      setIsLoadingPlans(false);
    }
  }, [startDateStr, endDateStr]);

  // Load recipes for picker
  const loadAvailableRecipes = useCallback(async () => {
    try {
      setIsLoadingRecipes(true);
      const data = await getRecipes();
      setAvailableRecipes(data);
    } catch (err) {
      console.warn('[PlannerScreen] Error loading recipes:', err);
    } finally {
      setIsLoadingRecipes(false);
    }
  }, []);

  useEffect(() => {
    loadWeekPlan();
  }, [loadWeekPlan]);

  // Refetch when returning to planner
  useFocusEffect(
    useCallback(() => {
      loadWeekPlan();
      loadAvailableRecipes();
    }, [loadWeekPlan, loadAvailableRecipes])
  );

  // Navigate Weeks
  const handlePrevWeek = () => {
    const prevMonday = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() - 7,
      12,
      0,
      0
    );
    setCurrentMonday(prevMonday);
    // Keep day of week selected
    const prevWeekDays = getWeekDays(prevMonday);
    const dayIndex = weekDays.findIndex((d) => d.dateStr === selectedDateStr);
    setSelectedDateStr(prevWeekDays[dayIndex >= 0 ? dayIndex : 0].dateStr);
  };

  const handleNextWeek = () => {
    const nextMonday = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() + 7,
      12,
      0,
      0
    );
    setCurrentMonday(nextMonday);
    const nextWeekDays = getWeekDays(nextMonday);
    const dayIndex = weekDays.findIndex((d) => d.dateStr === selectedDateStr);
    setSelectedDateStr(nextWeekDays[dayIndex >= 0 ? dayIndex : 0].dateStr);
  };

  const handleGoToToday = () => {
    const today = new Date();
    const todayMonday = getMondayOfWeek(today);
    setCurrentMonday(todayMonday);
    setSelectedDateStr(formatLocalDate(today));
  };

  // Swipe handling for mobile week navigation
  const onTouchStart = (e: any) => {
    touchStartX.current = e.nativeEvent.pageX;
  };

  const onTouchEnd = (e: any) => {
    const diff = e.nativeEvent.pageX - touchStartX.current;
    if (Math.abs(diff) > 60) {
      if (diff > 0) {
        handlePrevWeek(); // swipe right -> previous week
      } else {
        handleNextWeek(); // swipe left -> next week
      }
    }
  };

  // Find meal plan for a specific slot on selected day
  const getSlotMeal = (mealType: MealType): MealPlanWithRecipe | undefined => {
    return weekPlans.find(
      (p) => p.planned_date === selectedDateStr && p.meal_type === mealType
    );
  };

  // Count planned meals for current week
  const totalMealsThisWeek = weekPlans.length;

  // Open recipe picker for a slot
  const handleOpenPicker = (mealType: MealType) => {
    setTargetSlot(mealType);
    setSearchQuery('');
    setIsPickerVisible(true);
    if (availableRecipes.length === 0) {
      loadAvailableRecipes();
    }
  };

  // Optimistic Assign / Replace Recipe Flow
  const handleAssignRecipe = async (recipe: RecipeWithIngredients) => {
    setIsPickerVisible(false);

    // Save current state for rollback
    const previousPlans = [...weekPlans];

    // Optimistic UI update
    const tempId = `temp-${Date.now()}`;
    const optimisticMeal: MealPlanWithRecipe = {
      id: tempId,
      user_id: 'current-user',
      planned_date: selectedDateStr,
      meal_type: targetSlot,
      recipe_id: recipe.id,
      servings: recipe.servings || 2,
      recipes: recipe,
    };

    const updatedPlans = previousPlans.filter(
      (p) => !(p.planned_date === selectedDateStr && p.meal_type === targetSlot)
    );
    updatedPlans.push(optimisticMeal);
    setWeekPlans(updatedPlans);
    haptic.success();
    toast.success(`Assigned ${recipe.title} to ${targetSlot}`);

    // Remote persistence
    try {
      const persisted = await upsertMeal({
        planned_date: selectedDateStr,
        meal_type: targetSlot,
        recipe_id: recipe.id,
        servings: recipe.servings || 2,
      });

      // Replace temporary ID with persisted ID
      setWeekPlans((current) =>
        current.map((p) => (p.id === tempId ? persisted : p))
      );
    } catch (err: any) {
      console.error('Failed to assign meal:', err);
      // Rollback optimistic update
      setWeekPlans(previousPlans);
      Alert.alert('Error', err.message || 'Could not save meal plan. Reverted.');
    }
  };

  // Servings Stepper (+ / -) with Optimistic UI
  const handleUpdateServings = async (meal: MealPlanWithRecipe, delta: number) => {
    const newServings = Math.max(1, meal.servings + delta);
    if (newServings === meal.servings) return;

    haptic.selection();
    const previousPlans = [...weekPlans];

    // Optimistic update
    setWeekPlans((current) =>
      current.map((p) => (p.id === meal.id ? { ...p, servings: newServings } : p))
    );

    try {
      await updateMealServings(meal.id, newServings);
    } catch (err: any) {
      console.error('Failed to update servings:', err);
      // Rollback
      setWeekPlans(previousPlans);
      toast.warning('Could not update servings. Reverted.');
    }
  };

  // Remove Meal with Optimistic UI & Undo Toast
  const handleRemoveMeal = async (meal: MealPlanWithRecipe) => {
    setActiveMenuMeal(null);
    haptic.medium();
    const previousPlans = [...weekPlans];

    // Optimistic update
    setWeekPlans((current) => current.filter((p) => p.id !== meal.id));

    // Offer interactive Undo Toast
    toast.undo(
      `Removed ${meal.recipes?.title || 'meal'} from ${meal.meal_type}`,
      async () => {
        try {
          if (!meal.recipe_id) return;
          const restored = await upsertMeal({
            planned_date: meal.planned_date,
            meal_type: meal.meal_type,
            recipe_id: meal.recipe_id,
            servings: meal.servings,
          });
          setWeekPlans((current) => [...current, { ...meal, id: restored.id }]);
          haptic.success();
        } catch (undoErr) {
          console.error('Failed to undo meal removal:', undoErr);
        }
      }
    );

    try {
      await removeMeal(meal.id);
    } catch (err: any) {
      console.error('Failed to remove meal:', err);
      // Rollback
      setWeekPlans(previousPlans);
      Alert.alert('Error', err.message || 'Could not remove meal plan.');
    }
  };

  // Generate shopping list from current week's planned meals and navigate
  const handleGenerateShoppingList = async () => {
    try {
      setIsGeneratingShopping(true);
      await syncShoppingListFromPlan(startDateStr, endDateStr);
      showToast('Shopping list generated successfully!');
      router.push('/(tabs)/shopping' as any);
    } catch (err: any) {
      console.error('[Planner] Failed to generate shopping list:', err);
      Alert.alert('Shopping List', err?.message || 'Could not generate shopping list.');
    } finally {
      setIsGeneratingShopping(false);
    }
  };

  // Filter recipes inside picker modal
  const filteredPickerRecipes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return availableRecipes;
    return availableRecipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.tags && r.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }, [availableRecipes, searchQuery]);

  const selectedDayInfo = weekDays.find((d) => d.dateStr === selectedDateStr);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      {/* Toast Notification Banner */}
      {toastMessage && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={18} color={colors.white} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.container, isDesktop && styles.containerWide]}
        showsVerticalScrollIndicator={false}
      >
        {/* Week Header & Month Navigation */}
        <View style={styles.weekHeader}>
          <View style={styles.weekNavGroup}>
            <Pressable
              onPress={handlePrevWeek}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Previous week"
              style={({ pressed }) => [styles.navArrowButton, { backgroundColor: themeColors.surfaceVariant }, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="chevron-back" size={20} color={themeColors.text} />
            </Pressable>

            <View style={styles.weekTitleCol}>
              <Text style={[styles.monthTitle, { color: themeColors.text }]}>{weekHeaderTitle}</Text>
              <Text style={[styles.weekRangeSubtitle, { color: themeColors.muted }]}>
                {weekDays[0].dayShort} {weekDays[0].dayNumber} — {weekDays[6].dayShort}{' '}
                {weekDays[6].dayNumber}
              </Text>
            </View>

            <Pressable
              onPress={handleNextWeek}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Next week"
              style={({ pressed }) => [styles.navArrowButton, { backgroundColor: themeColors.surfaceVariant }, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="chevron-forward" size={20} color={themeColors.text} />
            </Pressable>
          </View>

          <Button
            label="Today"
            variant="outline"
            size="sm"
            onPress={handleGoToToday}
            style={styles.todayButton}
          />
        </View>

        {/* 7-Day Strip (Evenly spaced on mobile, comfortable on web) */}
        <View style={styles.stripWrapper}>
          <View style={styles.stripContentRow}>
            {weekDays.map((day) => {
              const isSelected = day.dateStr === selectedDateStr;
              // Check if any meals exist for this day
              const dayHasMeals = weekPlans.some((p) => p.planned_date === day.dateStr);

              return (
                <Pressable
                  key={day.dateStr}
                  onPress={() => setSelectedDateStr(day.dateStr)}
                  style={({ pressed }) => [
                    styles.dayPill,
                    isDesktop && styles.dayPillDesktop,
                    isSelected
                      ? styles.dayPillActive
                      : [styles.dayPillInactive, { backgroundColor: themeColors.surface, borderColor: themeColors.border }],
                    day.isToday && !isSelected && styles.dayPillToday,
                    pressed && { opacity: 0.8 },
                    Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                  ]}
                >
                  <Text
                    style={[
                      styles.dayPillShort,
                      isSelected ? styles.dayTextActive : [styles.dayTextInactive, { color: themeColors.muted }],
                      day.isToday && !isSelected && styles.dayTextToday,
                    ]}
                  >
                    {day.dayShort}
                  </Text>
                  <Text
                    style={[
                      styles.dayPillNumber,
                      isSelected ? styles.dayTextActive : [styles.dayTextInactive, { color: themeColors.text }],
                      day.isToday && !isSelected && styles.dayTextToday,
                    ]}
                  >
                    {day.dayNumber}
                  </Text>

                  {/* Meal Indicator Dot */}
                  <View
                    style={[
                      styles.dotIndicator,
                      dayHasMeals
                        ? isSelected
                          ? styles.dotActive
                          : [styles.dotInactive, { backgroundColor: themeColors.primary }]
                        : styles.dotEmpty,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Selected Day Subheader */}
        <View style={styles.selectedDayHeader}>
          <View>
            <Text style={[styles.selectedDayTitle, { color: themeColors.text }]}>
              {selectedDayInfo?.dayLabel || 'Selected Day'}
            </Text>
            <Text style={[styles.selectedDaySubtitle, { color: themeColors.muted }]}>
              {selectedDayInfo?.isToday ? "Today's Schedule" : selectedDateStr}
            </Text>
          </View>
        </View>

        {/* Loading Spinner for Plans */}
        {isLoadingPlans && weekPlans.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={themeColors.primary} />
            <Text style={[styles.loadingBoxText, { color: themeColors.muted }]}>Loading meal schedule...</Text>
          </View>
        ) : errorMessage && weekPlans.length === 0 ? (
          <View style={[styles.errorCard, { backgroundColor: themeColors.surface, borderColor: '#FFCDD2' }]}>
            <Ionicons name="cloud-offline-outline" size={32} color={colors.danger} />
            <Text style={[styles.errorCardTitle, { color: themeColors.text }]}>Could not load schedule</Text>
            <Text style={[styles.errorCardSubtitle, { color: themeColors.muted }]}>{errorMessage}</Text>
            <Button label="Retry" variant="outline" size="sm" onPress={loadWeekPlan} />
          </View>
        ) : (
          /* 4 Meal Slots: Breakfast, Lunch, Dinner, Snack */
          <View style={[styles.slotsList, isDesktop && styles.slotsListDesktop]}>
            {MEAL_SLOTS.map((slot) => {
              const assigned = getSlotMeal(slot.type);

              return (
                <View key={slot.type} style={[styles.slotBlock, isDesktop && styles.slotBlockDesktop]}>
                  {/* Slot Label Row */}
                  <View style={styles.slotTitleRow}>
                    <Text style={styles.slotEmoji}>{slot.emoji}</Text>
                    <Text style={[styles.slotLabel, { color: themeColors.text }]}>{slot.label}</Text>
                    <Text style={[styles.slotTimeRange, { color: themeColors.muted }]}>• {slot.timeRange}</Text>
                  </View>

                  {!assigned ? (
                    /* Empty Placeholder (Dashed Card) */
                    <Pressable
                      onPress={() => handleOpenPicker(slot.type)}
                      style={({ pressed }) => [
                        styles.emptySlotCard,
                        { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                        pressed && { opacity: 0.7, borderColor: themeColors.primary },
                        Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                      ]}
                    >
                      <View style={[styles.emptySlotPlusCircle, { backgroundColor: themeColors.surfaceVariant }]}>
                        <Ionicons name="add" size={20} color={themeColors.primary} />
                      </View>
                      <Text style={[styles.emptySlotText, { color: themeColors.primary }]}>
                        + Add {slot.label}
                      </Text>
                    </Pressable>
                  ) : (
                    /* Assigned Recipe Card */
                    <Card
                      style={[styles.assignedCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
                      interactive={false}
                      elevation="subtle"
                    >
                      <Pressable
                        onPress={() =>
                          assigned.recipe_id &&
                          router.push(`/recipe/${assigned.recipe_id}` as any)
                        }
                        style={styles.assignedCardTop}
                      >
                        <Image
                          source={{
                            uri: assigned.recipes?.image_url || FALLBACK_RECIPE_IMAGE,
                          }}
                          style={styles.assignedCardImage}
                          resizeMode="cover"
                        />
                        <View style={styles.assignedCardContent}>
                          <Text style={[styles.assignedRecipeTitle, { color: themeColors.text }]} numberOfLines={2}>
                            {assigned.recipes?.title || 'Untitled Recipe'}
                          </Text>

                          <View style={styles.assignedMetaRow}>
                            <View style={[styles.assignedTagBadge, { backgroundColor: themeColors.surfaceVariant }]}>
                              <Ionicons name="time-outline" size={12} color={themeColors.primary} />
                              <Text style={[styles.assignedTagBadgeText, { color: themeColors.primary }]}>
                                {(assigned.recipes?.prep_minutes || 0) +
                                  (assigned.recipes?.cook_minutes || 0)}
                                m
                              </Text>
                            </View>
                            <Text style={[styles.assignedDifficulty, { color: themeColors.muted }]}>
                              • {assigned.recipes?.difficulty || 'easy'}
                            </Text>
                          </View>
                        </View>
                      </Pressable>

                      {/* Card Footer: Servings Stepper & Three Dots Menu */}
                      <View style={[styles.assignedCardFooter, { borderTopColor: themeColors.border }]}>
                        {/* Servings Stepper */}
                        <View style={styles.stepperContainer}>
                          <Text style={[styles.stepperLabel, { color: themeColors.textSecondary }]}>Servings:</Text>
                          <Pressable
                            onPress={() => handleUpdateServings(assigned, -1)}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Decrease servings"
                            style={[styles.stepperMiniBtn, { backgroundColor: themeColors.surfaceVariant }]}
                          >
                            <Ionicons name="remove" size={14} color={themeColors.text} />
                          </Pressable>
                          <Text style={[styles.stepperNumText, { color: themeColors.text }]}>{assigned.servings}</Text>
                          <Pressable
                            onPress={() => handleUpdateServings(assigned, 1)}
                            hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
                            accessibilityRole="button"
                            accessibilityLabel="Increase servings"
                            style={[styles.stepperMiniBtn, { backgroundColor: themeColors.surfaceVariant }]}
                          >
                            <Ionicons name="add" size={14} color={themeColors.text} />
                          </Pressable>
                        </View>

                        {/* Three Dots Menu Button */}
                        <Pressable
                          onPress={() => setActiveMenuMeal(assigned)}
                          hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                          accessibilityRole="button"
                          accessibilityLabel="Meal options menu"
                          style={({ pressed }) => [
                            styles.threeDotsBtn,
                            pressed && { opacity: 0.6 },
                            Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                          ]}
                        >
                          <Ionicons
                            name="ellipsis-horizontal"
                            size={20}
                            color={themeColors.muted}
                          />
                        </Pressable>
                      </View>
                    </Card>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Empty Week State (if 0 meals scheduled in the entire 7 days) */}
        {!isLoadingPlans && totalMealsThisWeek === 0 && (
          <Card style={styles.emptyWeekCard} interactive={false}>
            <Text style={styles.emptyWeekEmoji}>🗓️</Text>
            <Text style={styles.emptyWeekTitle}>Plan your week in under a minute.</Text>
            <Text style={styles.emptyWeekDesc}>
              Tap the "+ Add" slots above to schedule delicious, healthy meals from your cookbook.
            </Text>
          </Card>
        )}

        {/* Weekly Summary Card */}
        <Card style={[styles.summaryCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]} interactive={false}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={[styles.summaryTitle, { color: themeColors.text }]}>Weekly Summary</Text>
              <Text style={[styles.summarySubtitle, { color: themeColors.muted }]}>
                {totalMealsThisWeek === 1
                  ? '1 meal planned for this week'
                  : `${totalMealsThisWeek} meals planned for this week`}
              </Text>
            </View>
            <View style={[styles.summaryPill, { backgroundColor: themeColors.surfaceVariant }]}>
              <Text style={[styles.summaryPillText, { color: themeColors.primary }]}>
                {Math.round((totalMealsThisWeek / 28) * 100)}% Scheduled
              </Text>
            </View>
          </View>

          {/* Generate Shopping List Button */}
          <Button
            label={isGeneratingShopping ? 'Generating shopping list...' : 'Generate shopping list'}
            variant="primary"
            size="lg"
            loading={isGeneratingShopping}
            disabled={isGeneratingShopping}
            onPress={handleGenerateShoppingList}
            leftIcon={<Ionicons name="cart" size={18} color={colors.white} />}
            style={styles.generateButton}
          />
          <Text style={[styles.comingSoonText, { color: themeColors.muted }]}>
            Automatically scales and merges all ingredients from your planned meals into an interactive shopping checklist.
          </Text>
        </Card>
      </ScrollView>

      {/* ========================================================================= */}
      {/* RECIPE PICKER MODAL (Bottom Sheet on phone, centered modal on web) */}
      {/* ========================================================================= */}
      <Modal
        visible={isPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPickerVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setIsPickerVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, isDesktop && styles.modalSheetWide, { backgroundColor: themeColors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.sheetHandle, { backgroundColor: themeColors.border }]} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: themeColors.text }]}>
                  Assign to {targetSlot.toUpperCase()}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: themeColors.muted }]}>
                  {selectedDayInfo?.dayLabel}, {selectedDateStr}
                </Text>
              </View>
              <Pressable
                onPress={() => setIsPickerVisible(false)}
                style={styles.sheetCloseBtn}
              >
                <Ionicons name="close" size={22} color={themeColors.muted} />
              </Pressable>
            </View>

            {/* Search Input */}
            <View style={[styles.pickerSearchRow, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
              <Ionicons name="search" size={18} color={themeColors.muted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by recipe title or tag..."
                placeholderTextColor={themeColors.muted}
                style={[styles.pickerSearchInput, { color: themeColors.text }]}
                clearButtonMode="while-editing"
              />
            </View>

            {/* Recipes List */}
            {isLoadingRecipes ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.pickerLoadingText}>Loading recipes...</Text>
              </View>
            ) : availableRecipes.length === 0 ? (
              <View style={styles.pickerEmptyBox}>
                <Text style={styles.pickerEmptyEmoji}>🍳</Text>
                <Text style={styles.pickerEmptyTitle}>No recipes in your cookbook</Text>
                <Text style={styles.pickerEmptyDesc}>
                  Create your first recipe or import from a web link to assign it here.
                </Text>
                <View style={styles.pickerActionsRow}>
                  <Button
                    label="Create Recipe"
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      setIsPickerVisible(false);
                      router.push('/recipe/new' as any);
                    }}
                  />
                  <Button
                    label="Import Link"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setIsPickerVisible(false);
                      router.push('/recipe/import' as any);
                    }}
                  />
                </View>
              </View>
            ) : filteredPickerRecipes.length === 0 ? (
              <View style={styles.pickerEmptyBox}>
                <Text style={styles.pickerEmptyTitle}>No matching recipes</Text>
                <Text style={styles.pickerEmptyDesc}>
                  No recipes found matching "{searchQuery}".
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.pickerListScroll}>
                {filteredPickerRecipes.map((recipe) => {
                  const totalTime =
                    (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
                  const imgUri = recipe.image_url || FALLBACK_RECIPE_IMAGE;

                  return (
                    <Pressable
                      key={recipe.id}
                      onPress={() => handleAssignRecipe(recipe)}
                      style={({ pressed }) => [
                        styles.pickerItem,
                        pressed && styles.pickerItemPressed,
                        Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                      ]}
                    >
                      <Image
                        source={{ uri: imgUri }}
                        style={styles.pickerItemImage}
                        resizeMode="cover"
                      />
                      <View style={styles.pickerItemInfo}>
                        <Text style={[styles.pickerItemTitle, { color: themeColors.text }]} numberOfLines={1}>
                          {recipe.title}
                        </Text>
                        <Text style={[styles.pickerItemMeta, { color: themeColors.muted }]}>
                          ⏱️ {totalTime}m • 🍽️ {recipe.servings || 2} serv •{' '}
                          {recipe.difficulty || 'easy'}
                        </Text>
                      </View>
                      <Ionicons
                        name="add-circle"
                        size={26}
                        color={themeColors.primary}
                        style={{ marginLeft: spacing.xs }}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ========================================================================= */}
      {/* MEAL OPTIONS MENU MODAL (Three dots menu) */}
      {/* ========================================================================= */}
      <Modal
        visible={!!activeMenuMeal}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveMenuMeal(null)}
      >
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setActiveMenuMeal(null)}
        >
          <View style={[styles.menuSheet, isDesktop && styles.menuSheetWide, { backgroundColor: themeColors.surface }]}>
            <Text style={[styles.menuHeaderTitle, { color: themeColors.text }]}>
              {activeMenuMeal?.recipes?.title || 'Meal Options'}
            </Text>
            <Text style={[styles.menuHeaderSubtitle, { color: themeColors.muted }]}>
              {activeMenuMeal?.meal_type.toUpperCase()} • {activeMenuMeal?.planned_date}
            </Text>

            <View style={styles.menuOptionsList}>
              {/* Option: View Recipe */}
              <Pressable
                onPress={() => {
                  const id = activeMenuMeal?.recipe_id;
                  setActiveMenuMeal(null);
                  if (id) router.push(`/recipe/${id}` as any);
                }}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Ionicons name="book-outline" size={20} color={themeColors.text} />
                <Text style={[styles.menuItemText, { color: themeColors.text }]}>View Recipe</Text>
              </Pressable>

              {/* Option: Replace Meal */}
              <Pressable
                onPress={() => {
                  const currentSlot = activeMenuMeal?.meal_type || 'dinner';
                  setActiveMenuMeal(null);
                  handleOpenPicker(currentSlot);
                }}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Ionicons name="swap-horizontal-outline" size={20} color={themeColors.primary} />
                <Text style={[styles.menuItemText, { color: themeColors.primary }]}>
                  Replace Recipe
                </Text>
              </Pressable>

              {/* Option: Remove Meal */}
              <Pressable
                onPress={() => {
                  if (activeMenuMeal) handleRemoveMeal(activeMenuMeal);
                }}
                style={({ pressed }) => [
                  styles.menuItem,
                  styles.menuItemDanger,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
                <Text style={[styles.menuItemText, { color: colors.danger }]}>
                  Remove from Plan
                </Text>
              </Pressable>
            </View>

            <Button
              label="Cancel"
              variant="outline"
              size="md"
              onPress={() => setActiveMenuMeal(null)}
              style={{ marginTop: spacing.md }}
            />
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  container: {
    padding: spacing.md,
    paddingBottom: 140,
  },
  containerWide: {
    maxWidth: 820,
    alignSelf: 'center',
    width: '100%',
  },
  toast: {
    position: 'absolute',
    top: 50,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: 'rgba(45, 35, 30, 0.94)',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 999,
    ...shadows.card,
  },
  toastText: {
    color: colors.white,
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.semibold,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  weekNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  navArrowButton: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  weekTitleCol: {
    marginHorizontal: spacing.xs + 2,
  },
  monthTitle: {
    fontSize: typography.sizes.md + 1,
    fontWeight: typography.weights.heavy,
    color: colors.text,
  },
  weekRangeSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 1,
  },
  todayButton: {
    paddingHorizontal: spacing.sm,
  },
  stripWrapper: {
    marginBottom: spacing.md,
    width: '100%',
  },
  stripContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
    width: '100%',
    paddingVertical: spacing.xs,
  },
  dayPill: {
    flex: 1,
    maxWidth: 58,
    minWidth: 36,
    height: 68,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    ...shadows.subtle,
  },
  dayPillDesktop: {
    maxWidth: 104,
  },
  dayPillInactive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayPillActive: {
    backgroundColor: colors.primary,
  },
  dayPillToday: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  dayPillShort: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
  },
  dayPillNumber: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
  },
  dayTextActive: {
    color: colors.white,
  },
  dayTextInactive: {
    color: colors.text,
  },
  dayTextToday: {
    color: colors.primary,
  },
  dotIndicator: {
    width: 5,
    height: 5,
    borderRadius: borderRadius.full,
    marginTop: 4,
  },
  dotActive: {
    backgroundColor: colors.white,
  },
  dotInactive: {
    backgroundColor: colors.primary,
  },
  dotEmpty: {
    backgroundColor: 'transparent',
  },
  selectedDayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: 2,
  },
  selectedDayTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  selectedDaySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  loadingBox: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingBoxText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  errorCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    gap: spacing.xs,
    marginVertical: spacing.md,
  },
  errorCardTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.danger,
  },
  errorCardSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    textAlign: 'center',
  },
  slotsList: {
    gap: spacing.md,
  },
  slotsListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  slotBlock: {
    marginBottom: spacing.xs,
  },
  slotBlockDesktop: {
    width: '48.8%',
  },
  slotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xs + 2,
  },
  slotEmoji: {
    fontSize: 16,
  },
  slotLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  slotTimeRange: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  emptySlotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  emptySlotPlusCircle: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  assignedCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    padding: 0,
  },
  assignedCardTop: {
    flexDirection: 'row',
    padding: spacing.sm + 2,
    gap: spacing.md,
  },
  assignedCardImage: {
    width: 80,
    height: 70,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
  },
  assignedCardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  assignedRecipeTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    lineHeight: 20,
  },
  assignedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  assignedTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF0E6',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: borderRadius.xs,
  },
  assignedTagBadgeText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  assignedDifficulty: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
  },
  assignedCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: '#FAFAF9',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepperLabel: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    fontWeight: typography.weights.medium,
  },
  stepperMiniBtn: {
    width: 26,
    height: 26,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperNumText: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    minWidth: 18,
    textAlign: 'center',
  },
  threeDotsBtn: {
    padding: 6,
  },
  emptyWeekCard: {
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyWeekEmoji: {
    fontSize: 40,
    marginBottom: spacing.xs,
  },
  emptyWeekTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: 4,
  },
  emptyWeekDesc: {
    fontSize: typography.sizes.xs + 1,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 360,
    lineHeight: 18,
  },
  summaryCard: {
    marginTop: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  summaryTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  summarySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
  },
  summaryPill: {
    backgroundColor: '#FFF0E6',
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
  },
  summaryPillText: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  generateButton: {
    marginBottom: spacing.xs,
  },
  comingSoonText: {
    fontSize: typography.sizes.xs - 2,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 14,
    marginTop: 4,
  },
  // =========================================================================
  // Modal & Sheet Styles
  // =========================================================================
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  modalSheetWide: {
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
    borderRadius: borderRadius.xl,
    marginBottom: 'auto',
    marginTop: 'auto',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  sheetSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
  },
  sheetCloseBtn: {
    padding: 4,
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  pickerSearchInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.sizes.sm,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  pickerLoading: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  pickerLoadingText: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  pickerEmptyBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  pickerEmptyEmoji: {
    fontSize: 40,
    marginBottom: spacing.xs,
  },
  pickerEmptyTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  pickerEmptyDesc: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
  pickerActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  pickerListScroll: {
    maxHeight: 340,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerItemPressed: {
    backgroundColor: colors.surfaceVariant,
  },
  pickerItemImage: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
    marginRight: spacing.sm,
  },
  pickerItemInfo: {
    flex: 1,
  },
  pickerItemTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  pickerItemMeta: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
    marginTop: 2,
  },
  // Menu styles
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  menuSheet: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 400,
    ...shadows.card,
  },
  menuSheetWide: {
    maxWidth: 400,
  },
  menuHeaderTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  menuHeaderSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  menuOptionsList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemPressed: {
    backgroundColor: colors.surfaceVariant,
  },
  menuItemText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  menuItemDanger: {
    borderBottomWidth: 0,
  },
});
