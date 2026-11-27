import { supabase } from '@/lib/supabase';
import { GLOBAL_70_RECIPES } from '@/mock/globalRecipes';
import { DESSERTS_AND_JUICES_RECIPES } from '@/mock/dessertsAndJuices';
import { RecipeDifficulty } from '@/types/database';

export const ALL_CURATED_RECIPES = [
  ...GLOBAL_70_RECIPES,
  ...DESSERTS_AND_JUICES_RECIPES,
];

export interface SeedProgress {
  current: number;
  total: number;
  currentTitle: string;
}

export interface SeedResult {
  inserted: number;
  skipped: number;
  total: number;
}

/**
 * Seeds the 94 curated world recipes, desserts, and fresh juices
 * into Supabase for the current authenticated user.
 * 
 * Idempotent: checks for existing recipe titles so duplicate copies are not created.
 */
export async function seedGlobalRecipes(
  onProgress?: (progress: SeedProgress) => void
): Promise<SeedResult> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData?.user) {
    throw new Error('You must be signed in to seed recipes into your account.');
  }

  const userId = authData.user.id;

  // 1. Fetch user's existing recipe titles to prevent duplicates
  const { data: existingRecipes, error: fetchError } = await supabase
    .from('recipes')
    .select('title')
    .eq('user_id', userId);

  if (fetchError) {
    throw new Error(`Failed to check existing recipes: ${fetchError.message}`);
  }

  const existingTitles = new Set(
    (existingRecipes || []).map((r: { title: string }) => r.title.toLowerCase().trim())
  );

  const recipesToInsert = ALL_CURATED_RECIPES.filter(
    (r) => !existingTitles.has(r.title.toLowerCase().trim())
  );

  const skippedCount = ALL_CURATED_RECIPES.length - recipesToInsert.length;

  if (recipesToInsert.length === 0) {
    return {
      inserted: 0,
      skipped: skippedCount,
      total: ALL_CURATED_RECIPES.length,
    };
  }

  let insertedCount = 0;

  // 2. Insert recipes one by one or in small batches with progress reporting
  for (let i = 0; i < recipesToInsert.length; i++) {
    const r = recipesToInsert[i];

    onProgress?.({
      current: i + 1,
      total: recipesToInsert.length,
      currentTitle: r.title,
    });

    // Normalize difficulty to db constraint ('easy' | 'medium' | 'hard')
    let diff: RecipeDifficulty = 'medium';
    const lowerDiff = (r.difficulty || '').toLowerCase();
    if (lowerDiff === 'easy' || lowerDiff === 'medium' || lowerDiff === 'hard') {
      diff = lowerDiff as RecipeDifficulty;
    }

    const recipePayload = {
      user_id: userId,
      title: r.title.trim(),
      description: r.description || null,
      image_url: r.imageUrl || null,
      source_url: 'https://recipeplanner.app/global-cuisines',
      prep_minutes: r.prepTime || 15,
      cook_minutes: r.cookTime || 20,
      servings: r.servings || 4,
      difficulty: diff,
      tags: r.tags || [],
      steps: r.instructions || [],
    };

    const { data: insertedRecipe, error: recipeErr } = await supabase
      .from('recipes')
      .insert(recipePayload)
      .select('id')
      .single();

    if (recipeErr || !insertedRecipe) {
      console.warn(`[seed] Failed to insert recipe "${r.title}":`, recipeErr?.message);
      continue;
    }

    insertedCount++;

    // Insert associated ingredients
    if (r.ingredients && r.ingredients.length > 0) {
      const ingredientRows = r.ingredients.map((ing, idx) => ({
        recipe_id: insertedRecipe.id,
        name: ing.name.trim(),
        amount: typeof ing.amount === 'number' ? ing.amount : null,
        unit: ing.unit ? ing.unit.trim() : null,
        category: ing.category || 'Other',
        position: idx,
      }));

      const { error: ingErr } = await supabase
        .from('recipe_ingredients')
        .insert(ingredientRows);

      if (ingErr) {
        console.warn(`[seed] Failed to insert ingredients for "${r.title}":`, ingErr.message);
      }
    }
  }

  return {
    inserted: insertedCount,
    skipped: skippedCount,
    total: ALL_CURATED_RECIPES.length,
  };
}
