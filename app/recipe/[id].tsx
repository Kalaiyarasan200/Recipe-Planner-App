import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Modal,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { getRecipe } from '@/lib/db';
import { upsertMeal } from '@/lib/mealPlan';
import { useAppStore } from '@/lib/store';
import { MealType, Recipe } from '@/types';
import { RecipeWithIngredients } from '@/types/database';
import { SAMPLE_RECIPES } from '@/mock/data';
import { toast } from '@/store/toast';
import { haptic } from '@/lib/haptics';
import { useAppTheme } from '@/store/theme';

const DEFAULT_RECIPE_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors: themeColors, isDark } = useAppTheme();
  const { isFavorite, toggleFavorite, setMealSlot, addRecipeIngredientsToShopping, mealPlans } = useAppStore();

  const [recipe, setRecipe] = useState<RecipeWithIngredients | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Checked state for ingredients
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  // Add to planner modal
  const [isPlannerModalVisible, setIsPlannerModalVisible] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedMealType, setSelectedMealType] = useState<MealType>('dinner');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchRecipe = useCallback(async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      setErrorMessage(null);

      // Attempt to load from Supabase Database
      const data = await getRecipe(id);
      if (data) {
        setRecipe(data);
        return;
      }

      // Fallback check in mock data (e.g. for initial demo previews)
      const mock = SAMPLE_RECIPES.find((r) => r.id === id);
      if (mock) {
        setRecipe({
          id: mock.id,
          user_id: 'mock-user',
          title: mock.title,
          description: mock.description,
          image_url: mock.imageUrl,
          source_url: null,
          prep_minutes: mock.prepTime,
          cook_minutes: mock.cookTime,
          servings: mock.servings,
          difficulty: (mock.difficulty.toLowerCase() as any) || 'medium',
          tags: mock.tags,
          steps: mock.instructions,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          recipe_ingredients: mock.ingredients.map((ing, idx) => ({
            id: ing.id,
            recipe_id: mock.id,
            name: ing.name,
            amount: typeof ing.amount === 'number' ? ing.amount : null,
            unit: ing.unit,
            category: ing.category || 'Other',
            position: idx,
          })),
        });
        return;
      }

      setErrorMessage('Recipe could not be found.');
    } catch (err: any) {
      console.error('Error loading recipe detail:', err);
      // Fallback to mock if database is offline or not yet initialized
      const mock = SAMPLE_RECIPES.find((r) => r.id === id);
      if (mock) {
        setRecipe({
          id: mock.id,
          user_id: 'mock-user',
          title: mock.title,
          description: mock.description,
          image_url: mock.imageUrl,
          source_url: null,
          prep_minutes: mock.prepTime,
          cook_minutes: mock.cookTime,
          servings: mock.servings,
          difficulty: (mock.difficulty.toLowerCase() as any) || 'medium',
          tags: mock.tags,
          steps: mock.instructions,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          recipe_ingredients: mock.ingredients.map((ing, idx) => ({
            id: ing.id,
            recipe_id: mock.id,
            name: ing.name,
            amount: typeof ing.amount === 'number' ? ing.amount : null,
            unit: ing.unit,
            category: ing.category || 'Other',
            position: idx,
          })),
        });
      } else {
        setErrorMessage(err.message || 'Unable to connect to database. Please check your connection.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRecipe();
  }, [fetchRecipe]);

  useFocusEffect(
    useCallback(() => {
      fetchRecipe();
    }, [fetchRecipe])
  );

  const toggleIngredient = (ingId: string) => {
    haptic.light();
    setCheckedIngredients((prev) => ({
      ...prev,
      [ingId]: !prev[ingId],
    }));
  };

  const handleAddAllToShopping = () => {
    if (!recipe) return;

    // Convert RecipeWithIngredients to app Recipe model for shopping store
    const appRecipe: Recipe = {
      id: recipe.id,
      title: recipe.title,
      description: recipe.description || '',
      imageUrl: recipe.image_url || DEFAULT_RECIPE_IMAGE,
      prepTime: recipe.prep_minutes,
      cookTime: recipe.cook_minutes,
      servings: recipe.servings,
      difficulty: recipe.difficulty ? (recipe.difficulty.toUpperCase() as any) : 'Medium',
      tags: recipe.tags,
      instructions: recipe.steps,
      ingredients: recipe.recipe_ingredients.map((ing) => ({
        id: ing.id,
        name: ing.name,
        amount: ing.amount || 1,
        unit: ing.unit || 'item',
        category: (ing.category as any) || 'Pantry & Grains',
      })),
    };

    addRecipeIngredientsToShopping(appRecipe);
    haptic.success();
    toast.success(`Added ${recipe.recipe_ingredients.length} items to shopping list!`);
  };

  const handleConfirmAddToPlanner = () => {
    if (!recipe) return;
    const targetDay = mealPlans[selectedDayIndex];
    if (targetDay) {
      const appRecipe: Recipe = {
        id: recipe.id,
        title: recipe.title,
        description: recipe.description || '',
        imageUrl: recipe.image_url || DEFAULT_RECIPE_IMAGE,
        prepTime: recipe.prep_minutes,
        cookTime: recipe.cook_minutes,
        servings: recipe.servings,
        difficulty: recipe.difficulty ? (recipe.difficulty.toUpperCase() as any) : 'Medium',
        tags: recipe.tags,
        instructions: recipe.steps,
        ingredients: recipe.recipe_ingredients.map((ing) => ({
          id: ing.id,
          name: ing.name,
          amount: ing.amount || 1,
          unit: ing.unit || 'item',
        })),
      };

      // Persist to Supabase if user is signed in
      upsertMeal({
        planned_date: targetDay.date,
        meal_type: selectedMealType,
        recipe_id: recipe.id,
        servings: recipe.servings || 2,
      }).catch((err) => console.warn('[RecipeDetail] Could not persist meal plan to Supabase:', err));

      setMealSlot(targetDay.date, selectedMealType, appRecipe);
      setIsPlannerModalVisible(false);
      haptic.success();
      toast.success(`Added to ${targetDay.dayShort} ${selectedMealType.toUpperCase()}!`);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const isWide = width > 768;

  // Loading State
  if (isLoading) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={themeColors.primary} />
          <Text style={[styles.loadingText, { color: themeColors.muted }]}>Loading recipe from Supabase...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error / Offline State with Retry Button
  if (errorMessage || !recipe) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.notFoundContainer}>
          <View style={styles.errorIconCircle}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.danger} />
          </View>
          <Text style={[styles.notFoundTitle, { color: themeColors.text }]}>Unable to Load Recipe</Text>
          <Text style={[styles.notFoundMessage, { color: themeColors.muted }]}>
            {errorMessage || 'This recipe might have been deleted or is temporarily unreachable.'}
          </Text>
          <View style={styles.errorActionsRow}>
            <Button label="Back" variant="outline" size="md" onPress={() => router.back()} />
            <Button
              label="Try Again"
              variant="primary"
              size="md"
              onPress={fetchRecipe}
              leftIcon={<Ionicons name="refresh" size={16} color={colors.white} />}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const fav = isFavorite(recipe.id);
  const heroImageSrc = recipe.image_url || DEFAULT_RECIPE_IMAGE;

  return (
    <View style={[styles.root, { backgroundColor: themeColors.background }]}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toastContainer}>
          <Ionicons name="checkmark-circle" size={20} color={colors.white} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[styles.scrollContent, isWide && styles.scrollContentWide]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image & Controls */}
        <View style={[styles.heroWrapper, { backgroundColor: themeColors.surfaceVariant }]}>
          <Image source={{ uri: heroImageSrc }} style={styles.heroImage} />
          <SafeAreaView style={styles.heroOverlayNav}>
            {/* Back Button */}
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [
                styles.navRoundButton,
                { backgroundColor: isDark ? 'rgba(32, 26, 22, 0.92)' : 'rgba(255, 255, 255, 0.92)' },
                pressed && { opacity: 0.8 },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
            >
              <Ionicons name="chevron-back" size={22} color={themeColors.text} />
            </Pressable>

            {/* Right Buttons: Favorite + Edit */}
            <View style={styles.navRightRow}>
              {/* Edit Recipe Button */}
              <Pressable
                onPress={() => router.push(`/recipe/edit/${recipe.id}` as any)}
                style={({ pressed }) => [
                  styles.navRoundButton,
                  styles.editButtonPill,
                  { backgroundColor: isDark ? 'rgba(32, 26, 22, 0.92)' : 'rgba(255, 255, 255, 0.92)' },
                  pressed && { opacity: 0.8 },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
              >
                <Ionicons name="create-outline" size={18} color={themeColors.text} />
                <Text style={[styles.editButtonText, { color: themeColors.text }]}>Edit</Text>
              </Pressable>

              {/* Favorite Button */}
              <Pressable
                onPress={() => {
                  haptic.selection();
                  toggleFavorite(recipe.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={fav ? 'Remove from favorites' : 'Add to favorites'}
                style={({ pressed }) => [
                  styles.navRoundButton,
                  { backgroundColor: isDark ? 'rgba(32, 26, 22, 0.92)' : 'rgba(255, 255, 255, 0.92)' },
                  pressed && { opacity: 0.8 },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
              >
                <Ionicons
                  name={fav ? 'heart' : 'heart-outline'}
                  size={22}
                  color={fav ? colors.danger : themeColors.text}
                />
              </Pressable>
            </View>
          </SafeAreaView>
        </View>

        {/* Content Sheet */}
        <View style={[styles.contentCard, { backgroundColor: themeColors.background }]}>
          {/* Tags */}
          {recipe.tags && recipe.tags.length > 0 && (
            <View style={styles.tagRow}>
              {recipe.tags.map((tag) => (
                <View key={tag} style={[styles.tagPill, { backgroundColor: isDark ? '#3D2517' : '#FFF0E6' }]}>
                  <Text style={[styles.tagPillText, { color: themeColors.primary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Title & Description */}
          <Text style={[styles.recipeTitle, { color: themeColors.text }]}>{recipe.title}</Text>
          {recipe.description ? (
            <Text style={[styles.recipeDescription, { color: themeColors.muted }]}>{recipe.description}</Text>
          ) : null}

          {/* Key Stats Bar */}
          <View style={[styles.statsBar, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{recipe.prep_minutes} min</Text>
              <Text style={[styles.statLabel, { color: themeColors.muted }]}>Prep time</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>🔥</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{recipe.cook_minutes} min</Text>
              <Text style={[styles.statLabel, { color: themeColors.muted }]}>Cook time</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>🍽️</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{recipe.servings}</Text>
              <Text style={[styles.statLabel, { color: themeColors.muted }]}>Servings</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>📊</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{recipe.difficulty?.toUpperCase() || 'EASY'}</Text>
              <Text style={[styles.statLabel, { color: themeColors.muted }]}>Difficulty</Text>
            </View>
          </View>

          {/* Ingredients Checklist */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Ingredients</Text>
                <Text style={[styles.sectionSubtitle, { color: themeColors.muted }]}>
                  {recipe.recipe_ingredients.length} items • tap to check off
                </Text>
              </View>
              <Button
                label="Add all to Shopping"
                variant="outline"
                size="sm"
                onPress={handleAddAllToShopping}
                leftIcon={<Ionicons name="cart-outline" size={16} color={themeColors.primary} />}
              />
            </View>

            <View style={styles.ingredientsList}>
              {recipe.recipe_ingredients.map((ing) => {
                const checked = !!checkedIngredients[ing.id];
                return (
                  <Pressable
                    key={ing.id}
                    onPress={() => toggleIngredient(ing.id)}
                    style={({ pressed }) => [
                      styles.ingredientRow,
                      { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                      checked && [styles.ingredientRowChecked, { backgroundColor: isDark ? '#261C16' : '#F8F5F1' }],
                      pressed && { opacity: 0.75 },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                  >
                    <View style={[styles.checkbox, { borderColor: themeColors.muted }, checked && styles.checkboxChecked]}>
                      {checked && <Ionicons name="checkmark" size={14} color={colors.white} />}
                    </View>
                    <Text
                      style={[
                        styles.ingredientName,
                        { color: themeColors.text },
                        checked && [styles.ingredientNameChecked, { color: themeColors.muted }],
                      ]}
                    >
                      {ing.name}
                    </Text>
                    {ing.amount !== null || ing.unit ? (
                      <Text
                        style={[
                          styles.ingredientAmount,
                          { color: themeColors.primary },
                          checked && [styles.ingredientAmountChecked, { color: themeColors.muted }],
                        ]}
                      >
                        {ing.amount ? `${ing.amount} ` : ''}
                        {ing.unit || ''}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Numbered Instructions */}
          {recipe.steps && recipe.steps.length > 0 && (
            <View style={styles.sectionContainer}>
              <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Instructions</Text>
              <Text style={[styles.sectionSubtitle, { color: themeColors.muted }]}>Follow step by step for the perfect dish</Text>

              <View style={styles.instructionsList}>
                {recipe.steps.map((step, idx) => (
                  <View key={idx} style={[styles.stepItem, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                    <View style={styles.stepNumberBadge}>
                      <Text style={styles.stepNumberText}>{idx + 1}</Text>
                    </View>
                    <Text style={[styles.stepText, { color: themeColors.text }]}>{step}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Add to Planner Action */}
          <View style={styles.footerActionContainer}>
            <Button
              label="Add to Meal Planner"
              variant="primary"
              size="lg"
              onPress={() => setIsPlannerModalVisible(true)}
              leftIcon={<Ionicons name="calendar" size={20} color={colors.white} />}
              style={styles.mainActionButton}
            />
          </View>
        </View>
      </ScrollView>

      {/* Add To Planner Bottom Sheet Modal */}
      <Modal
        visible={isPlannerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPlannerModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setIsPlannerModalVisible(false)}
        >
          <Pressable style={[styles.modalSheet, { backgroundColor: themeColors.surface }]} onPress={(e) => e.stopPropagation()}>
            <View style={[styles.sheetHandle, { backgroundColor: themeColors.border }]} />
            <Text style={[styles.sheetTitle, { color: themeColors.text }]}>Add to Meal Planner</Text>
            <Text style={[styles.sheetSubtitle, { color: themeColors.muted }]}>{recipe.title}</Text>

            {/* Day Selector */}
            <Text style={[styles.sheetSectionLabel, { color: themeColors.text }]}>Select Day of Week</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
              {mealPlans.map((day, idx) => {
                const isSelected = selectedDayIndex === idx;
                return (
                  <Pressable
                    key={day.date}
                    onPress={() => setSelectedDayIndex(idx)}
                    style={[
                      styles.dayChip,
                      isSelected ? styles.dayChipSelected : [styles.dayChipUnselected, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }],
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayChipShort,
                        isSelected ? { color: colors.white, fontWeight: '700' } : { color: themeColors.muted },
                      ]}
                    >
                      {day.dayShort}
                    </Text>
                    <Text
                      style={[
                        styles.dayChipNumber,
                        isSelected ? { color: colors.white } : { color: themeColors.text },
                      ]}
                    >
                      {day.dateNumber}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Meal Slot Selector */}
            <Text style={[styles.sheetSectionLabel, { color: themeColors.text }]}>Select Meal Slot</Text>
            <View style={styles.mealTypesRow}>
              {(['breakfast', 'lunch', 'dinner'] as MealType[]).map((type) => {
                const isSelected = selectedMealType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => setSelectedMealType(type)}
                    style={[
                      styles.mealTypeOption,
                      { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border },
                      isSelected && styles.mealTypeOptionSelected,
                    ]}
                  >
                    <Text style={styles.mealTypeIcon}>
                      {type === 'breakfast' ? '🥞' : type === 'lunch' ? '🥗' : '🍝'}
                    </Text>
                    <Text
                      style={[
                        styles.mealTypeLabel,
                        { color: themeColors.muted },
                        isSelected && styles.mealTypeLabelSelected,
                      ]}
                    >
                      {type.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.sheetActions}>
              <Button
                label="Cancel"
                variant="outline"
                size="md"
                onPress={() => setIsPlannerModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Confirm &amp; Add"
                variant="primary"
                size="md"
                onPress={handleConfirmAddToPlanner}
                style={{ flex: 1.5 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  scrollContentWide: {
    maxWidth: 960,
    alignSelf: 'center',
    width: '100%',
  },
  heroWrapper: {
    width: '100%',
    height: 320,
    backgroundColor: colors.surfaceVariant,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlayNav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  navRoundButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  navRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editButtonPill: {
    width: 'auto',
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    gap: 4,
  },
  editButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  contentCard: {
    marginTop: -28,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  tagPill: {
    backgroundColor: '#FFF0E6',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: borderRadius.full,
  },
  tagPillText: {
    color: colors.primary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  recipeTitle: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: spacing.xs,
  },
  recipeDescription: {
    fontSize: typography.sizes.sm + 1,
    color: colors.muted,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-around',
    marginBottom: spacing.xl,
    ...shadows.subtle,
  },
  statItem: {
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  statValue: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  statLabel: {
    fontSize: typography.sizes.xs - 2,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  statDivider: {
    width: 1,
    height: '80%',
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  sectionContainer: {
    marginBottom: spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  sectionSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
  },
  ingredientsList: {
    gap: spacing.xs + 2,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ingredientRowChecked: {
    backgroundColor: '#F8F5F1',
    borderColor: colors.border,
    opacity: 0.75,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.xs,
    borderWidth: 1.5,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  ingredientName: {
    flex: 1,
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    fontWeight: typography.weights.medium,
  },
  ingredientNameChecked: {
    textDecorationLine: 'line-through',
    color: colors.muted,
  },
  ingredientAmount: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  ingredientAmountChecked: {
    color: colors.muted,
  },
  instructionsList: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  stepNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: colors.white,
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.xs,
  },
  stepText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.text,
    lineHeight: 22,
  },
  footerActionContainer: {
    marginTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  mainActionButton: {
    width: '100%',
  },
  toastContainer: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: '#2D231E',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 999,
    ...shadows.card,
  },
  toastText: {
    color: colors.white,
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    maxHeight: '85%',
  },
  sheetHandle: {
    width: 44,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textAlign: 'center',
  },
  sheetSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  sheetSectionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  daysScroll: {
    marginBottom: spacing.lg,
  },
  dayChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginRight: spacing.sm,
    minWidth: 54,
    borderWidth: 1,
  },
  dayChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayChipUnselected: {
    backgroundColor: colors.surfaceVariant,
    borderColor: colors.border,
  },
  dayChipShort: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.muted,
  },
  dayChipNumber: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: 2,
  },
  mealTypesRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  mealTypeOption: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceVariant,
  },
  mealTypeOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFF0E6',
  },
  mealTypeIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  mealTypeLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.muted,
  },
  mealTypeLabelSelected: {
    color: colors.primary,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorIconCircle: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFEBEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  notFoundTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  notFoundMessage: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
    marginBottom: spacing.lg,
  },
  errorActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});
