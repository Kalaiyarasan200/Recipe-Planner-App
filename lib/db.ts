import { supabase } from '@/lib/supabase';
import {
  RecipeRow,
  RecipeWithIngredients,
  CreateRecipeInput,
  UpdateRecipeInput,
  RecipeIngredientRow,
} from '@/types/database';

/**
 * Fetch all recipes belonging to the authenticated user.
 * RLS automatically ensures only the user's rows are returned.
 */
export async function getRecipes(): Promise<RecipeWithIngredients[]> {
  const { data, error } = await supabase
    .from('recipes')
    .select(`
      *,
      recipe_ingredients (*)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[db] Error fetching recipes:', error.message);
    throw new Error(error.message);
  }

  // Sort ingredients by position
  return (data || []).map((recipe: any) => ({
    ...recipe,
    recipe_ingredients: (recipe.recipe_ingredients || []).sort(
      (a: RecipeIngredientRow, b: RecipeIngredientRow) => a.position - b.position
    ),
  }));
}

/**
 * Fetch a single recipe by its ID with its ingredients.
 */
export async function getRecipe(id: string): Promise<RecipeWithIngredients | null> {
  const { data, error } = await supabase
    .from('recipes')
    .select(`
      *,
      recipe_ingredients (*)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('[db] Error fetching recipe by id:', error.message);
    throw new Error(error.message);
  }

  if (!data) return null;

  return {
    ...data,
    recipe_ingredients: (data.recipe_ingredients || []).sort(
      (a: RecipeIngredientRow, b: RecipeIngredientRow) => a.position - b.position
    ),
  };
}

/**
 * Create a new recipe and its ingredients in a transaction-like sequence.
 */
export async function createRecipe(input: CreateRecipeInput): Promise<RecipeWithIngredients> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData?.user) {
    throw new Error('You must be signed in to create a recipe.');
  }

  const userId = authData.user.id;

  // 1. Insert Recipe row
  const recipePayload = {
    user_id: userId,
    title: input.title.trim(),
    description: input.description ?? null,
    image_url: input.image_url ?? null,
    source_url: input.source_url ?? null,
    prep_minutes: input.prep_minutes ?? 0,
    cook_minutes: input.cook_minutes ?? 0,
    servings: input.servings ?? 2,
    difficulty: input.difficulty ?? 'easy',
    tags: input.tags ?? [],
    steps: input.steps ?? [],
  };

  const { data: recipeData, error: recipeError } = await supabase
    .from('recipes')
    .insert(recipePayload)
    .select()
    .single();

  if (recipeError || !recipeData) {
    console.error('[db] Error inserting recipe:', recipeError?.message);
    throw new Error(recipeError?.message || 'Failed to create recipe.');
  }

  const recipeId = recipeData.id;
  let createdIngredients: RecipeIngredientRow[] = [];

  // 2. Insert Ingredients if provided
  if (input.ingredients && input.ingredients.length > 0) {
    const ingredientsPayload = input.ingredients.map((ing, index) => ({
      recipe_id: recipeId,
      name: ing.name.trim(),
      amount: ing.amount ?? null,
      unit: ing.unit ?? null,
      category: ing.category ?? 'Other',
      position: ing.position ?? index,
    }));

    const { data: ingData, error: ingError } = await supabase
      .from('recipe_ingredients')
      .insert(ingredientsPayload)
      .select();

    if (ingError) {
      console.warn('[db] Warning: recipe created but ingredients insert failed:', ingError.message);
    } else {
      createdIngredients = ingData || [];
    }
  }

  return {
    ...recipeData,
    recipe_ingredients: createdIngredients.sort((a, b) => a.position - b.position),
  };
}

/**
 * Update an existing recipe and optionally update its ingredients.
 */
export async function updateRecipe(
  id: string,
  input: UpdateRecipeInput
): Promise<RecipeWithIngredients> {
  const updatePayload: Record<string, any> = {};

  if (input.title !== undefined) updatePayload.title = input.title.trim();
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.image_url !== undefined) updatePayload.image_url = input.image_url;
  if (input.source_url !== undefined) updatePayload.source_url = input.source_url;
  if (input.prep_minutes !== undefined) updatePayload.prep_minutes = input.prep_minutes;
  if (input.cook_minutes !== undefined) updatePayload.cook_minutes = input.cook_minutes;
  if (input.servings !== undefined) updatePayload.servings = input.servings;
  if (input.difficulty !== undefined) updatePayload.difficulty = input.difficulty;
  if (input.tags !== undefined) updatePayload.tags = input.tags;
  if (input.steps !== undefined) updatePayload.steps = input.steps;

  // 1. Update recipe row
  const { data: recipeData, error: recipeError } = await supabase
    .from('recipes')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (recipeError || !recipeData) {
    console.error('[db] Error updating recipe:', recipeError?.message);
    throw new Error(recipeError?.message || 'Failed to update recipe.');
  }

  // 2. Update ingredients if supplied
  if (input.ingredients !== undefined) {
    // Delete existing ingredients and re-insert new list
    await supabase.from('recipe_ingredients').delete().eq('recipe_id', id);

    if (input.ingredients.length > 0) {
      const ingredientsPayload = input.ingredients.map((ing, index) => ({
        recipe_id: id,
        name: ing.name.trim(),
        amount: ing.amount ?? null,
        unit: ing.unit ?? null,
        category: ing.category ?? 'Other',
        position: ing.position ?? index,
      }));

      await supabase.from('recipe_ingredients').insert(ingredientsPayload);
    }
  }

  // Fetch full updated recipe with ingredients
  const fullUpdated = await getRecipe(id);
  if (!fullUpdated) {
    throw new Error('Updated recipe could not be re-fetched.');
  }

  return fullUpdated;
}

/**
 * Delete a recipe by ID. Cascading foreign keys in Postgres
 * automatically delete recipe_ingredients and associated meal_plans.
 */
export async function deleteRecipe(id: string): Promise<{ success: boolean }> {
  const { error } = await supabase.from('recipes').delete().eq('id', id);

  if (error) {
    console.error('[db] Error deleting recipe:', error.message);
    throw new Error(error.message);
  }

  return { success: true };
}
