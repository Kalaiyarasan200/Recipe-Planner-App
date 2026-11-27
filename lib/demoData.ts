import { supabase } from '@/lib/supabase';
import { SAMPLE_RECIPES } from '@/mock/data';
import { formatLocalDate, getMondayOfWeek } from '@/lib/mealPlan';

export const DEMO_EMAIL = process.env.EXPO_PUBLIC_DEMO_EMAIL || 'demo@recipeplanner.app';
export const DEMO_PASSWORD = process.env.EXPO_PUBLIC_DEMO_PASSWORD || 'DemoRecipe2026!';

/**
 * Checks if a given user email corresponds to the dedicated demo account
 */
export function isDemoUser(email?: string | null): boolean {
  if (!email) return false;
  return email.toLowerCase().trim() === DEMO_EMAIL.toLowerCase().trim();
}

/**
 * Seeds fresh demo dataset for the demo user:
 * - 8 curated recipes with photos, ingredients, steps, and nutrition
 * - 7 days of meal plans (Monday - Sunday) for Breakfast, Lunch, Dinner
 * - Sample categorized shopping checklist
 */
export async function seedDemoData(userId: string): Promise<{
  recipesCount: number;
  plansCount: number;
  itemsCount: number;
}> {
  // 1. Check existing recipes to avoid duplicates
  const { data: existingRecipes } = await supabase
    .from('recipes')
    .select('id, title')
    .eq('user_id', userId);

  const existingTitles = new Set(
    (existingRecipes || []).map((r: { title: string }) => r.title.toLowerCase().trim())
  );

  const demoRecipes = SAMPLE_RECIPES.slice(0, 8);
  const insertedRecipeIds: string[] = [];

  for (const r of demoRecipes) {
    if (existingTitles.has(r.title.toLowerCase().trim())) {
      const match = existingRecipes?.find(
        (er: { title: string; id: string }) => er.title.toLowerCase().trim() === r.title.toLowerCase().trim()
      );
      if (match) insertedRecipeIds.push(match.id);
      continue;
    }

    const { data: recipeRow, error: rErr } = await supabase
      .from('recipes')
      .insert({
        user_id: userId,
        title: r.title,
        description: r.description,
        image_url: r.imageUrl,
        source_url: 'https://recipeplanner.app/demo',
        prep_minutes: r.prepTime || 15,
        cook_minutes: r.cookTime || 20,
        servings: r.servings || 4,
        difficulty: (r.difficulty || 'medium').toLowerCase(),
        tags: r.tags || [],
        steps: r.instructions || [],
      })
      .select('id')
      .single();

    if (rErr || !recipeRow) {
      console.warn('[demoData] Failed to insert recipe:', r.title, rErr?.message);
      continue;
    }

    insertedRecipeIds.push(recipeRow.id);

    // Insert ingredients
    if (r.ingredients && r.ingredients.length > 0) {
      const ingPayload = r.ingredients.map((ing, idx) => ({
        recipe_id: recipeRow.id,
        name: ing.name,
        amount: typeof ing.amount === 'number' ? ing.amount : parseFloat(ing.amount as string) || 1,
        unit: ing.unit,
        category: ing.category || 'Other',
        position: idx,
      }));

      await supabase.from('recipe_ingredients').insert(ingPayload);
    }
  }

  // 2. Seed a full 7-day week of meal plans (Monday to Sunday)
  const monday = getMondayOfWeek(new Date());
  let plansCount = 0;

  if (insertedRecipeIds.length >= 4) {
    const mealSchedule = [
      // Day 0: Monday
      { dayOffset: 0, mealType: 'breakfast', recipeIdx: 3 }, // Pancakes
      { dayOffset: 0, mealType: 'lunch', recipeIdx: 1 }, // Salad
      { dayOffset: 0, mealType: 'dinner', recipeIdx: 0 }, // Tuscan Chicken
      // Day 1: Tuesday
      { dayOffset: 1, mealType: 'breakfast', recipeIdx: 5 }, // Avocado Toast
      { dayOffset: 1, mealType: 'lunch', recipeIdx: 4 }, // Smoothie
      { dayOffset: 1, mealType: 'dinner', recipeIdx: 2 }, // Coconut Curry
      // Day 2: Wednesday
      { dayOffset: 2, mealType: 'breakfast', recipeIdx: 4 }, // Smoothie
      { dayOffset: 2, mealType: 'lunch', recipeIdx: 1 }, // Salad
      { dayOffset: 2, mealType: 'dinner', recipeIdx: 6 }, // Tonkotsu Ramen
      // Day 3: Thursday
      { dayOffset: 3, mealType: 'breakfast', recipeIdx: 5 }, // Avocado Toast
      { dayOffset: 3, mealType: 'lunch', recipeIdx: 3 }, // Pancakes
      { dayOffset: 3, mealType: 'dinner', recipeIdx: 7 }, // Salmon
      // Day 4: Friday
      { dayOffset: 4, mealType: 'lunch', recipeIdx: 1 }, // Salad
      { dayOffset: 4, mealType: 'dinner', recipeIdx: 0 }, // Tuscan Chicken
      // Day 5: Saturday
      { dayOffset: 5, mealType: 'breakfast', recipeIdx: 3 }, // Pancakes
      { dayOffset: 5, mealType: 'dinner', recipeIdx: 6 }, // Tonkotsu Ramen
      // Day 6: Sunday
      { dayOffset: 6, mealType: 'breakfast', recipeIdx: 5 }, // Avocado Toast
      { dayOffset: 6, mealType: 'dinner', recipeIdx: 2 }, // Coconut Curry
    ];

    for (const slot of mealSchedule) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + slot.dayOffset, 12, 0, 0);
      const dateStr = formatLocalDate(d);
      const recipeId = insertedRecipeIds[slot.recipeIdx % insertedRecipeIds.length];

      const { error: planErr } = await supabase
        .from('meal_plans')
        .upsert(
          {
            user_id: userId,
            planned_date: dateStr,
            meal_type: slot.mealType,
            recipe_id: recipeId,
            servings: 2,
          },
          { onConflict: 'user_id,planned_date,meal_type' }
        );

      if (!planErr) plansCount++;
    }
  }

  // 3. Seed Sample Shopping List
  const sampleShopping = [
    { name: 'Baby Spinach', amount: 150, unit: 'g', category: 'Produce', checked: true },
    { name: 'Cherry Tomatoes', amount: 250, unit: 'g', category: 'Produce', checked: true },
    { name: 'Avocados', amount: 3, unit: 'whole', category: 'Produce', checked: false },
    { name: 'Fresh Lemons', amount: 4, unit: 'whole', category: 'Produce', checked: false },
    { name: 'Heavy Cream', amount: 200, unit: 'ml', category: 'Dairy & Eggs', checked: true },
    { name: 'Parmesan Wedge', amount: 100, unit: 'g', category: 'Dairy & Eggs', checked: false },
    { name: 'Greek Yogurt', amount: 500, unit: 'g', category: 'Dairy & Eggs', checked: false },
    { name: 'Pasture-Raised Eggs', amount: 1, unit: 'dozen', category: 'Dairy & Eggs', checked: false },
    { name: 'Chicken Breasts', amount: 500, unit: 'g', category: 'Meat & Seafood', checked: false },
    { name: 'Salmon Fillets', amount: 2, unit: 'fillets', category: 'Meat & Seafood', checked: false },
    { name: 'Penne Pasta', amount: 500, unit: 'g', category: 'Pantry & Grains', checked: true },
    { name: 'Extra Virgin Olive Oil', amount: 1, unit: 'bottle', category: 'Pantry & Grains', checked: false },
    { name: 'Artisan Sourdough Loaf', amount: 1, unit: 'loaf', category: 'Bakery', checked: false, is_custom: true },
    { name: 'Dark Roast Coffee Beans', amount: 1, unit: 'bag', category: 'Pantry & Grains', checked: true, is_custom: true },
  ];

  let itemsCount = 0;
  for (const item of sampleShopping) {
    const payload: Record<string, any> = {
      user_id: userId,
      name: item.name,
      amount: item.amount,
      unit: item.unit,
      category: item.category,
      checked: item.checked,
      is_custom: item.is_custom || false,
    };

    const { error: itemErr } = await supabase.from('shopping_items').insert(payload);
    if (!itemErr) itemsCount++;
  }

  return {
    recipesCount: insertedRecipeIds.length,
    plansCount,
    itemsCount,
  };
}

/**
 * Completely resets and repopulates the demo dataset for the demo user
 */
export async function resetDemoData(userId: string): Promise<void> {
  // Delete all existing user data
  await Promise.all([
    supabase.from('meal_plans').delete().eq('user_id', userId),
    supabase.from('shopping_items').delete().eq('user_id', userId),
    supabase.from('recipes').delete().eq('user_id', userId),
  ]);

  // Re-seed fresh demo data
  await seedDemoData(userId);
}
