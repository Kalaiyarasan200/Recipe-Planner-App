export type UnitGroup = 'mass' | 'volume' | 'count';

export interface RawIngredientInput {
  name: string;
  amount: number | null | undefined;
  unit: string | null | undefined;
  category?: string | null | undefined;
  recipeTitle?: string;
  recipeServings?: number;
  plannedServings?: number;
}

export interface ShoppingLine {
  id?: string;
  name: string;
  amount: number;
  unit: string;
  category: string;
  displayAmount: string;
  unitGroup: UnitGroup;
  checked?: boolean;
  isCustom?: boolean;
  recipeNames?: string[];
  createdAt?: string;
}

/**
 * Standard categories in preferred grocery store display order
 */
export const CATEGORY_ORDER = [
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Pantry & Grains',
  'Bakery',
  'Frozen',
  'Spices & Seasonings',
  'Other',
];

/**
 * Map irregular and common category strings to standard categories
 */
export function normalizeCategory(category?: string | null): string {
  if (!category) return 'Other';
  const c = category.trim().toLowerCase();

  if (c.includes('produce') || c.includes('vegetable') || c.includes('fruit') || c.includes('herb')) {
    return 'Produce';
  }
  if (c.includes('dairy') || c.includes('egg') || c.includes('cheese') || c.includes('milk') || c.includes('yogurt')) {
    return 'Dairy & Eggs';
  }
  if (c.includes('meat') || c.includes('seafood') || c.includes('poultry') || c.includes('fish') || c.includes('chicken') || c.includes('beef') || c.includes('pork')) {
    return 'Meat & Seafood';
  }
  if (c.includes('bakery') || c.includes('bread') || c.includes('pastry') || c.includes('bun')) {
    return 'Bakery';
  }
  if (c.includes('frozen') || c.includes('ice cream')) {
    return 'Frozen';
  }
  if (c.includes('spice') || c.includes('seasoning') || c.includes('curry powder')) {
    return 'Spices & Seasonings';
  }
  if (c.includes('pantry') || c.includes('grain') || c.includes('pasta') || c.includes('canned') || c.includes('sauce') || c.includes('oil')) {
    return 'Pantry & Grains';
  }

  return 'Other';
}

/**
 * Normalizes ingredient names:
 * - Trims and lowercases
 * - Removes parenthetical descriptions like "(chopped)", "(diced)", "(melted)"
 * - Singularizes common plurals like "onions" -> "onion", "tomatoes" -> "tomato", "apples" -> "apple"
 */
export function normalizeIngredientName(rawName: string): string {
  if (!rawName) return '';

  // 1. Remove parenthetical descriptions, e.g. "Onions (finely diced)" -> "Onions"
  let clean = rawName.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();

  // 2. Remove common leading adjectives
  clean = clean.replace(/^(fresh|organic|raw|chopped|sliced|diced|grated|minced|melted)\s+/i, '').trim();

  // 3. Handle simple plurals:
  // e.g. "berries" -> "berry"
  if (clean.endsWith('berries')) {
    clean = clean.slice(0, -3) + 'y';
  } else if (clean.endsWith('ies') && clean.length > 4) {
    clean = clean.slice(0, -3) + 'y';
  }
  // e.g. "tomatoes" -> "tomato", "potatoes" -> "potato"
  else if (clean.endsWith('oes') && clean.length > 4) {
    clean = clean.slice(0, -2);
  }
  // e.g. "peaches", "radishes"
  else if ((clean.endsWith('shes') || clean.endsWith('ches') || clean.endsWith('xes')) && clean.length > 5) {
    clean = clean.slice(0, -2);
  }
  // general plural: "onions" -> "onion", "carrots" -> "carrot", "apples" -> "apple", "eggs" -> "egg"
  else if (clean.endsWith('s') && !clean.endsWith('ss') && !clean.endsWith('us') && clean.length > 3) {
    clean = clean.slice(0, -1);
  }

  // Capitalize words for clean display
  return clean
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Detects unit group and base factor for mass, volume, and count
 */
export function detectUnit(rawUnit?: string | null): {
  group: UnitGroup;
  factor: number;
  baseUnit: string;
} {
  if (!rawUnit) {
    return { group: 'count', factor: 1, baseUnit: 'piece' };
  }

  const u = rawUnit.trim().toLowerCase();

  // Mass units -> base unit: gram (g)
  if (u === 'g' || u === 'gram' || u === 'grams') {
    return { group: 'mass', factor: 1, baseUnit: 'g' };
  }
  if (u === 'kg' || u === 'kilogram' || u === 'kilograms') {
    return { group: 'mass', factor: 1000, baseUnit: 'g' };
  }
  if (u === 'oz' || u === 'ounce' || u === 'ounces') {
    return { group: 'mass', factor: 28.3495, baseUnit: 'g' };
  }
  if (u === 'lb' || u === 'lbs' || u === 'pound' || u === 'pounds') {
    return { group: 'mass', factor: 453.592, baseUnit: 'g' };
  }

  // Volume units -> base unit: milliliter (ml)
  if (u === 'ml' || u === 'milliliter' || u === 'milliliters') {
    return { group: 'volume', factor: 1, baseUnit: 'ml' };
  }
  if (u === 'l' || u === 'liter' || u === 'liters' || u === 'litre' || u === 'litres') {
    return { group: 'volume', factor: 1000, baseUnit: 'ml' };
  }
  if (u === 'tsp' || u === 'teaspoon' || u === 'teaspoons') {
    return { group: 'volume', factor: 5, baseUnit: 'ml' };
  }
  if (u === 'tbsp' || u === 'tablespoon' || u === 'tablespoons') {
    return { group: 'volume', factor: 15, baseUnit: 'ml' };
  }
  if (u === 'cup' || u === 'cups') {
    return { group: 'volume', factor: 240, baseUnit: 'ml' };
  }
  if (u === 'fl_oz' || u === 'fl oz' || u === 'fluid ounce' || u === 'fluid ounces') {
    return { group: 'volume', factor: 30, baseUnit: 'ml' };
  }

  // Count / Discrete items
  let singular = u;
  if (singular.endsWith('pieces')) singular = 'piece';
  if (singular.endsWith('cloves')) singular = 'clove';
  if (singular.endsWith('stalks')) singular = 'stalk';
  if (singular.endsWith('heads')) singular = 'head';
  if (singular.endsWith('slices')) singular = 'slice';
  if (singular.endsWith('cans')) singular = 'can';
  if (singular.endsWith('pinches')) singular = 'pinch';
  if (singular.endsWith('fillets')) singular = 'fillet';
  if (singular.endsWith('leaves')) singular = 'leaf';

  return { group: 'count', factor: 1, baseUnit: singular };
}

/**
 * Formats a raw scaled base amount into friendly grocery display text
 * e.g., 1500 g -> 1.5 kg, 750 g -> 750 g, 2000 ml -> 2 l, 4 piece -> 4 piece
 */
export function formatDisplayAmount(
  totalBase: number,
  unitGroup: UnitGroup,
  baseUnit: string
): { displayAmount: string; unit: string; value: number } {
  if (unitGroup === 'mass') {
    if (totalBase >= 1000) {
      const kg = Number((totalBase / 1000).toFixed(2));
      return { displayAmount: `${kg} kg`, unit: 'kg', value: kg };
    }
    const g = Math.round(totalBase);
    return { displayAmount: `${g} g`, unit: 'g', value: g };
  }

  if (unitGroup === 'volume') {
    if (totalBase >= 1000) {
      const l = Number((totalBase / 1000).toFixed(2));
      return { displayAmount: `${l} l`, unit: 'l', value: l };
    }
    const ml = Math.round(totalBase);
    return { displayAmount: `${ml} ml`, unit: 'ml', value: ml };
  }

  // Count items
  const count = Number(totalBase.toFixed(totalBase % 1 === 0 ? 0 : 1));
  const unitLabel = baseUnit || 'piece';
  return {
    displayAmount: `${count} ${unitLabel}`.trim(),
    unit: unitLabel,
    value: count,
  };
}

/**
 * Core Algorithm: scales ingredients, normalizes names and units,
 * and combines identical ingredients within the same unit group.
 */
export function combineIngredients(inputs: RawIngredientInput[]): ShoppingLine[] {
  interface Accumulator {
    canonicalName: string;
    totalBaseAmount: number;
    unitGroup: UnitGroup;
    baseUnit: string;
    category: string;
    recipes: Set<string>;
  }

  const map = new Map<string, Accumulator>();

  for (const item of inputs) {
    if (!item.name || !item.name.trim()) continue;

    const normName = normalizeIngredientName(item.name);
    const { group, factor, baseUnit } = detectUnit(item.unit);

    // Scaling: amount * (mealServings / recipeServings)
    const mealServings = item.plannedServings && item.plannedServings > 0 ? item.plannedServings : 2;
    const recipeServings = item.recipeServings && item.recipeServings > 0 ? item.recipeServings : 2;
    const scale = mealServings / recipeServings;

    const rawAmount = typeof item.amount === 'number' && !isNaN(item.amount) && item.amount > 0 ? item.amount : 1;
    const scaledBaseAmount = rawAmount * scale * factor;

    // Composite key: normalized name + unit group
    const key = `${normName.toLowerCase()}:::${group}:::${group === 'count' ? baseUnit : ''}`;

    if (!map.has(key)) {
      map.set(key, {
        canonicalName: normName,
        totalBaseAmount: scaledBaseAmount,
        unitGroup: group,
        baseUnit,
        category: normalizeCategory(item.category),
        recipes: new Set<string>(item.recipeTitle ? [item.recipeTitle] : []),
      });
    } else {
      const acc = map.get(key)!;
      acc.totalBaseAmount += scaledBaseAmount;
      if (item.recipeTitle) acc.recipes.add(item.recipeTitle);
      // Prefer non-Other category if newly found
      if (acc.category === 'Other' && item.category) {
        acc.category = normalizeCategory(item.category);
      }
    }
  }

  const results: ShoppingLine[] = [];

  for (const acc of map.values()) {
    const { displayAmount, unit, value } = formatDisplayAmount(
      acc.totalBaseAmount,
      acc.unitGroup,
      acc.baseUnit
    );

    results.push({
      name: acc.canonicalName,
      amount: value,
      unit,
      category: acc.category,
      displayAmount,
      unitGroup: acc.unitGroup,
      checked: false,
      isCustom: false,
      recipeNames: Array.from(acc.recipes),
    });
  }

  // Sort alphabetically by category, then by name
  return results.sort((a, b) => {
    if (a.category !== b.category) {
      return a.category.localeCompare(b.category);
    }
    return a.name.localeCompare(b.name);
  });
}

/**
 * Merge generated shopping lines with existing custom user items.
 * Custom items are strictly preserved, while previous auto-generated items are refreshed.
 */
export function mergeWithCustomItems(
  generatedLines: ShoppingLine[],
  existingItems: ShoppingLine[]
): ShoppingLine[] {
  const customItems = existingItems.filter((i) => i.isCustom);
  return [...generatedLines, ...customItems];
}

/**
 * Groups a flat array of ShoppingLine items into a map by category
 */
export function groupShoppingLinesByCategory(
  lines: ShoppingLine[]
): Record<string, ShoppingLine[]> {
  const grouped: Record<string, ShoppingLine[]> = {};

  for (const cat of CATEGORY_ORDER) {
    grouped[cat] = [];
  }

  for (const item of lines) {
    const cat = item.category || 'Other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }

  // Remove empty categories
  const result: Record<string, ShoppingLine[]> = {};
  for (const cat of CATEGORY_ORDER) {
    if (grouped[cat] && grouped[cat].length > 0) {
      result[cat] = grouped[cat];
    }
  }

  // Any extra categories not in predefined list
  for (const [cat, items] of Object.entries(grouped)) {
    if (!result[cat] && items.length > 0) {
      result[cat] = items;
    }
  }

  return result;
}
