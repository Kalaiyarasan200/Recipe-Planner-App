/**
 * Offline Recipe Parser Test Runner
 * Run using: node supabase/functions/import-recipe/test-parser.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Convert ESM URL to dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read parser.ts source and evaluate or import
// Since Node 22 supports strip-types, we can import parser.ts directly!
let parseRecipeHtml, parseIngredient, parseIsoDuration, parseServings;

try {
  const parserModule = await import('./parser.ts');
  parseRecipeHtml = parserModule.parseRecipeHtml;
  parseIngredient = parserModule.parseIngredient;
  parseIsoDuration = parserModule.parseIsoDuration;
  parseServings = parserModule.parseServings;
} catch {
  console.log('Direct TS import not enabled, loading transpiled/JS equivalent...');
}

console.log('======================================================');
console.log('🧪 Starting Recipe Parser Offline Verification Suite');
console.log('======================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
  }
}

// ---------------------------------------------------------------------------
// Test 1: Full Schema.org JSON-LD Recipe Parsing (structured.html)
// ---------------------------------------------------------------------------
console.log('--- Test 1: Full Schema.org Recipe (structured.html) ---');
const structuredHtml = fs.readFileSync(
  path.join(__dirname, 'samples', 'structured.html'),
  'utf-8'
);
const structuredResult = parseRecipeHtml(
  structuredHtml,
  'https://example.com/pancakes'
);

assert(structuredResult.partial === false, 'Recipe is fully parsed (partial === false)');
assert(
  structuredResult.title === 'Fluffy Blueberry Buttermilk Pancakes',
  `Title matches: "${structuredResult.title}"`
);
assert(structuredResult.prepMinutes === 10, `Prep time parsed correctly: ${structuredResult.prepMinutes}m`);
assert(structuredResult.cookMinutes === 15, `Cook time parsed correctly: ${structuredResult.cookMinutes}m`);
assert(structuredResult.servings === 4, `Servings count parsed correctly: ${structuredResult.servings}`);
assert(structuredResult.ingredients.length === 8, `Extracted 8 ingredients (got ${structuredResult.ingredients.length})`);
assert(structuredResult.steps.length === 4, `Extracted 4 cooking steps (got ${structuredResult.steps.length})`);

// Ingredient parsing detail check
const flour = structuredResult.ingredients[0];
assert(flour.amount === 2 && flour.unit === 'cup' && flour.category === 'pantry', `Parsed flour: 2 cup (pantry)`);

const buttermilk = structuredResult.ingredients[4];
assert(buttermilk.amount === 1.5 && buttermilk.unit === 'cup' && buttermilk.category === 'dairy', `Parsed fraction: 1.5 cup buttermilk (dairy)`);

assert(
  structuredResult.imageUrl && structuredResult.imageUrl.includes('unsplash'),
  `Extracted valid image URL: ${structuredResult.imageUrl}`
);
console.log('');

// ---------------------------------------------------------------------------
// Test 2: Open Graph Fallback (partial.html)
// ---------------------------------------------------------------------------
console.log('--- Test 2: Open Graph Meta Tag Fallback (partial.html) ---');
const partialHtml = fs.readFileSync(
  path.join(__dirname, 'samples', 'partial.html'),
  'utf-8'
);
const partialResult = parseRecipeHtml(
  partialHtml,
  'https://example.com/beef-stew'
);

assert(partialResult.partial === true, 'Correctly identified as partial recipe (partial === true)');
assert(
  partialResult.title === 'Classic Hearty Beef Stew',
  `Extracted title from og:title: "${partialResult.title}"`
);
assert(
  partialResult.description && partialResult.description.includes('Tender chunks of beef'),
  'Extracted description from og:description'
);
assert(
  partialResult.imageUrl && partialResult.imageUrl.includes('unsplash'),
  `Extracted image URL from og:image: ${partialResult.imageUrl}`
);
assert(partialResult.ingredients.length === 0, 'No false ingredients hallucinated');
assert(partialResult.steps.length === 0, 'No false steps hallucinated');
console.log('');

// ---------------------------------------------------------------------------
// Test 3: Invalid HTML Page (invalid.html)
// ---------------------------------------------------------------------------
console.log('--- Test 3: Invalid Page Without Metadata (invalid.html) ---');
const invalidHtml = fs.readFileSync(
  path.join(__dirname, 'samples', 'invalid.html'),
  'utf-8'
);
const invalidResult = parseRecipeHtml(
  invalidHtml,
  'https://example.com/404'
);

assert(invalidResult.partial === true, 'Returns partial: true for missing recipe data');
assert(
  invalidResult.title.includes('404 Not Found'),
  `Fell back to HTML title tag: "${invalidResult.title}"`
);
assert(invalidResult.ingredients.length === 0, 'Ingredients list is empty');
assert(invalidResult.steps.length === 0, 'Steps list is empty');
console.log('');

// ---------------------------------------------------------------------------
// Test 4: Duration & Fraction Parsing Edge Cases
// ---------------------------------------------------------------------------
console.log('--- Test 4: Duration & Fraction Edge Cases ---');
assert(parseIsoDuration('PT1H45M') === 105, 'PT1H45M -> 105 minutes');
assert(parseIsoDuration('PT30M') === 30, 'PT30M -> 30 minutes');
assert(parseIsoDuration('PT2H') === 120, 'PT2H -> 120 minutes');
assert(parseIsoDuration('P0DT0H25M') === 25, 'P0DT0H25M -> 25 minutes');

const parsedMixed = parseIngredient('2 1/4 cups granulated sugar');
assert(parsedMixed.amount === 2.25 && parsedMixed.unit === 'cup', '2 1/4 cups -> amount: 2.25, unit: cup');

const parsedVulgar = parseIngredient('½ tsp ground cinnamon');
assert(parsedVulgar.amount === 0.5 && parsedVulgar.unit === 'tsp', '½ tsp -> amount: 0.5, unit: tsp');

console.log('');

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log('======================================================');
console.log(`📊 Test Summary: ${passedTests}/${totalTests} tests passed`);
console.log('======================================================\n');

if (passedTests === totalTests) {
  console.log('🎉 ALL TESTS PASSED! Recipe parser is robust and ready.');
  process.exit(0);
} else {
  console.error('💥 SOME TESTS FAILED.');
  process.exit(1);
}
