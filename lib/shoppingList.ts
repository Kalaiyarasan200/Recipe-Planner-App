import { supabase } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAMPLE_RECIPES } from '@/mock/data';

// Re-export pure types and functions from shoppingAlgo
export * from './shoppingAlgo';

import {
  RawIngredientInput,
  ShoppingLine,
  combineIngredients,
  detectUnit,
  normalizeCategory,
} from './shoppingAlgo';

const CUSTOM_ITEM_IDS_STORAGE_KEY = '@recipe_planner_custom_shopping_ids';

// ==============================================================================
// ASYNC STORAGE CUSTOM ITEM ID TRACKER
// Guarantees custom items are preserved across all environments
// ==============================================================================

export async function getCustomItemIds(): Promise<Set<string>> {
  try {
    const json = await AsyncStorage.getItem(CUSTOM_ITEM_IDS_STORAGE_KEY);
    return new Set(json ? JSON.parse(json) : []);
  } catch {
    return new Set();
  }
}

export async function registerCustomItemId(id: string): Promise<void> {
  try {
    const ids = await getCustomItemIds();
    ids.add(id);
    await AsyncStorage.setItem(CUSTOM_ITEM_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch (err) {
    console.warn('[shoppingList] Failed to save custom item id:', err);
  }
}

export async function unregisterCustomItemId(id: string): Promise<void> {
  try {
    const ids = await getCustomItemIds();
    ids.delete(id);
    await AsyncStorage.setItem(CUSTOM_ITEM_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch (err) {
    console.warn('[shoppingList] Failed to delete custom item id:', err);
  }
}

// ==============================================================================
// SUPABASE OPERATIONS
// ==============================================================================

/**
 * Loads all meal_plans in the date range with their recipes and recipe_ingredients,
 * scales ingredients to planned servings, and generates a unified shopping list.
 */
export async function generateShoppingList(
  startDateStr: string,
  endDateStr: string
): Promise<ShoppingLine[]> {
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;

  const rawInputs: RawIngredientInput[] = [];

  if (userId) {
    // 1. Fetch from Supabase meal_plans joined with recipes and recipe_ingredients
    const { data: plansData, error: plansError } = await supabase
      .from('meal_plans')
      .select(`
        *,
        recipes (
          *,
          recipe_ingredients (*)
        )
      `)
      .gte('planned_date', startDateStr)
      .lte('planned_date', endDateStr);

    if (plansError) {
      console.warn('[shoppingList] Error querying meal plans:', plansError.message);
    }

    if (plansData && plansData.length > 0) {
      for (const plan of plansData) {
        const recipe = plan.recipes;
        if (!recipe) continue;

        const recipeServings = recipe.servings || 2;
        const plannedServings = plan.servings || recipeServings;

        const ingredients = recipe.recipe_ingredients || [];
        for (const ing of ingredients) {
          rawInputs.push({
            name: ing.name,
            amount: ing.amount,
            unit: ing.unit,
            category: ing.category,
            recipeTitle: recipe.title,
            recipeServings,
            plannedServings,
          });
        }
      }
    }
  }

  // Fallback to sample recipes if Supabase returns 0 plans (for demo/preview)
  if (rawInputs.length === 0) {
    const demoSample = SAMPLE_RECIPES.slice(0, 3);
    for (const r of demoSample) {
      for (const ing of r.ingredients) {
        rawInputs.push({
          name: ing.name,
          amount: typeof ing.amount === 'number' ? ing.amount : parseFloat(ing.amount as string) || 1,
          unit: ing.unit,
          category: ing.category,
          recipeTitle: r.title,
          recipeServings: r.servings,
          plannedServings: r.servings,
        });
      }
    }
  }

  return combineIngredients(rawInputs);
}

/**
 * Fetch all current shopping items from Supabase.
 */
export async function fetchShoppingList(): Promise<ShoppingLine[]> {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) return [];

  const customIds = await getCustomItemIds();

  const { data, error } = await supabase
    .from('shopping_items')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[shoppingList] Error fetching items:', error.message);
    return [];
  }

  return (data || []).map((row: any) => {
    const isCustom = row.is_custom === true || customIds.has(row.id);
    const { group, baseUnit } = detectUnit(row.unit);
    const displayAmount = row.amount ? `${row.amount} ${row.unit || ''}`.trim() : (row.unit || '');

    return {
      id: row.id,
      name: row.name,
      amount: row.amount ?? 0,
      unit: row.unit || '',
      category: normalizeCategory(row.category),
      displayAmount: displayAmount || '1 piece',
      unitGroup: group,
      checked: Boolean(row.checked),
      isCustom,
      createdAt: row.created_at,
    };
  });
}

/**
 * Add a custom item entered manually by the user.
 */
export async function addCustomItem(
  name: string,
  amount?: number | null,
  unit?: string | null,
  category?: string | null
): Promise<ShoppingLine> {
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData?.user) {
    throw new Error('You must be signed in to add items.');
  }

  const userId = authData.user.id;
  const normCategory = normalizeCategory(category);
  const { group } = detectUnit(unit);

  const payload: Record<string, any> = {
    user_id: userId,
    name: name.trim(),
    amount: amount ?? null,
    unit: unit ? unit.trim() : null,
    category: normCategory,
    checked: false,
    is_custom: true,
  };

  let resultRow: any = null;
  const { data, error } = await supabase
    .from('shopping_items')
    .insert(payload)
    .select()
    .single();

  if (error) {
    // If is_custom column doesn't exist yet, retry without is_custom
    if (error.message.includes('is_custom')) {
      delete payload.is_custom;
      const retry = await supabase
        .from('shopping_items')
        .insert(payload)
        .select()
        .single();
      if (retry.error) throw new Error(retry.error.message);
      resultRow = retry.data;
    } else {
      throw new Error(error.message);
    }
  } else {
    resultRow = data;
  }

  // Register in local custom registry
  await registerCustomItemId(resultRow.id);

  return {
    id: resultRow.id,
    name: resultRow.name,
    amount: resultRow.amount ?? 0,
    unit: resultRow.unit || '',
    category: normCategory,
    displayAmount: resultRow.amount ? `${resultRow.amount} ${resultRow.unit || ''}`.trim() : (resultRow.unit || '1'),
    unitGroup: group,
    checked: false,
    isCustom: true,
    createdAt: resultRow.created_at,
  };
}

/**
 * Toggle checked status of a shopping item.
 */
export async function toggleItemChecked(id: string, currentChecked: boolean): Promise<boolean> {
  const nextChecked = !currentChecked;
  const { error } = await supabase
    .from('shopping_items')
    .update({ checked: nextChecked })
    .eq('id', id);

  if (error) {
    console.error('[shoppingList] Toggle failed:', error.message);
    throw new Error(error.message);
  }

  return nextChecked;
}

/**
 * Delete a shopping item by ID.
 */
export async function deleteShoppingItem(id: string): Promise<void> {
  const { error } = await supabase
    .from('shopping_items')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('[shoppingList] Delete failed:', error.message);
    throw new Error(error.message);
  }

  await unregisterCustomItemId(id);
}

/**
 * Remove all checked items.
 */
export async function clearCheckedItems(): Promise<number> {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) return 0;

  const { data, error } = await supabase
    .from('shopping_items')
    .delete()
    .eq('user_id', authData.user.id)
    .eq('checked', true)
    .select('id');

  if (error) {
    console.error('[shoppingList] Clear checked failed:', error.message);
    throw new Error(error.message);
  }

  return (data || []).length;
}

/**
 * Full Sync: Generates a shopping list from the weekly meal plan,
 * deletes previous auto-generated items from Supabase, preserves all custom items,
 * and batch-inserts the new list.
 */
export async function syncShoppingListFromPlan(
  startDateStr: string,
  endDateStr: string
): Promise<ShoppingLine[]> {
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData?.user) {
    throw new Error('You must be signed in to generate a shopping list.');
  }

  const userId = authData.user.id;
  const customIds = await getCustomItemIds();

  // 1. Generate items from meal plans
  const generatedLines = await generateShoppingList(startDateStr, endDateStr);

  // 2. Fetch existing items
  const { data: existingRows } = await supabase
    .from('shopping_items')
    .select('id, is_custom');

  // Identify generated items to delete (items that are NOT custom)
  const idsToDelete = (existingRows || [])
    .filter((row: any) => row.is_custom !== true && !customIds.has(row.id))
    .map((row: any) => row.id);

  if (idsToDelete.length > 0) {
    await supabase
      .from('shopping_items')
      .delete()
      .in('id', idsToDelete);
  }

  // 3. Batch-insert newly generated lines
  if (generatedLines.length > 0) {
    const insertPayload = generatedLines.map((line) => ({
      user_id: userId,
      name: line.name,
      amount: line.amount,
      unit: line.unit,
      category: line.category,
      checked: false,
      is_custom: false,
    }));

    // Try inserting with is_custom
    const { error: insertErr } = await supabase
      .from('shopping_items')
      .insert(insertPayload);

    if (insertErr && insertErr.message.includes('is_custom')) {
      // Retry without is_custom column if not migrated
      const cleanPayload = insertPayload.map(({ is_custom, ...rest }) => rest);
      await supabase.from('shopping_items').insert(cleanPayload);
    }
  }

  // 4. Return refreshed unified list
  return fetchShoppingList();
}
