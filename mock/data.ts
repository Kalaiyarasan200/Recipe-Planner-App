import { Recipe, ShoppingItem, DayMealPlan, UserProfile } from '@/types';
import { GLOBAL_70_RECIPES } from './globalRecipes';
import { DESSERTS_AND_JUICES_RECIPES } from './dessertsAndJuices';

export { GLOBAL_70_RECIPES, DESSERTS_AND_JUICES_RECIPES };

const INITIAL_SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'pasta-tuscan-chicken',
    title: 'Creamy Tuscan Garlic Chicken Pasta',
    description: 'Tender pan-seared chicken breast smothered in a velvety sun-dried tomato and spinach cream sauce over penne pasta.',
    imageUrl: 'https://images.unsplash.com/photo-1621996346565-e3d5d62817d2?auto=format&fit=crop&w=1200&q=80',
    prepTime: 15,
    cookTime: 25,
    servings: 4,
    difficulty: 'Medium',
    calories: 580,
    tags: ['Pasta', 'Italian', 'High-Protein', 'Dinner'],
    ingredients: [
      { id: 'ing-1', name: 'Penne Pasta', amount: 350, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-2', name: 'Chicken Breast (sliced)', amount: 450, unit: 'g', category: 'Meat & Seafood' },
      { id: 'ing-3', name: 'Heavy Cream', amount: 200, unit: 'ml', category: 'Dairy & Eggs' },
      { id: 'ing-4', name: 'Sun-Dried Tomatoes', amount: 80, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-5', name: 'Fresh Baby Spinach', amount: 100, unit: 'g', category: 'Produce' },
      { id: 'ing-6', name: 'Garlic (minced)', amount: 4, unit: 'cloves', category: 'Produce' },
      { id: 'ing-7', name: 'Grated Parmesan', amount: 60, unit: 'g', category: 'Dairy & Eggs' },
      { id: 'ing-8', name: 'Olive Oil', amount: 2, unit: 'tbsp', category: 'Pantry & Grains' },
    ],
    instructions: [
      'Boil penne pasta in heavily salted water until al dente (approx. 9-10 mins). Reserve 1/2 cup pasta water, then drain.',
      'Heat 1 tbsp olive oil in a deep skillet over medium-high heat. Season chicken with salt, pepper, and Italian herbs; sear until golden brown on both sides (6-8 mins) and set aside.',
      'In the same skillet, add remaining olive oil and sauté minced garlic and sun-dried tomatoes for 1-2 minutes until fragrant.',
      'Pour in heavy cream and bring to a gentle simmer. Stir in grated parmesan until melted and silky smooth.',
      'Fold in fresh spinach until wilted. Return sliced chicken and penne to the pan, tossing to coat evenly. Add reserved pasta water if needed for consistency.',
      'Garnish with extra parmesan and fresh cracked black pepper before serving hot.',
    ],
  },
  {
    id: 'salad-mediterranean-chickpea',
    title: 'Mediterranean Crisp Chickpea Salad',
    description: 'Refreshing cucumber, ripe cherry tomatoes, Kalamata olives, creamy feta, and seasoned chickpeas with lemon herb vinaigrette.',
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80',
    prepTime: 12,
    cookTime: 0,
    servings: 2,
    difficulty: 'Easy',
    calories: 340,
    tags: ['Salad', 'Vegetarian', 'Quick', 'Healthy', 'Gluten-Free'],
    ingredients: [
      { id: 'ing-9', name: 'Canned Chickpeas (rinsed)', amount: 400, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-10', name: 'English Cucumber (diced)', amount: 1, unit: 'whole', category: 'Produce' },
      { id: 'ing-11', name: 'Cherry Tomatoes (halved)', amount: 200, unit: 'g', category: 'Produce' },
      { id: 'ing-12', name: 'Kalamata Olives (pitted)', amount: 60, unit: 'g', category: 'Produce' },
      { id: 'ing-13', name: 'Feta Cheese (crumbled)', amount: 80, unit: 'g', category: 'Dairy & Eggs' },
      { id: 'ing-14', name: 'Fresh Mint & Parsley', amount: 2, unit: 'tbsp', category: 'Produce' },
      { id: 'ing-15', name: 'Extra Virgin Olive Oil', amount: 3, unit: 'tbsp', category: 'Pantry & Grains' },
      { id: 'ing-16', name: 'Lemon Juice', amount: 2, unit: 'tbsp', category: 'Produce' },
    ],
    instructions: [
      'Rinse and drain chickpeas thoroughly in a colander, then pat dry with a clean paper towel.',
      'Chop cucumber, halve cherry tomatoes, and dice red onion finely.',
      'In a large salad bowl, whisk olive oil, lemon juice, dried oregano, salt, and black pepper to create the dressing.',
      'Add chickpeas, cucumber, cherry tomatoes, kalamata olives, and fresh herbs into the dressing bowl.',
      'Gently toss all ingredients until well combined. Top with crumbled feta cheese right before serving chilled.',
    ],
  },
  {
    id: 'curry-coconut-chickpea',
    title: 'Rich Coconut Chickpea & Sweet Potato Curry',
    description: 'A fragrant golden curry packed with tender sweet potato chunks, chickpeas, and baby spinach simmered in warm coconut milk.',
    imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=1200&q=80',
    prepTime: 15,
    cookTime: 25,
    servings: 4,
    difficulty: 'Easy',
    calories: 460,
    tags: ['Curry', 'Vegetarian', 'Gluten-Free', 'Comfort Food'],
    ingredients: [
      { id: 'ing-17', name: 'Full-Fat Coconut Milk', amount: 400, unit: 'ml', category: 'Pantry & Grains' },
      { id: 'ing-18', name: 'Chickpeas (cooked)', amount: 400, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-19', name: 'Sweet Potato (cubed)', amount: 2, unit: 'medium', category: 'Produce' },
      { id: 'ing-20', name: 'Yellow Curry Powder', amount: 2, unit: 'tbsp', category: 'Spices & Seasonings' },
      { id: 'ing-21', name: 'Fresh Ginger (grated)', amount: 1, unit: 'tbsp', category: 'Produce' },
      { id: 'ing-22', name: 'Garlic Cloves', amount: 3, unit: 'cloves', category: 'Produce' },
      { id: 'ing-23', name: 'Spinach', amount: 120, unit: 'g', category: 'Produce' },
      { id: 'ing-24', name: 'Jasmine Rice (for serving)', amount: 300, unit: 'g', category: 'Pantry & Grains' },
    ],
    instructions: [
      'Heat coconut oil in a Dutch oven or large pan over medium heat. Sauté onion, garlic, and ginger until soft and aromatic.',
      'Stir in yellow curry powder, cumin, and garam masala; toast spices gently for 45 seconds.',
      'Add cubed sweet potato and chickpeas, stirring to coat thoroughly in the spiced oil.',
      'Pour in coconut milk and 1/2 cup vegetable broth. Bring to a boil, then lower heat to a simmer, cover, and cook for 18-20 minutes until potatoes are fork-tender.',
      'Stir in baby spinach until wilted. Season with lime juice and sea salt.',
      'Serve warm over fluffy jasmine rice with fresh cilantro leaves.',
    ],
  },
  {
    id: 'pancakes-golden-buttermilk',
    title: 'Fluffy Golden Buttermilk Pancakes',
    description: 'Extra thick and pillowy buttermilk pancakes stacked high, served with fresh maple syrup and organic berries.',
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=1200&q=80',
    prepTime: 10,
    cookTime: 12,
    servings: 3,
    difficulty: 'Easy',
    calories: 390,
    tags: ['Pancakes', 'Breakfast', 'Comfort Food', 'Vegetarian'],
    ingredients: [
      { id: 'ing-25', name: 'All-Purpose Flour', amount: 250, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-26', name: 'Buttermilk', amount: 300, unit: 'ml', category: 'Dairy & Eggs' },
      { id: 'ing-27', name: 'Eggs', amount: 2, unit: 'large', category: 'Dairy & Eggs' },
      { id: 'ing-28', name: 'Melted Butter', amount: 45, unit: 'g', category: 'Dairy & Eggs' },
      { id: 'ing-29', name: 'Baking Powder', amount: 2, unit: 'tsp', category: 'Pantry & Grains' },
      { id: 'ing-30', name: 'Pure Maple Syrup', amount: 60, unit: 'ml', category: 'Pantry & Grains' },
      { id: 'ing-31', name: 'Fresh Blueberries', amount: 100, unit: 'g', category: 'Produce' },
    ],
    instructions: [
      'In a large mixing bowl, whisk together flour, baking powder, a pinch of baking soda, sugar, and salt.',
      'In a separate jug, whisk buttermilk, eggs, and melted butter.',
      'Pour wet ingredients into dry ingredients and fold gently with a spatula until just combined (small lumps are good for fluffiness!). Rest batter for 5 minutes.',
      'Preheat a non-stick griddle over medium heat and lightly brush with butter.',
      'Pour 1/3 cup of batter per pancake. Cook until bubbles form on the surface and edges look set (about 2-3 mins). Flip and cook 1-2 minutes more until golden brown.',
      'Stack high, top with fresh blueberries, a pat of butter, and generous maple syrup.',
    ],
  },
  {
    id: 'smoothie-berry-spinach',
    title: 'Energizing Berry Spinach Superfood Smoothie',
    description: 'Vibrant antioxidant-rich blend of wild blueberries, baby spinach, Greek yogurt, chia seeds, and almond milk.',
    imageUrl: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=1200&q=80',
    prepTime: 5,
    cookTime: 0,
    servings: 1,
    difficulty: 'Easy',
    calories: 260,
    tags: ['Smoothie', 'Breakfast', 'Healthy', 'Quick', 'Gluten-Free'],
    ingredients: [
      { id: 'ing-32', name: 'Frozen Wild Blueberries', amount: 150, unit: 'g', category: 'Produce' },
      { id: 'ing-33', name: 'Organic Baby Spinach', amount: 50, unit: 'g', category: 'Produce' },
      { id: 'ing-34', name: 'Greek Yogurt (plain)', amount: 120, unit: 'g', category: 'Dairy & Eggs' },
      { id: 'ing-35', name: 'Unsweetened Almond Milk', amount: 240, unit: 'ml', category: 'Dairy & Eggs' },
      { id: 'ing-36', name: 'Chia Seeds', amount: 1, unit: 'tbsp', category: 'Pantry & Grains' },
      { id: 'ing-37', name: 'Honey or Maple Syrup', amount: 1, unit: 'tsp', category: 'Pantry & Grains' },
    ],
    instructions: [
      'Place almond milk and Greek yogurt at the bottom of a high-speed blender container.',
      'Add baby spinach, frozen blueberries, and chia seeds.',
      'Blend on high for 60-90 seconds until completely smooth and velvety.',
      'Pour into a tall glass and top with a sprinkle of chia seeds. Enjoy immediately!',
    ],
  },
  {
    id: 'avocado-toast-poached-egg',
    title: 'Artisan Sourdough Avocado Toast',
    description: 'Toasted rustic sourdough topped with creamy smashed avocado, chili flakes, microgreens, and a silky soft-poached egg.',
    imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80',
    prepTime: 8,
    cookTime: 6,
    servings: 2,
    difficulty: 'Easy',
    calories: 320,
    tags: ['Breakfast', 'Quick', 'Healthy', 'Vegetarian'],
    ingredients: [
      { id: 'ing-38', name: 'Sourdough Bread Slices', amount: 2, unit: 'slices', category: 'Bakery' },
      { id: 'ing-39', name: 'Ripe Avocados', amount: 2, unit: 'whole', category: 'Produce' },
      { id: 'ing-40', name: 'Free-Range Eggs', amount: 2, unit: 'large', category: 'Dairy & Eggs' },
      { id: 'ing-41', name: 'Red Chili Flakes', amount: 0.5, unit: 'tsp', category: 'Spices & Seasonings' },
      { id: 'ing-42', name: 'Lemon Juice', amount: 1, unit: 'tsp', category: 'Produce' },
      { id: 'ing-43', name: 'Microgreens', amount: 20, unit: 'g', category: 'Produce' },
    ],
    instructions: [
      'Toast sourdough bread slices until golden brown and sturdy.',
      'Cut avocados in half, remove pit, and scoop into a bowl. Mash with fork along with lemon juice, sea salt, and black pepper.',
      'Bring a small pot of water to a gentle simmer with 1 tsp white vinegar. Swirl to create a whirlpool and drop in egg; poach for 3 minutes for a runny yolk.',
      'Spread generous mashed avocado evenly onto warm sourdough toasts.',
      'Carefully place poached egg on top, sprinkle with red chili flakes, flaky salt, and fresh microgreens.',
    ],
  },
  {
    id: 'ramen-japanese-miso',
    title: 'Savory Japanese Miso Ramen with Ajitsuke Egg',
    description: 'Rich umami-packed miso broth over bouncy ramen noodles, topped with tender chashu, sweet corn, nori, and marinated egg.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
    prepTime: 20,
    cookTime: 20,
    servings: 2,
    difficulty: 'Medium',
    calories: 610,
    tags: ['Dinner', 'Comfort Food', 'High-Protein', 'Soup'],
    ingredients: [
      { id: 'ing-44', name: 'Fresh Ramen Noodles', amount: 240, unit: 'g', category: 'Pantry & Grains' },
      { id: 'ing-45', name: 'Red or White Miso Paste', amount: 3, unit: 'tbsp', category: 'Pantry & Grains' },
      { id: 'ing-46', name: 'Chicken or Dashi Stock', amount: 750, unit: 'ml', category: 'Pantry & Grains' },
      { id: 'ing-47', name: 'Sesame Oil', amount: 1, unit: 'tbsp', category: 'Pantry & Grains' },
      { id: 'ing-48', name: 'Soft-Boiled Eggs (halved)', amount: 2, unit: 'whole', category: 'Dairy & Eggs' },
      { id: 'ing-49', name: 'Sweet Corn Kernels', amount: 60, unit: 'g', category: 'Produce' },
      { id: 'ing-50', name: 'Green Onions (sliced)', amount: 2, unit: 'stalks', category: 'Produce' },
      { id: 'ing-51', name: 'Nori Seaweed Sheets', amount: 2, unit: 'sheets', category: 'Pantry & Grains' },
    ],
    instructions: [
      'In a soup pot, heat sesame oil over medium heat. Sauté minced garlic and ginger for 1 minute.',
      'Whisk in miso paste and soy sauce, then gradually pour in warm stock while whisking to dissolve miso smoothly.',
      'Simmer broth gently on low heat for 10-12 minutes to develop deep umami flavors.',
      'In a separate pot of boiling water, cook ramen noodles according to package instructions (about 2 mins). Drain well.',
      'Divide hot noodles between two deep bowls. Ladle piping hot miso broth over noodles.',
      'Arrange soft-boiled egg halves, sweet corn, sliced green onions, and sheets of nori on top. Drizzle with chili oil if desired.',
    ],
  },
  {
    id: 'salmon-herb-crusted-baked',
    title: 'Herb-Crusted Baked Lemon Butter Salmon',
    description: 'Wild Alaskan salmon fillets baked with fresh dill, parsley, crispy garlic panko crumbs, and zesty lemon butter.',
    imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&q=80',
    prepTime: 10,
    cookTime: 16,
    servings: 2,
    difficulty: 'Easy',
    calories: 490,
    tags: ['Dinner', 'High-Protein', 'Healthy', 'Gluten-Free'],
    ingredients: [
      { id: 'ing-52', name: 'Salmon Fillets', amount: 350, unit: 'g', category: 'Meat & Seafood' },
      { id: 'ing-53', name: 'Unsalted Butter (melted)', amount: 30, unit: 'g', category: 'Dairy & Eggs' },
      { id: 'ing-54', name: 'Fresh Dill & Parsley (chopped)', amount: 2, unit: 'tbsp', category: 'Produce' },
      { id: 'ing-55', name: 'Lemon (sliced & juiced)', amount: 1, unit: 'whole', category: 'Produce' },
      { id: 'ing-56', name: 'Garlic (minced)', amount: 2, unit: 'cloves', category: 'Produce' },
      { id: 'ing-57', name: 'Asparagus Spears', amount: 200, unit: 'g', category: 'Produce' },
    ],
    instructions: [
      'Preheat oven to 200°C (400°F). Line a baking sheet with parchment paper.',
      'Arrange asparagus spears and salmon fillets on the baking sheet. Pat salmon dry with a paper towel.',
      'In a small bowl, combine melted butter, minced garlic, lemon juice, chopped dill, and parsley.',
      'Brush herb butter liberally over salmon fillets and drizzle remaining butter over asparagus. Season with salt and pepper.',
      'Top each fillet with thin lemon slices.',
      'Bake for 14-16 minutes until salmon is tender, flaky, and just opaque in the center. Serve warm.',
    ],
  },
];

export const SAMPLE_RECIPES: Recipe[] = [
  ...INITIAL_SAMPLE_RECIPES,
  ...GLOBAL_70_RECIPES,
  ...DESSERTS_AND_JUICES_RECIPES,
];

export const INITIAL_SHOPPING_ITEMS: ShoppingItem[] = [
  // Produce
  { id: 'shop-1', name: 'Baby Spinach', amount: 150, unit: 'g', category: 'Produce', checked: false, recipeTitle: 'Creamy Tuscan Garlic Chicken Pasta' },
  { id: 'shop-2', name: 'Cherry Tomatoes', amount: 250, unit: 'g', category: 'Produce', checked: false, recipeTitle: 'Mediterranean Crisp Chickpea Salad' },
  { id: 'shop-3', name: 'Avocados', amount: 3, unit: 'whole', category: 'Produce', checked: true, recipeTitle: 'Artisan Sourdough Avocado Toast' },
  { id: 'shop-4', name: 'Fresh Lemons', amount: 4, unit: 'whole', category: 'Produce', checked: false, recipeTitle: 'Herb-Crusted Salmon' },
  { id: 'shop-5', name: 'Garlic Bulbs', amount: 2, unit: 'heads', category: 'Produce', checked: true, recipeTitle: 'Pantry' },

  // Dairy & Eggs
  { id: 'shop-6', name: 'Parmesan Wedge', amount: 100, unit: 'g', category: 'Dairy & Eggs', checked: false, recipeTitle: 'Tuscan Chicken Pasta' },
  { id: 'shop-7', name: 'Feta Cheese Block', amount: 150, unit: 'g', category: 'Dairy & Eggs', checked: false, recipeTitle: 'Mediterranean Salad' },
  { id: 'shop-8', name: 'Greek Yogurt', amount: 500, unit: 'g', category: 'Dairy & Eggs', checked: true, recipeTitle: 'Berry Smoothie' },
  { id: 'shop-9', name: 'Pasture-Raised Eggs', amount: 1, unit: 'dozen', category: 'Dairy & Eggs', checked: false, recipeTitle: 'Breakfasts' },

  // Meat & Seafood
  { id: 'shop-10', name: 'Chicken Breasts', amount: 500, unit: 'g', category: 'Meat & Seafood', checked: false, recipeTitle: 'Tuscan Chicken Pasta' },
  { id: 'shop-11', name: 'Fresh Salmon Fillets', amount: 350, unit: 'g', category: 'Meat & Seafood', checked: false, recipeTitle: 'Herb-Crusted Salmon' },

  // Pantry & Grains
  { id: 'shop-12', name: 'Penne Rigate Pasta', amount: 500, unit: 'g', category: 'Pantry & Grains', checked: true, recipeTitle: 'Tuscan Chicken Pasta' },
  { id: 'shop-13', name: 'Organic Chickpeas (canned)', amount: 2, unit: 'cans', category: 'Pantry & Grains', checked: false, recipeTitle: 'Coconut Curry' },
  { id: 'shop-14', name: 'Full-Fat Coconut Milk', amount: 2, unit: 'cans', category: 'Pantry & Grains', checked: false, recipeTitle: 'Coconut Curry' },

  // Bakery
  { id: 'shop-15', name: 'Artisan Sourdough Loaf', amount: 1, unit: 'loaf', category: 'Bakery', checked: false, recipeTitle: 'Avocado Toast' },
];

export const MOCK_USER: UserProfile = {
  id: 'user-alex-1',
  email: 'alex.rivera@example.com',
  displayName: 'Chef Alex Rivera',
  avatarUrl: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80', // Male Chef portrait
  gender: 'male',
  country: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
  },
  healthFocus: 'Healthy & Clean',
  sugarPreference: 'Low-Sugar',
  healthPreferences: ['Healthy & Clean', 'Low-Sugar', 'High-Protein', 'Balanced Lifestyle'],
  dietaryPreferences: ['Mediterranean', 'High-Protein', 'Low-Sugar'],
  allergies: ['Peanuts', 'Shellfish'],
  foodLevel: {
    spiceLevel: 'Medium (Warm)',
    ingredientsToConsume: [
      'Leafy Greens & Broccoli',
      'Lean Chicken & Fish',
      'Whole Grains & Oats',
      'Avocados & Olive Oil',
    ],
    ingredientsToAvoid: ['Refined Sugar', 'Deep Fried Foods', 'Excess Sodium'],
  },
  bodyCondition: {
    status: 'Fit & Active',
    activityLevel: 'Moderate',
    calorieTarget: 2200,
    waterTargetMl: 2500,
    macros: {
      proteinG: 140,
      carbsG: 220,
      fatG: 65,
    },
  },
  calorieTarget: 2200,
  stats: {
    recipesSaved: 28,
    daysPlanned: 7,
    mealsCooked: 42,
  },
};

export function generateInitialWeekPlan(): DayMealPlan[] {
  const days = [
    { label: 'Monday', short: 'Mon' },
    { label: 'Tuesday', short: 'Tue' },
    { label: 'Wednesday', short: 'Wed' },
    { label: 'Thursday', short: 'Thu' },
    { label: 'Friday', short: 'Fri' },
    { label: 'Saturday', short: 'Sat' },
    { label: 'Sunday', short: 'Sun' },
  ];

  const today = new Date();
  // Find current Monday
  const currentDayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday...
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
  const mondayDate = new Date(today);
  mondayDate.setDate(today.getDate() + diffToMonday);

  return days.map((day, idx) => {
    const dateObj = new Date(mondayDate);
    dateObj.setDate(mondayDate.getDate() + idx);
    const dateStr = dateObj.toISOString().split('T')[0];

    // Seed realistic meals across the week
    let breakfast: Recipe | null = null;
    let lunch: Recipe | null = null;
    let dinner: Recipe | null = null;

    if (idx === 0) {
      // Monday
      breakfast = SAMPLE_RECIPES[3]; // Pancakes
      lunch = SAMPLE_RECIPES[1]; // Mediterranean Salad
      dinner = SAMPLE_RECIPES[0]; // Tuscan Chicken
    } else if (idx === 1) {
      // Tuesday
      breakfast = SAMPLE_RECIPES[5]; // Avocado Toast
      lunch = SAMPLE_RECIPES[4]; // Smoothie
      dinner = SAMPLE_RECIPES[2]; // Coconut Curry
    } else if (idx === 2) {
      // Wednesday
      breakfast = SAMPLE_RECIPES[4]; // Smoothie
      lunch = SAMPLE_RECIPES[1]; // Salad
      dinner = SAMPLE_RECIPES[6]; // Ramen
    } else if (idx === 3) {
      // Thursday
      breakfast = SAMPLE_RECIPES[5]; // Avocado Toast
      lunch = null;
      dinner = SAMPLE_RECIPES[7]; // Salmon
    } else if (idx === 4) {
      // Friday
      breakfast = null;
      lunch = SAMPLE_RECIPES[1]; // Salad
      dinner = SAMPLE_RECIPES[0]; // Tuscan Chicken
    } else if (idx === 5) {
      // Saturday
      breakfast = SAMPLE_RECIPES[3]; // Pancakes
      lunch = SAMPLE_RECIPES[5]; // Avocado toast
      dinner = SAMPLE_RECIPES[6]; // Ramen
    } else {
      // Sunday
      breakfast = SAMPLE_RECIPES[3]; // Pancakes
      lunch = null;
      dinner = SAMPLE_RECIPES[2]; // Coconut Curry
    }

    return {
      date: dateStr,
      dayLabel: day.label,
      dayShort: day.short,
      dateNumber: dateObj.getDate(),
      meals: {
        breakfast,
        lunch,
        dinner,
        snack: null,
      },
    };
  });
}
