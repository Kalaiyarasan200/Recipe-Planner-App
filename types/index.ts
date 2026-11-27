export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface RecipeIngredient {
  id: string;
  name: string;
  amount: number | string;
  unit: string;
  category?: 'Produce' | 'Dairy & Eggs' | 'Meat & Seafood' | 'Pantry & Grains' | 'Spices & Seasonings' | 'Bakery' | 'Other';
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  prepTime: number; // in minutes
  cookTime: number; // in minutes
  servings: number;
  difficulty: DifficultyLevel;
  tags: string[];
  ingredients: RecipeIngredient[];
  instructions: string[];
  calories?: number;
  prepTimeMinutes?: number; // alias
  cookTimeMinutes?: number; // alias
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealSlot {
  id: string;
  mealType: MealType;
  recipe?: Recipe;
  customNotes?: string;
}

export interface DayMealPlan {
  date: string; // ISO date string: YYYY-MM-DD
  dayLabel: string; // e.g. 'Monday', 'Tuesday'
  dayShort: string; // e.g. 'Mon', 'Tue'
  dateNumber: number; // e.g. 26
  meals: Record<MealType, Recipe | null>;
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount: number | string;
  unit: string;
  category: 'Produce' | 'Dairy & Eggs' | 'Meat & Seafood' | 'Pantry & Grains' | 'Spices & Seasonings' | 'Bakery' | 'Other';
  checked: boolean;
  recipeTitle?: string;
}

export interface UserCountry {
  code: string;
  name: string;
  flag: string;
}

export type HealthFocus = 'Healthy & Clean' | 'Balanced' | 'Comfort & Indulgent';
export type SugarPreference = 'Low-Sugar' | 'Balanced' | 'High-Sugar / Sweet Tooth';
export type SpiceLevel = 'Mild (No Heat)' | 'Medium (Warm)' | 'Spicy (Hot)' | 'Extra Hot (Fiery)';

export interface BodyConditionMetrics {
  status: 'Athletic & Lean' | 'Fit & Active' | 'Balanced Lifestyle' | 'Nutrition Recovery' | 'Strength & Bulking';
  activityLevel: 'Sedentary' | 'Moderate' | 'Active' | 'Very Active';
  calorieTarget: number;
  waterTargetMl: number;
  macros: {
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export interface FoodLevelPreferences {
  spiceLevel: SpiceLevel;
  ingredientsToConsume: string[];
  ingredientsToAvoid: string[];
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  gender?: 'male' | 'female' | 'other';
  country?: UserCountry;
  healthFocus?: HealthFocus;
  sugarPreference?: SugarPreference;
  healthPreferences?: string[];
  dietaryPreferences: string[];
  allergies: string[];
  foodLevel?: FoodLevelPreferences;
  bodyCondition?: BodyConditionMetrics;
  calorieTarget?: number;
  notificationSounds?: {
    dailyMealPrep?: 'kitchen-bell' | 'dinner-chime' | 'gentle-harp' | 'timer-ping';
    weeklyMealPlan?: 'kitchen-bell' | 'dinner-chime' | 'gentle-harp' | 'timer-ping';
  };
  stats: {
    recipesSaved: number;
    daysPlanned: number;
    mealsCooked: number;
  };
}
