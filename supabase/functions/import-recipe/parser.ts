/**
 * Recipe HTML and JSON-LD Parser
 * Extracts Schema.org Recipe metadata and falls back to OpenGraph meta tags.
 * Pure TypeScript without external runtime dependencies (works in Deno and Node.js).
 */

export interface ParsedIngredient {
  name: string;
  amount: number | null;
  unit: string;
  category: string;
}

export interface ParsedRecipe {
  partial: boolean;
  title: string;
  description: string | null;
  imageUrl: string | null;
  sourceUrl: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  ingredients: ParsedIngredient[];
  steps: string[];
}

/**
 * Decode common HTML entities.
 */
export function decodeHtmlEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8211;/g, '-')
    .replace(/&#8212;/g, '—')
    .replace(/&#8216;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

/**
 * Parse ISO 8601 duration (e.g., PT15M, PT1H30M, P0Y0M0DT0H45M0S) into minutes.
 */
export function parseIsoDuration(durationStr: any): number {
  if (!durationStr || typeof durationStr !== 'string') return 0;

  // Regex matches ISO 8601 duration: P...T(H)(M)(S) or simple PT1H30M
  const matches = durationStr.match(/P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i);
  if (!matches) {
    // Try simple number fallback (e.g. "30")
    const num = parseInt(durationStr, 10);
    return isNaN(num) ? 0 : num;
  }

  const days = parseInt(matches[1] || '0', 10);
  const hours = parseInt(matches[2] || '0', 10);
  const minutes = parseInt(matches[3] || '0', 10);

  return days * 1440 + hours * 60 + minutes;
}

/**
 * Parse servings count from recipeYield (e.g., "4", "4 servings", ["4-6 portions"]).
 */
export function parseServings(yieldData: any): number {
  if (!yieldData) return 2;

  let text = '';
  if (Array.isArray(yieldData)) {
    text = String(yieldData[0] || '');
  } else {
    text = String(yieldData);
  }

  // Look for first number in the string (e.g., "4 servings" -> 4, "4-6" -> 4)
  const match = text.match(/\d+/);
  if (match) {
    const val = parseInt(match[0], 10);
    if (!isNaN(val) && val > 0 && val <= 100) {
      return val;
    }
  }

  return 2;
}

/**
 * Common unicode fractions map.
 */
const VULGAR_FRACTIONS: Record<string, number> = {
  '½': 0.5,
  '⅓': 0.33,
  '⅔': 0.67,
  '¼': 0.25,
  '¾': 0.75,
  '⅕': 0.2,
  '⅖': 0.4,
  '⅗': 0.6,
  '⅘': 0.8,
  '⅙': 0.17,
  '⅚': 0.83,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

/**
 * Standard unit mappings.
 */
const UNIT_MAP: Record<string, string> = {
  cup: 'cup',
  cups: 'cup',
  c: 'cup',
  'c.': 'cup',
  tbsp: 'tbsp',
  tbsps: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tb: 'tbsp',
  tbs: 'tbsp',
  tsp: 'tsp',
  tsps: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  g: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ml: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  l: 'l',
  liter: 'l',
  liters: 'l',
  litre: 'l',
  litres: 'l',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  pinch: 'pinch',
  pinches: 'pinch',
  clove: 'piece',
  cloves: 'piece',
  slice: 'piece',
  slices: 'piece',
  can: 'piece',
  cans: 'piece',
  piece: 'piece',
  pieces: 'piece',
  stalk: 'piece',
  stalks: 'piece',
};

/**
 * Ingredient category keyword lookups.
 */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  produce: [
    'onion', 'garlic', 'tomato', 'potato', 'carrot', 'lettuce', 'spinach', 'apple',
    'lemon', 'lime', 'basil', 'cilantro', 'parsley', 'pepper', 'bell pepper', 'broccoli',
    'mushroom', 'avocado', 'berry', 'banana', 'ginger', 'scallion', 'shallot', 'zucchini',
    'cucumber', 'celery', 'kale', 'herbs', 'rosemary', 'thyme', 'mint', 'cabbage', 'corn',
    'jalapeno', 'chili', 'orange', 'fruit', 'vegetable', 'greens',
  ],
  dairy: [
    'milk', 'butter', 'cheese', 'cream', 'heavy cream', 'sour cream', 'yogurt', 'egg',
    'eggs', 'parmesan', 'cheddar', 'mozzarella', 'feta', 'ricotta', 'ghee', 'buttermilk',
  ],
  meat: [
    'chicken', 'beef', 'pork', 'turkey', 'bacon', 'sausage', 'steak', 'salmon',
    'shrimp', 'fish', 'tuna', 'ham', 'lamb', 'prosciutto', 'prawns', 'cod', 'meat',
    'ground beef', 'ground turkey', 'pancetta',
  ],
  frozen: [
    'frozen', 'ice cream', 'ice', 'frozen peas', 'frozen corn', 'frozen berries',
  ],
  pantry: [
    'flour', 'sugar', 'salt', 'oil', 'olive oil', 'vegetable oil', 'vinegar', 'pasta',
    'spaghetti', 'fettuccine', 'penne', 'noodles', 'rice', 'soy sauce', 'black pepper',
    'spice', 'paprika', 'cumin', 'oregano', 'baking powder', 'baking soda', 'vanilla',
    'broth', 'stock', 'chicken broth', 'beef broth', 'sauce', 'honey', 'maple syrup',
    'beans', 'chickpeas', 'lentils', 'oats', 'bread', 'breadcrumbs', 'yeast', 'mustard',
    'mayonnaise', 'ketchup', 'nuts', 'almonds', 'walnuts', 'chocolate', 'cocoa',
  ],
};

/**
 * Guess the category of an ingredient based on name keywords.
 */
export function guessCategory(ingredientName: string): string {
  const lower = ingredientName.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      // Word boundary or substring match
      if (lower.includes(kw)) {
        return cat;
      }
    }
  }
  return 'other';
}

/**
 * Parse raw ingredient string into { name, amount, unit, category }.
 * Example: "2 cups all-purpose flour" -> amount: 2, unit: "cup", name: "all-purpose flour", category: "pantry"
 * Example: "1 1/2 tsp kosher salt" -> amount: 1.5, unit: "tsp", name: "kosher salt", category: "pantry"
 */
export function parseIngredient(rawText: string): ParsedIngredient {
  let cleaned = decodeHtmlEntities(rawText).trim();

  // Replace vulgar fractions with numbers or spaces
  for (const [vChar, vVal] of Object.entries(VULGAR_FRACTIONS)) {
    if (cleaned.includes(vChar)) {
      cleaned = cleaned.replace(new RegExp(vChar, 'g'), ` ${vVal} `);
    }
  }

  // Normalize multiple spaces
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  let amount: number | null = null;
  let remaining = cleaned;

  // Pattern 1: Mixed fraction like "1 1/2" or "2 1/4"
  const mixedFractionMatch = remaining.match(/^(\d+)\s+(\d+)\/(\d+)\s*(.*)$/);
  if (mixedFractionMatch) {
    const whole = parseInt(mixedFractionMatch[1], 10);
    const num = parseInt(mixedFractionMatch[2], 10);
    const den = parseInt(mixedFractionMatch[3], 10);
    if (den !== 0) {
      amount = Math.round((whole + num / den) * 100) / 100;
    }
    remaining = mixedFractionMatch[4];
  } else {
    // Pattern 2: Single fraction like "1/2" or "3/4"
    const simpleFractionMatch = remaining.match(/^(\d+)\/(\d+)\s*(.*)$/);
    if (simpleFractionMatch) {
      const num = parseInt(simpleFractionMatch[1], 10);
      const den = parseInt(simpleFractionMatch[2], 10);
      if (den !== 0) {
        amount = Math.round((num / den) * 100) / 100;
      }
      remaining = simpleFractionMatch[3];
    } else {
      // Pattern 3: Decimal or integer like "2", "2.5", "100"
      const numberMatch = remaining.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
      if (numberMatch) {
        amount = parseFloat(numberMatch[1]);
        remaining = numberMatch[2];
      }
    }
  }

  // Extract unit from the start of remaining
  let unit = 'piece';
  const tokens = remaining.trim().split(/\s+/);
  if (tokens.length > 0) {
    const candidateUnit = tokens[0].toLowerCase().replace(/[.,]$/, '');
    if (UNIT_MAP[candidateUnit]) {
      unit = UNIT_MAP[candidateUnit];
      tokens.shift(); // remove unit token
    }
  }

  let name = tokens.join(' ').trim();
  // Strip optional leading "of" (e.g. "2 cups of flour" -> "flour")
  name = name.replace(/^of\s+/i, '').trim();

  // If no name extracted, fallback to cleaned original
  if (!name) {
    name = cleaned;
    amount = null;
    unit = 'piece';
  }

  const category = guessCategory(name);

  return {
    name,
    amount,
    unit,
    category,
  };
}

/**
 * Flatten instructions into a clean string array.
 */
export function extractInstructions(rawInstructions: any): string[] {
  if (!rawInstructions) return [];

  const steps: string[] = [];

  const processItem = (item: any) => {
    if (!item) return;

    if (typeof item === 'string') {
      const decoded = decodeHtmlEntities(item).trim();
      if (decoded) {
        // If string contains multiple newlines or numbered lines (1. ... 2. ...)
        const lines = decoded.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        for (const line of lines) {
          // Remove leading numbers e.g. "1. ", "Step 1: "
          const cleanLine = line.replace(/^(?:step\s*)?\d+[\.:\)]\s*/i, '').trim();
          if (cleanLine.length > 0) {
            steps.push(cleanLine);
          }
        }
      }
      return;
    }

    if (typeof item === 'object') {
      // If it's a HowToSection, drill down into itemListElement
      if (item['@type'] === 'HowToSection' && Array.isArray(item.itemListElement)) {
        for (const subItem of item.itemListElement) {
          processItem(subItem);
        }
        return;
      }

      // If it's a HowToStep
      const text = item.text || item.description || item.name;
      if (text && typeof text === 'string') {
        const decoded = decodeHtmlEntities(text).trim();
        const clean = decoded.replace(/^(?:step\s*)?\d+[\.:\)]\s*/i, '').trim();
        if (clean) steps.push(clean);
      }
    }
  };

  if (Array.isArray(rawInstructions)) {
    for (const item of rawInstructions) {
      processItem(item);
    }
  } else {
    processItem(rawInstructions);
  }

  return steps.filter((s) => s.length > 0);
}

/**
 * Extract image URL from schema image definition.
 */
export function extractImageUrl(rawImage: any): string | null {
  if (!rawImage) return null;

  if (typeof rawImage === 'string') {
    return rawImage.trim();
  }

  if (Array.isArray(rawImage) && rawImage.length > 0) {
    return extractImageUrl(rawImage[0]);
  }

  if (typeof rawImage === 'object') {
    if (typeof rawImage.url === 'string') return rawImage.url.trim();
    if (typeof rawImage.contentUrl === 'string') return rawImage.contentUrl.trim();
  }

  return null;
}

/**
 * Search and find a Recipe object in parsed JSON data.
 */
export function findRecipeObject(data: any): any | null {
  if (!data) return null;

  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findRecipeObject(item);
      if (found) return found;
    }
    return null;
  }

  if (typeof data === 'object') {
    // Check if this object is a Recipe
    const type = data['@type'];
    const isRecipeType =
      (typeof type === 'string' &&
        (type.toLowerCase() === 'recipe' || type.toLowerCase().endsWith(':recipe'))) ||
      (Array.isArray(type) &&
        type.some(
          (t) =>
            typeof t === 'string' &&
            (t.toLowerCase() === 'recipe' || t.toLowerCase().endsWith(':recipe'))
        ));

    if (isRecipeType) {
      return data;
    }

    // Check @graph array
    if (Array.isArray(data['@graph'])) {
      for (const item of data['@graph']) {
        const found = findRecipeObject(item);
        if (found) return found;
      }
    }

    // Check mainEntity
    if (data.mainEntity) {
      const found = findRecipeObject(data.mainEntity);
      if (found) return found;
    }
  }

  return null;
}

/**
 * Parse OpenGraph and HTML meta tags as a fallback.
 */
export function parseOpenGraphFallback(html: string, url: string): ParsedRecipe {
  const getMeta = (prop: string): string | null => {
    // Regex for <meta property="..." content="..."> or <meta content="..." property="...">
    const p1 = new RegExp(
      `<meta[^>]+(?:property|name)=["'](?:og:)?${prop}["'][^>]+content=["']([^"']*)["']`,
      'i'
    );
    const m1 = html.match(p1);
    if (m1 && m1[1]) return decodeHtmlEntities(m1[1].trim());

    const p2 = new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["'](?:og:)?${prop}["']`,
      'i'
    );
    const m2 = html.match(p2);
    if (m2 && m2[1]) return decodeHtmlEntities(m2[1].trim());

    return null;
  };

  // Title fallback
  let title = getMeta('title') || getMeta('twitter:title');
  if (!title) {
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch && titleMatch[1]) {
      title = decodeHtmlEntities(titleMatch[1].trim());
    }
  }
  if (!title) {
    title = 'Imported Recipe';
  }

  // Description fallback
  const description = getMeta('description') || getMeta('twitter:description') || null;

  // Image fallback
  const imageUrl = getMeta('image') || getMeta('image:secure_url') || getMeta('twitter:image') || null;

  return {
    partial: true,
    title,
    description,
    imageUrl,
    sourceUrl: url,
    prepMinutes: 10,
    cookMinutes: 20,
    servings: 2,
    difficulty: 'medium',
    tags: ['Imported'],
    ingredients: [],
    steps: [],
  };
}

/**
 * Main parser entry point.
 */
export function parseRecipeHtml(html: string, sourceUrl: string): ParsedRecipe {
  if (!html || typeof html !== 'string') {
    throw new Error('Empty or invalid HTML response received.');
  }

  // 1. Scan for <script type="application/ld+json"> blocks
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  let recipeJson: any | null = null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const scriptContent = match[1]?.trim();
    if (!scriptContent) continue;

    try {
      const parsed = JSON.parse(scriptContent);
      const found = findRecipeObject(parsed);
      if (found) {
        recipeJson = found;
        break;
      }
    } catch {
      // Some websites include unescaped characters in JSON-LD; try sanitizing newlines
      try {
        const sanitized = scriptContent.replace(/[\n\r\t]/g, ' ');
        const parsed = JSON.parse(sanitized);
        const found = findRecipeObject(parsed);
        if (found) {
          recipeJson = found;
          break;
        }
      } catch {
        // Continue scanning other script tags
      }
    }
  }

  // 2. If no JSON-LD recipe found, fallback to OpenGraph meta tags
  if (!recipeJson) {
    return parseOpenGraphFallback(html, sourceUrl);
  }

  // 3. Extract JSON-LD fields
  const title = decodeHtmlEntities(recipeJson.name || '').trim() || 'Untitled Recipe';
  const description = recipeJson.description
    ? decodeHtmlEntities(recipeJson.description).trim()
    : null;
  const imageUrl = extractImageUrl(recipeJson.image);

  const prepMinutes = parseIsoDuration(recipeJson.prepTime);
  const cookMinutes = parseIsoDuration(recipeJson.cookTime);
  const servings = parseServings(recipeJson.recipeYield);

  // Parse tags / keywords
  const tags: string[] = ['Imported'];
  if (recipeJson.keywords) {
    if (typeof recipeJson.keywords === 'string') {
      const splitKeywords = recipeJson.keywords
        .split(',')
        .map((k: string) => decodeHtmlEntities(k).trim())
        .filter((k: string) => k.length > 0 && k.length < 24);
      tags.push(...splitKeywords.slice(0, 5));
    } else if (Array.isArray(recipeJson.keywords)) {
      const list = recipeJson.keywords
        .map((k: any) => decodeHtmlEntities(String(k)).trim())
        .filter((k: string) => k.length > 0 && k.length < 24);
      tags.push(...list.slice(0, 5));
    }
  }
  if (recipeJson.recipeCategory) {
    const category = typeof recipeJson.recipeCategory === 'string'
      ? recipeJson.recipeCategory
      : Array.isArray(recipeJson.recipeCategory) ? recipeJson.recipeCategory[0] : null;
    if (category && typeof category === 'string') {
      const catClean = decodeHtmlEntities(category).trim();
      if (!tags.includes(catClean)) tags.push(catClean);
    }
  }

  // Parse ingredients
  const rawIngredients: any[] = Array.isArray(recipeJson.recipeIngredient)
    ? recipeJson.recipeIngredient
    : [];
  const ingredients: ParsedIngredient[] = rawIngredients
    .map((raw: any) => parseIngredient(String(raw)))
    .filter((ing) => ing.name.length > 0);

  // Parse steps
  const steps = extractInstructions(recipeJson.recipeInstructions);

  // Determine difficulty heuristic
  let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
  const totalMinutes = prepMinutes + cookMinutes;
  if (totalMinutes > 0 && totalMinutes <= 30 && ingredients.length <= 8) {
    difficulty = 'easy';
  } else if (totalMinutes > 60 || ingredients.length > 14 || steps.length > 8) {
    difficulty = 'hard';
  }

  // If ingredients or steps are missing, mark as partial
  const isPartial = ingredients.length === 0 || steps.length === 0;

  return {
    partial: isPartial,
    title,
    description,
    imageUrl,
    sourceUrl,
    prepMinutes: prepMinutes > 0 ? prepMinutes : 15,
    cookMinutes: cookMinutes > 0 ? cookMinutes : 20,
    servings,
    difficulty,
    tags: Array.from(new Set(tags)).slice(0, 6),
    ingredients,
    steps,
  };
}
