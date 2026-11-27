import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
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
import { Chip } from '@/components/Chip';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { getRecipes } from '@/lib/db';
import { RecipeWithIngredients } from '@/types/database';
import { useAppTheme } from '@/store/theme';

const DEFAULT_TAGS = [
  'All',
  'Dessert',
  'Juice',
  'Indian',
  'Japanese',
  'Chinese',
  'Italian',
  'German',
  'USA',
  'UK',
  'Fusion',
  'Smoothie',
  'Curry',
  'Pasta',
  'Noodles',
  'Quick',
  'Vegetarian',
  'High-Protein',
  'Dinner',
  'Healthy',
];

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&w=600&q=80';

export default function RecipesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors: themeColors, isDark } = useAppTheme();

  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');

  const isDesktop = width >= 800;

  // Compute responsive columns for grid
  const numColumns = useMemo(() => {
    if (width >= 1024) return 4;
    if (width >= 640) return 3;
    return 2;
  }, [width]);

  // Load recipes from Supabase
  const fetchRecipesData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await getRecipes();
      setRecipes(data);
    } catch (err: any) {
      console.error('[RecipesScreen] Failed to load recipes:', err);
      setError(err?.message || 'Could not load recipes. Please check your internet connection.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchRecipesData();
  }, [fetchRecipesData]);

  // Auto-refetch when user navigates back to Recipes tab (e.g. after adding or editing a recipe)
  useFocusEffect(
    useCallback(() => {
      fetchRecipesData();
    }, [fetchRecipesData])
  );

  // Derive unique tags from user recipes + default tags
  const allAvailableTags = useMemo(() => {
    const recipeTags = recipes.flatMap((r) => r.tags || []);
    const merged = Array.from(new Set(['All', ...DEFAULT_TAGS, ...recipeTags]));
    return merged.slice(0, 30);
  }, [recipes]);

  // Filter recipes based on query and tag
  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      // Tag filter
      const matchesTag =
        selectedTag === 'All' ||
        (recipe.tags &&
          recipe.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase()));

      // Search query filter (search title, description, or ingredients)
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        recipe.title.toLowerCase().includes(q) ||
        (recipe.description && recipe.description.toLowerCase().includes(q)) ||
        (recipe.recipe_ingredients &&
          recipe.recipe_ingredients.some((ing) =>
            ing.name.toLowerCase().includes(q)
          ));

      return matchesTag && matchesSearch;
    });
  }, [recipes, searchQuery, selectedTag]);

  const navigateToRecipe = (id: string) => {
    router.push(`/recipe/${id}` as any);
  };

  const navigateToNewRecipe = () => {
    router.push('/recipe/new' as any);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: themeColors.background }]}>
      <View style={[styles.container, isDesktop && styles.containerWide]}>
        {/* Header with Title and Action Buttons (Responsive on Mobile & Web) */}
        <View style={[styles.header, isDesktop && styles.headerWide]}>
          <View style={[styles.headerTextGroup, isDesktop && styles.headerTextGroupWide]}>
            <Text style={[styles.title, { color: themeColors.text }]}>Recipe Discovery</Text>
            <Text style={[styles.subtitle, { color: themeColors.muted }]}>
              {recipes.length === 1
                ? '1 delicious recipe in your cookbook'
                : `${recipes.length} delicious recipes in your cookbook`}
            </Text>
          </View>
          <View style={[styles.headerActionsGroup, isDesktop && styles.headerActionsGroupWide]}>
            <Button
              label="Import"
              variant="outline"
              size="sm"
              onPress={() => router.push('/recipe/import' as any)}
              leftIcon={<Ionicons name="link-outline" size={16} color={themeColors.primary} />}
              style={isDesktop ? styles.importButton : styles.actionButtonMobile}
            />
            <Button
              label="New Recipe"
              variant="primary"
              size="sm"
              onPress={navigateToNewRecipe}
              leftIcon={<Ionicons name="add" size={18} color={colors.white} />}
              style={isDesktop ? styles.addButton : styles.actionButtonMobile}
            />
          </View>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchBarContainer, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <Ionicons name="search" size={20} color={themeColors.muted} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by title, description, ingredient..."
            placeholderTextColor={themeColors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: themeColors.text }]}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Clear search query"
              style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="close-circle" size={18} color={themeColors.muted} />
            </Pressable>
          )}
        </View>

        {/* Filter Chips Horizontal Scroll */}
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsContainer}
          >
            {allAvailableTags.map((tag) => (
              <Chip
                key={tag}
                label={tag}
                selected={selectedTag === tag}
                onPress={() => setSelectedTag(tag)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Results Count & Clear Filter */}
        <View style={styles.countRow}>
          <Text style={[styles.countText, { color: themeColors.muted }]}>
            Showing <Text style={[styles.countBold, { color: themeColors.text }]}>{filteredRecipes.length}</Text> of{' '}
            {recipes.length} recipes
          </Text>
          {selectedTag !== 'All' && (
            <Pressable onPress={() => setSelectedTag('All')}>
              <Text style={[styles.resetFilterText, { color: themeColors.primary }]}>Clear filter</Text>
            </Pressable>
          )}
        </View>

        {/* Main Body */}
        {isLoading && recipes.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading your recipes from Supabase...</Text>
          </View>
        ) : error && recipes.length === 0 ? (
          <View style={styles.errorContainer}>
            <View style={styles.errorCard}>
              <Ionicons name="cloud-offline-outline" size={48} color={colors.danger} />
              <Text style={styles.errorTitle}>Unable to load recipes</Text>
              <Text style={styles.errorMessage}>{error}</Text>
              <Button
                label="Try Again"
                variant="primary"
                size="md"
                onPress={() => fetchRecipesData()}
                leftIcon={<Ionicons name="refresh" size={18} color={colors.white} />}
                style={{ marginTop: spacing.md }}
              />
            </View>
          </View>
        ) : recipes.length === 0 ? (
          /* Empty state when user has 0 recipes in database */
          <ScrollView
            contentContainerStyle={styles.emptyScroll}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => fetchRecipesData(true)}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            <EmptyState
              icon="restaurant-outline"
              title="No recipes yet"
              message="Your digital kitchen is empty! Create your first custom recipe, import from URL, or seed 94 authentic global recipes, desserts, and fresh juices from your Profile."
              actionLabel="Add your first recipe"
              onAction={navigateToNewRecipe}
              style={styles.emptyContainer}
            />
            <View style={{ alignItems: 'center', marginTop: -spacing.md, marginBottom: spacing.xl }}>
              <Button
                label="Seed 94 World Recipes & Juices"
                variant="outline"
                size="md"
                onPress={() => router.push('/(tabs)/profile' as any)}
                leftIcon={<Ionicons name="earth" size={18} color={colors.primary} />}
              />
            </View>
          </ScrollView>
        ) : filteredRecipes.length === 0 ? (
          /* Empty state when search or tag yields no results */
          <ScrollView
            contentContainerStyle={styles.emptyScroll}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => fetchRecipesData(true)}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            <EmptyState
              icon="search-outline"
              title="No matching recipes"
              message={`We couldn't find any recipes matching "${searchQuery}". Try different keywords or reset your filters.`}
              actionLabel="Reset Search & Filters"
              onAction={() => {
                setSearchQuery('');
                setSelectedTag('All');
              }}
              style={styles.emptyContainer}
            />
          </ScrollView>
        ) : (
          /* Recipe Grid */
          <ScrollView
            style={styles.gridScrollView}
            contentContainerStyle={styles.gridContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => fetchRecipesData(true)}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            <View style={styles.grid}>
              {filteredRecipes.map((recipe) => {
                const totalMinutes =
                  (recipe.prep_minutes || 0) + (recipe.cook_minutes || 0);
                const tagLabel =
                  recipe.tags && recipe.tags.length > 0
                    ? recipe.tags[0]
                    : 'Homemade';
                const imageUri = recipe.image_url || FALLBACK_IMAGE;

                return (
                  <View
                    key={recipe.id}
                    style={[
                      styles.gridItem,
                      { width: `${100 / numColumns}%` as any },
                    ]}
                  >
                    <Card
                      style={styles.recipeCard}
                      onPress={() => navigateToRecipe(recipe.id)}
                    >
                      <View style={styles.imageWrapper}>
                        <Image
                          source={{ uri: imageUri }}
                          style={styles.recipeImage}
                          resizeMode="cover"
                        />
                        {totalMinutes > 0 && (
                          <View style={styles.timeTag}>
                            <Ionicons
                              name="time-outline"
                              size={12}
                              color={colors.white}
                            />
                            <Text style={styles.timeTagText}>{totalMinutes}m</Text>
                          </View>
                        )}
                        <View style={styles.difficultyBadge}>
                          <Text style={[styles.difficultyBadgeText, { color: themeColors.text }]}>
                            {(recipe.difficulty || 'easy').toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardContent}>
                        <View style={styles.tagPillRow}>
                          <Text style={[styles.tagPill, { backgroundColor: themeColors.surfaceVariant, color: themeColors.primary }]}>{tagLabel}</Text>
                        </View>
                        <Text style={[styles.recipeTitle, { color: themeColors.text }]} numberOfLines={2}>
                          {recipe.title}
                        </Text>
                        <View style={[styles.recipeFooter, { borderTopColor: themeColors.border }]}>
                          <Text style={[styles.servingsText, { color: themeColors.muted }]}>
                            🍽️ {recipe.servings || 2} serv
                          </Text>
                          <Text style={[styles.ingredientsCountText, { color: themeColors.muted }]}>
                            🥗 {recipe.recipe_ingredients?.length || 0} ingr
                          </Text>
                        </View>
                      </View>
                    </Card>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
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
    paddingTop: spacing.xs,
  },
  containerWide: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  gridScrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'column',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    width: '100%',
  },
  headerWide: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTextGroup: {
    width: '100%',
  },
  headerTextGroupWide: {
    flex: 1,
    minWidth: 260,
    marginRight: spacing.md,
    width: 'auto',
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    marginTop: 2,
  },
  headerActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  headerActionsGroupWide: {
    width: 'auto',
  },
  actionButtonMobile: {
    flex: 1,
    minHeight: 40,
  },
  importButton: {
    paddingHorizontal: spacing.sm + 2,
  },
  addButton: {
    paddingHorizontal: spacing.sm + 2,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 48,
    ...shadows.subtle,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
    }),
  },
  clearButton: {
    padding: 4,
  },
  chipsContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  countText: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
  },
  countBold: {
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  resetFilterText: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  loadingText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: spacing.xl,
    alignItems: 'center',
    maxWidth: 420,
    width: '100%',
    ...shadows.card,
  },
  errorTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  errorMessage: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyScroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  gridContainer: {
    padding: spacing.sm,
    paddingBottom: 140,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    padding: spacing.xs + 2,
  },
  recipeCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: 140,
    backgroundColor: colors.surfaceVariant,
    position: 'relative',
  },
  recipeImage: {
    width: '100%',
    height: '100%',
  },
  timeTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(45, 35, 30, 0.82)',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: borderRadius.full,
  },
  timeTagText: {
    color: colors.white,
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
  },
  difficultyBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: borderRadius.xs,
    ...shadows.subtle,
  },
  difficultyBadgeText: {
    fontSize: typography.sizes.xs - 3,
    fontWeight: typography.weights.bold,
    color: colors.text,
    letterSpacing: 0.5,
  },
  cardContent: {
    padding: spacing.sm + 2,
    justifyContent: 'space-between',
    flex: 1,
  },
  tagPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  tagPill: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    backgroundColor: '#FFF0E6',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  recipeTitle: {
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.bold,
    color: colors.text,
    minHeight: 38,
    marginBottom: spacing.xs,
  },
  recipeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
  },
  servingsText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
  },
  ingredientsCountText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
    fontWeight: typography.weights.medium,
  },
});
