import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  useWindowDimensions,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAuthStore } from '@/store/auth';
import { getRecipes } from '@/lib/db';
import { formatLocalDate, getWeekPlan } from '@/lib/mealPlan';
import { RecipeWithIngredients, MealPlanWithRecipe } from '@/types/database';
import { useAppTheme } from '@/store/theme';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&w=600&q=80';

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user: authUser } = useAuthStore();
  const { colors: themeColors, isDark } = useAppTheme();

  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([]);
  const [todayMeals, setTodayMeals] = useState<MealPlanWithRecipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDesktop = width >= 800;

  const realName =
    authUser?.user_metadata?.full_name?.split(' ')[0] ||
    authUser?.user_metadata?.name?.split(' ')[0] ||
    authUser?.email?.split('@')[0] ||
    'Chef';

  const fetchRecipesData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const todayStr = formatLocalDate(new Date());
      const [recipeData, plansData] = await Promise.all([
        getRecipes(),
        getWeekPlan(todayStr, todayStr).catch(() => []),
      ]);
      setRecipes(recipeData);
      setTodayMeals(plansData);
    } catch (err: any) {
      console.error('[HomeScreen] Error loading recipes:', err);
      setError(err?.message || 'Could not load recipes.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipesData();
  }, [fetchRecipesData]);

  useFocusEffect(
    useCallback(() => {
      fetchRecipesData();
    }, [fetchRecipesData])
  );

  const quickRecipes = recipes
    .filter((r) => (r.prep_minutes || 0) <= 20)
    .slice(0, 5);

  const navigateToRecipe = (id: string) => {
    router.push(`/recipe/${id}` as any);
  };

  const navigateToPlanner = () => {
    router.push('/(tabs)/planner' as any);
  };

  const navigateToNewRecipe = () => {
    router.push('/recipe/new' as any);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContainer,
          isDesktop && styles.scrollContainerWide,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchRecipesData(true)}
            tintColor={themeColors.primary}
            colors={[themeColors.primary]}
          />
        }
      >
        {/* Top Header & Greeting */}
        <View style={styles.header}>
          <View style={styles.headerTextCol}>
            <Text
              style={[
                styles.greetingText,
                isDesktop && styles.greetingTextWide,
                { color: themeColors.text },
              ]}
              numberOfLines={2}
            >
              {getGreeting()}, {realName} 👋
            </Text>
            <Text style={[styles.headerSubtext, { color: themeColors.muted }]}>
              What are you craving to cook today?
            </Text>
          </View>
          <View style={styles.headerActionRow}>
            {isDesktop && (
              <Button
                label="New Recipe"
                variant="primary"
                size="sm"
                onPress={navigateToNewRecipe}
                leftIcon={<Ionicons name="add" size={16} color={colors.white} />}
                style={styles.headerNewButton}
              />
            )}
            <Pressable
              onPress={() => router.push('/(tabs)/profile' as any)}
              accessibilityRole="button"
              accessibilityLabel="View profile"
              style={[styles.avatarButton, { borderColor: themeColors.primary }]}
            >
              <View style={[styles.avatarPlaceholder, { backgroundColor: themeColors.surfaceVariant }]}>
                <Text style={[styles.avatarInitial, { color: themeColors.primary }]}>
                  {realName.charAt(0).toUpperCase()}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Hero "Plan This Week" Banner */}
        <Card
          style={[
            styles.heroBanner,
            {
              backgroundColor: isDark ? '#261C16' : '#FFF4ED',
              borderColor: isDark ? '#42332A' : '#FFD7C2',
            },
          ]}
          interactive={false}
        >
          <View style={styles.heroContent}>
            <View style={styles.heroTextCol}>
              <View style={[styles.heroPill, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                <Ionicons name="sparkles" size={14} color={themeColors.primary} />
                <Text style={[styles.heroPillText, { color: themeColors.primary }]}>Weekly Meal Schedule</Text>
              </View>
              <Text style={[styles.heroTitle, { color: themeColors.text }]}>Plan healthy meals, save shopping time</Text>
              <Text style={[styles.heroDesc, { color: themeColors.textSecondary }]}>
                Organize your breakfast, lunch, and dinner for the week ahead with one click.
              </Text>
              <View style={styles.heroButtonsRow}>
                <Button
                  label="Plan this week"
                  variant="primary"
                  size="md"
                  onPress={navigateToPlanner}
                  leftIcon={
                    <Ionicons name="calendar-outline" size={18} color={colors.white} />
                  }
                  style={styles.heroButton}
                />
                <Button
                  label="+ Add Recipe"
                  variant="outline"
                  size="md"
                  onPress={navigateToNewRecipe}
                  style={styles.heroSecondaryButton}
                />
              </View>
            </View>
            <View style={[styles.heroImageWrapper, { backgroundColor: themeColors.surface, borderColor: isDark ? '#42332A' : '#FFD7C2' }]}>
              <Text style={styles.heroEmoji}>🥗</Text>
            </View>
          </View>
        </Card>

        {/* Loading / Error states */}
        {isLoading && recipes.length === 0 ? (
          <View style={styles.stateCenter}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateText}>Loading your kitchen...</Text>
          </View>
        ) : error && recipes.length === 0 ? (
          <View style={styles.errorBox}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.danger} />
            <Text style={styles.errorTitle}>Could not load recipes</Text>
            <Text style={styles.errorSubtitle}>{error}</Text>
            <Button
              label="Retry"
              variant="outline"
              size="sm"
              onPress={() => fetchRecipesData()}
              style={{ marginTop: spacing.sm }}
            />
          </View>
        ) : recipes.length === 0 ? (
          /* Empty state callout on Home */
          <Card style={styles.emptyCookbookCard} interactive={false}>
            <Text style={styles.emptyCookbookEmoji}>👨‍🍳</Text>
            <Text style={styles.emptyCookbookTitle}>Your cookbook is empty</Text>
            <Text style={styles.emptyCookbookDesc}>
              Add your signature recipes with custom ingredients and cooking instructions
              to start planning your weekly meals!
            </Text>
            <View style={styles.emptyCookbookActions}>
              <Button
                label="Create First Recipe"
                variant="primary"
                size="md"
                onPress={navigateToNewRecipe}
                leftIcon={<Ionicons name="add-circle" size={18} color={colors.white} />}
              />
              <Button
                label="Import from Link"
                variant="outline"
                size="md"
                onPress={() => router.push('/recipe/import' as any)}
                leftIcon={<Ionicons name="link-outline" size={18} color={colors.primary} />}
              />
            </View>
          </Card>
        ) : null}

        {/* Section: Today's Meals */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Today's Meals</Text>
            <Text style={[styles.sectionSubtitle, { color: themeColors.muted }]}>Quick picks from your cookbook</Text>
          </View>
          <Pressable
            onPress={navigateToPlanner}
            style={({ pressed }) => [
              styles.seeAllButton,
              pressed && { opacity: 0.7 },
              Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
            ]}
          >
            <Text style={[styles.seeAllText, { color: themeColors.primary }]}>Full Schedule</Text>
            <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {/* Breakfast */}
          <MealSlotCard
            label="Breakfast"
            recipe={(todayMeals.find((m) => m.meal_type === 'breakfast')?.recipes as any) || recipes[0]}
            placeholderEmoji="🥞"
            onPressRecipe={navigateToRecipe}
            onAddMeal={navigateToPlanner}
          />
          {/* Lunch */}
          <MealSlotCard
            label="Lunch"
            recipe={(todayMeals.find((m) => m.meal_type === 'lunch')?.recipes as any) || recipes[1] || recipes[0]}
            placeholderEmoji="🥙"
            onPressRecipe={navigateToRecipe}
            onAddMeal={navigateToPlanner}
          />
          {/* Dinner */}
          <MealSlotCard
            label="Dinner"
            recipe={(todayMeals.find((m) => m.meal_type === 'dinner')?.recipes as any) || recipes[2] || recipes[0]}
            placeholderEmoji="🍝"
            onPressRecipe={navigateToRecipe}
            onAddMeal={navigateToPlanner}
          />
        </ScrollView>

        {/* Section: Quick & Easy (if we have recipes) */}
        {recipes.length > 0 && (
          <>
            <View style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
              <View>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Quick &amp; Easy</Text>
                <Text style={[styles.sectionSubtitle, { color: themeColors.muted }]}>
                  Ready in 20 minutes or less
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/(tabs)/recipes' as any)}
                style={({ pressed }) => [
                  styles.seeAllButton,
                  pressed && { opacity: 0.7 },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
              >
                <Text style={[styles.seeAllText, { color: themeColors.primary }]}>All ({recipes.length})</Text>
                <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {(quickRecipes.length > 0 ? quickRecipes : recipes.slice(0, 4)).map(
                (recipe) => {
                  const totalTime =
                    (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
                  const imageUri = recipe.image_url || FALLBACK_IMAGE;

                  return (
                    <Card
                      key={recipe.id}
                      style={styles.quickRecipeCard}
                      onPress={() => navigateToRecipe(recipe.id)}
                    >
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.quickRecipeImage}
                        resizeMode="cover"
                      />
                      <View style={styles.quickRecipeInfo}>
                        <View style={styles.badgeRow}>
                          <View style={[styles.timeBadge, { backgroundColor: themeColors.surfaceVariant }]}>
                            <Ionicons
                              name="time-outline"
                              size={12}
                              color={themeColors.primary}
                            />
                            <Text style={[styles.timeBadgeText, { color: themeColors.primary }]}>{totalTime}m</Text>
                          </View>
                          <Text style={[styles.quickDifficultyText, { color: themeColors.muted }]}>
                            • {recipe.difficulty || 'medium'}
                          </Text>
                        </View>
                        <Text style={[styles.quickRecipeTitle, { color: themeColors.text }]} numberOfLines={2}>
                          {recipe.title}
                        </Text>
                        <Text style={[styles.quickServingsText, { color: themeColors.muted }]}>
                          🍽️ {recipe.servings} servings
                        </Text>
                      </View>
                    </Card>
                  );
                }
              )}
            </ScrollView>
          </>
        )}

        {/* Section: Your Recent Recipes */}
        {recipes.length > 0 && (
          <>
            <View style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
              <View>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Recent Recipes</Text>
                <Text style={[styles.sectionSubtitle, { color: themeColors.muted }]}>
                  Fresh additions to your personal collection
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/(tabs)/recipes' as any)}
                style={({ pressed }) => [
                  styles.seeAllButton,
                  pressed && { opacity: 0.7 },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
              >
                <Text style={[styles.seeAllText, { color: themeColors.primary }]}>View All</Text>
                <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
              </Pressable>
            </View>

            <View style={styles.recentGrid}>
              {recipes.slice(0, 3).map((recipe) => {
                const totalTime =
                  (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
                const tag = recipe.tags?.[0] || 'Homemade';
                const imageUri = recipe.image_url || FALLBACK_IMAGE;

                return (
                  <Card
                    key={recipe.id}
                    style={styles.recentCard}
                    onPress={() => navigateToRecipe(recipe.id)}
                  >
                    <Image
                      source={{ uri: imageUri }}
                      style={styles.recentImage}
                      resizeMode="cover"
                    />
                    <View style={styles.recentBody}>
                      <View style={styles.recentTagsRow}>
                        <Text style={[styles.recentTag, { backgroundColor: themeColors.surfaceVariant, color: themeColors.primary }]}>{tag}</Text>
                        <Text style={[styles.recentDifficulty, { color: themeColors.muted }]}>
                          • {recipe.difficulty || 'medium'}
                        </Text>
                      </View>
                      <Text style={[styles.recentTitle, { color: themeColors.text }]} numberOfLines={2}>
                        {recipe.title}
                      </Text>
                      <View style={styles.recentMetaRow}>
                        {totalTime > 0 && (
                          <Text style={[styles.recentMeta, { color: themeColors.muted }]}>⏱️ {totalTime}m</Text>
                        )}
                        <Text style={[styles.recentMeta, { color: themeColors.muted }]}>
                          🍽️ {recipe.servings} servings
                        </Text>
                        <Text style={[styles.recentMeta, { color: themeColors.muted }]}>
                          🥗 {recipe.recipe_ingredients?.length || 0} ingredients
                        </Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface MealSlotCardProps {
  label: string;
  recipe?: RecipeWithIngredients | null;
  placeholderEmoji: string;
  onPressRecipe: (id: string) => void;
  onAddMeal: () => void;
}

function MealSlotCard({
  label,
  recipe,
  placeholderEmoji,
  onPressRecipe,
  onAddMeal,
}: MealSlotCardProps) {
  const { colors: themeColors } = useAppTheme();

  if (!recipe) {
    return (
      <Card
        style={[styles.mealCard, styles.mealCardEmpty, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
        onPress={onAddMeal}
        elevation="subtle"
      >
        <View style={styles.emptyMealContent}>
          <Text style={[styles.mealCardLabel, { color: themeColors.primary }]}>{label}</Text>
          <Text style={styles.mealPlaceholderEmoji}>{placeholderEmoji}</Text>
          <Text style={[styles.emptyMealTitle, { color: themeColors.muted }]}>Not planned yet</Text>
          <View style={[styles.addMealButton, { backgroundColor: themeColors.surfaceVariant }]}>
            <Ionicons name="add" size={16} color={themeColors.primary} />
            <Text style={[styles.addMealButtonText, { color: themeColors.primary }]}>Add meal</Text>
          </View>
        </View>
      </Card>
    );
  }

  const totalTime = (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
  const imageUri = recipe.image_url || FALLBACK_IMAGE;

  return (
    <Card
      style={styles.mealCard}
      onPress={() => onPressRecipe(recipe.id)}
      elevation="card"
    >
      <Image source={{ uri: imageUri }} style={styles.mealCardImage} resizeMode="cover" />
      <View style={styles.mealCardBadge}>
        <Text style={styles.mealCardBadgeText}>{label}</Text>
      </View>
      <View style={styles.mealCardContent}>
        <Text style={[styles.mealCardTitle, { color: themeColors.text }]} numberOfLines={2}>
          {recipe.title}
        </Text>
        <View style={[styles.mealCardFooter, { borderTopColor: themeColors.border }]}>
          {totalTime > 0 && (
            <Text style={[styles.mealCardTime, { color: themeColors.muted }]}>⏱️ {totalTime}m</Text>
          )}
          <Text style={[styles.mealCardServings, { color: themeColors.muted }]}>🍽️ {recipe.servings} serv</Text>
        </View>
      </View>
    </Card>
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
  scrollContainer: {
    padding: spacing.md,
    paddingBottom: 120,
  },
  scrollContainerWide: {
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  headerTextCol: {
    flex: 1,
    marginRight: spacing.sm,
    minWidth: 160,
  },
  greetingText: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    letterSpacing: -0.3,
  },
  greetingTextWide: {
    fontSize: typography.sizes.xxl,
    lineHeight: 36,
  },
  headerSubtext: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    marginTop: 2,
  },
  headerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerNewButton: {
    paddingHorizontal: spacing.sm + 2,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  heroBanner: {
    backgroundColor: '#FFF4ED',
    borderColor: '#FFD7C2',
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTextCol: {
    flex: 1,
    paddingRight: spacing.md,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    marginBottom: spacing.xs + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroPillText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  heroTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  heroDesc: {
    fontSize: typography.sizes.xs + 1,
    color: colors.muted,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  heroButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroButton: {
    alignSelf: 'flex-start',
  },
  heroSecondaryButton: {
    alignSelf: 'flex-start',
  },
  heroImageWrapper: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFD7C2',
  },
  heroEmoji: {
    fontSize: 42,
  },
  stateCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  stateText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  errorBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  errorTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  errorSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyCookbookCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyCookbookEmoji: {
    fontSize: 48,
    marginBottom: spacing.xs,
  },
  emptyCookbookTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  emptyCookbookDesc: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 400,
    lineHeight: 20,
  },
  emptyCookbookActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    marginTop: 2,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  seeAllText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  horizontalList: {
    gap: spacing.md,
    paddingRight: spacing.md,
  },
  mealCard: {
    width: 210,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  mealCardEmpty: {
    backgroundColor: colors.surface,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  emptyMealContent: {
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 190,
  },
  mealCardLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mealPlaceholderEmoji: {
    fontSize: 36,
    marginVertical: spacing.sm,
  },
  emptyMealTitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  addMealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF0E6',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
  },
  addMealButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  mealCardImage: {
    width: '100%',
    height: 120,
    backgroundColor: colors.surfaceVariant,
  },
  mealCardBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(45, 35, 30, 0.85)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: borderRadius.full,
  },
  mealCardBadgeText: {
    color: colors.white,
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.bold,
  },
  mealCardContent: {
    padding: spacing.sm + 2,
  },
  mealCardTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    minHeight: 38,
  },
  mealCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
  },
  mealCardTime: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    fontWeight: typography.weights.medium,
  },
  mealCardServings: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    fontWeight: typography.weights.medium,
  },
  quickRecipeCard: {
    width: 170,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  quickRecipeImage: {
    width: '100%',
    height: 105,
    backgroundColor: colors.surfaceVariant,
  },
  quickRecipeInfo: {
    padding: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFF0E6',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  timeBadgeText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  quickDifficultyText: {
    fontSize: typography.sizes.xs - 2,
    color: colors.muted,
  },
  quickRecipeTitle: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    minHeight: 32,
  },
  quickServingsText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
    marginTop: 4,
  },
  recentGrid: {
    gap: spacing.md,
  },
  recentCard: {
    flexDirection: 'row',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  recentImage: {
    width: 120,
    height: 110,
    backgroundColor: colors.surfaceVariant,
  },
  recentBody: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  recentTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentTag: {
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
    backgroundColor: '#FFF0E6',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  recentDifficulty: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
  },
  recentTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  recentMetaRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  recentMeta: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
});
