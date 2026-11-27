import assert from 'node:assert';
import {
  combineIngredients,
  detectUnit,
  formatDisplayAmount,
  normalizeIngredientName,
  groupShoppingLinesByCategory,
  mergeWithCustomItems,
  normalizeCategory,
} from '../lib/shoppingAlgo.ts';

console.log('🧪 Starting Shopping List Unit Tests...\n');

let passedTests = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✅ PASS: ${description}`);
    passedTests++;
  } catch (error) {
    console.error(`  ❌ FAIL: ${description}`);
    console.error(error);
    process.exitCode = 1;
  }
}

// =========================================================================
// TEST CASE 1: SCALING
// =========================================================================
test('Case 1: Ingredient Scaling according to planned servings', () => {
  const inputs = [
    {
      name: 'Chicken Breast',
      amount: 200,
      unit: 'g',
      category: 'Meat & Seafood',
      recipeTitle: 'Tuscan Chicken',
      recipeServings: 2,
      plannedServings: 4, // 2x multiplier
    },
  ];

  const result = combineIngredients(inputs);
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].name, 'Chicken Breast');
  assert.strictEqual(result[0].amount, 400); // 200 * (4 / 2) = 400g
  assert.strictEqual(result[0].unit, 'g');
  assert.strictEqual(result[0].displayAmount, '400 g');
});

// =========================================================================
// TEST CASE 2: UNIT CONVERSION (Mass & Volume)
// =========================================================================
test('Case 2: Unit conversion (500g + 1kg -> 1.5kg, and 250ml + 1 cup -> 490ml)', () => {
  // Mass conversion
  const massInputs = [
    { name: 'Flour', amount: 500, unit: 'g', category: 'Pantry & Grains' },
    { name: 'Flour', amount: 1, unit: 'kg', category: 'Pantry & Grains' }, // 1000g
  ];

  const massResult = combineIngredients(massInputs);
  assert.strictEqual(massResult.length, 1);
  assert.strictEqual(massResult[0].name, 'Flour');
  assert.strictEqual(massResult[0].unit, 'kg');
  assert.strictEqual(massResult[0].displayAmount, '1.5 kg');
  assert.strictEqual(massResult[0].amount, 1.5);

  // Volume conversion
  const volumeInputs = [
    { name: 'Milk', amount: 250, unit: 'ml', category: 'Dairy & Eggs' },
    { name: 'Milk', amount: 1, unit: 'cup', category: 'Dairy & Eggs' }, // 240ml
  ];

  const volResult = combineIngredients(volumeInputs);
  assert.strictEqual(volResult.length, 1);
  assert.strictEqual(volResult[0].name, 'Milk');
  assert.strictEqual(volResult[0].unit, 'ml');
  assert.strictEqual(volResult[0].displayAmount, '490 ml');
  assert.strictEqual(volResult[0].amount, 490);
});

// =========================================================================
// TEST CASE 3: MERGING ONIONS (Plural and prep descriptor deduplication)
// =========================================================================
test('Case 3: Merging "Yellow Onion (diced)" and "Yellow Onions" into one entry', () => {
  const inputs = [
    {
      name: 'Yellow Onion (finely diced)',
      amount: 1,
      unit: 'piece',
      category: 'Produce',
      recipeTitle: 'Tomato Soup',
      recipeServings: 2,
      plannedServings: 2,
    },
    {
      name: 'Yellow Onions',
      amount: 2,
      unit: 'piece',
      category: 'Produce',
      recipeTitle: 'Veggie Stew',
      recipeServings: 2,
      plannedServings: 2,
    },
  ];

  const result = combineIngredients(inputs);
  assert.strictEqual(result.length, 1, 'Should combine into exactly 1 line item');
  assert.strictEqual(result[0].name, 'Yellow Onion');
  assert.strictEqual(result[0].amount, 3);
  assert.strictEqual(result[0].displayAmount, '3 piece');
  assert.strictEqual(result[0].recipeNames?.length, 2);
});

// =========================================================================
// TEST CASE 4: KEEPING CUSTOM ITEMS
// =========================================================================
test('Case 4: Keeping user custom items when merging generated plan list', () => {
  const generatedLines = [
    {
      name: 'Penne Pasta',
      amount: 500,
      unit: 'g',
      category: 'Pantry & Grains',
      displayAmount: '500 g',
      unitGroup: 'mass',
      isCustom: false,
    },
  ];

  const existingItems = [
    {
      id: 'custom-1',
      name: 'Sparkling Mineral Water',
      amount: 2,
      unit: 'bottles',
      category: 'Pantry & Grains',
      displayAmount: '2 bottles',
      unitGroup: 'count',
      isCustom: true, // Manual user item
    },
    {
      id: 'old-gen-1',
      name: 'Old Chicken',
      amount: 300,
      unit: 'g',
      category: 'Meat & Seafood',
      displayAmount: '300 g',
      unitGroup: 'mass',
      isCustom: false, // Old generated item from previous week
    },
  ];

  const merged = mergeWithCustomItems(generatedLines, existingItems);
  assert.strictEqual(merged.length, 2);
  assert.ok(merged.some((i) => i.name === 'Penne Pasta' && !i.isCustom));
  assert.ok(merged.some((i) => i.name === 'Sparkling Mineral Water' && i.isCustom));
  assert.ok(!merged.some((i) => i.name === 'Old Chicken'), 'Old generated item must be excluded');
});

// =========================================================================
// TEST CASE 5: CATEGORY GROUPING
// =========================================================================
test('Case 5: Grouping ingredients into collapsible category sections', () => {
  const items = [
    { name: 'Apples', amount: 4, unit: 'piece', category: 'Produce', displayAmount: '4 piece', unitGroup: 'count' },
    { name: 'Heavy Cream', amount: 200, unit: 'ml', category: 'Dairy & Eggs', displayAmount: '200 ml', unitGroup: 'volume' },
    { name: 'Ground Beef', amount: 500, unit: 'g', category: 'Meat & Seafood', displayAmount: '500 g', unitGroup: 'mass' },
    { name: 'Olive Oil', amount: 50, unit: 'ml', category: 'Pantry & Grains', displayAmount: '50 ml', unitGroup: 'volume' },
  ];

  const grouped = groupShoppingLinesByCategory(items);
  const categories = Object.keys(grouped);

  assert.ok(categories.includes('Produce'));
  assert.ok(categories.includes('Dairy & Eggs'));
  assert.ok(categories.includes('Meat & Seafood'));
  assert.ok(categories.includes('Pantry & Grains'));

  assert.strictEqual(grouped['Produce'].length, 1);
  assert.strictEqual(grouped['Produce'][0].name, 'Apples');
  assert.strictEqual(grouped['Dairy & Eggs'][0].name, 'Heavy Cream');
});

// =========================================================================
// TEST CASE 6: IRREGULAR PLURALS & NAME NORMALIZATION
// =========================================================================
test('Case 6: Irregular plurals and category cleanup (potatoes, berries, tomatoes)', () => {
  assert.strictEqual(normalizeIngredientName('Sweet Potatoes'), 'Sweet Potato');
  assert.strictEqual(normalizeIngredientName('Fresh Strawberries'), 'Strawberry');
  assert.strictEqual(normalizeIngredientName('Roma Tomatoes (sliced)'), 'Roma Tomato');
  assert.strictEqual(normalizeCategory('fresh vegetables'), 'Produce');
  assert.strictEqual(normalizeCategory('whole milk'), 'Dairy & Eggs');
  assert.strictEqual(normalizeCategory('canned goods'), 'Pantry & Grains');
});

console.log(`\n🎉 Test Suite Completed: ${passedTests} of 6 tests passed successfully!\n`);
