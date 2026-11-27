export type RecipeDifficulty = 'easy' | 'medium' | 'hard';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface ProfileRow {
  id: string;
  full_name: string | null;
  created_at: string;
}

export interface RecipeRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  source_url: string | null;
  prep_minutes: number;
  cook_minutes: number;
  servings: number;
  difficulty: RecipeDifficulty | null;
  tags: string[];
  steps: string[];
  created_at: string;
  updated_at: string;
}

export interface RecipeIngredientRow {
  id: string;
  recipe_id: string;
  name: string;
  amount: number | null;
  unit: string | null;
  category: string | null;
  position: number;
}

export interface MealPlanRow {
  id: string;
  user_id: string;
  planned_date: string;
  meal_type: MealType;
  recipe_id: string | null;
  servings: number;
}

export interface MealPlanWithRecipe extends MealPlanRow {
  recipes: RecipeRow | null;
}

export interface UpsertMealInput {
  planned_date: string; // YYYY-MM-DD
  meal_type: MealType;
  recipe_id: string;
  servings?: number;
}

export interface ShoppingItemRow {
  id: string;
  user_id: string;
  name: string;
  amount: number | null;
  unit: string | null;
  category: string | null;
  checked: boolean;
  created_at: string;
}

// Composite type for a recipe loaded with its ingredient rows
export interface RecipeWithIngredients extends RecipeRow {
  recipe_ingredients: RecipeIngredientRow[];
}

// Creation and mutation inputs
export interface CreateRecipeIngredientInput {
  name: string;
  amount?: number | null;
  unit?: string | null;
  category?: string | null;
  position?: number;
}

export interface CreateRecipeInput {
  title: string;
  description?: string | null;
  image_url?: string | null;
  source_url?: string | null;
  prep_minutes?: number;
  cook_minutes?: number;
  servings?: number;
  difficulty?: RecipeDifficulty | null;
  tags?: string[];
  steps?: string[];
  ingredients?: CreateRecipeIngredientInput[];
}

export interface UpdateRecipeInput {
  title?: string;
  description?: string | null;
  image_url?: string | null;
  source_url?: string | null;
  prep_minutes?: number;
  cook_minutes?: number;
  servings?: number;
  difficulty?: RecipeDifficulty | null;
  tags?: string[];
  steps?: string[];
  ingredients?: CreateRecipeIngredientInput[];
}

// Supabase Database generic schema mapping for type safety
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          created_at?: string;
        };
      };
      recipes: {
        Row: RecipeRow;
        Insert: Omit<RecipeRow, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<RecipeRow, 'id' | 'created_at' | 'updated_at'>>;
      };
      recipe_ingredients: {
        Row: RecipeIngredientRow;
        Insert: Omit<RecipeIngredientRow, 'id'> & {
          id?: string;
        };
        Update: Partial<Omit<RecipeIngredientRow, 'id'>>;
      };
      meal_plans: {
        Row: MealPlanRow;
        Insert: Omit<MealPlanRow, 'id'> & {
          id?: string;
        };
        Update: Partial<Omit<MealPlanRow, 'id'>>;
      };
      shopping_items: {
        Row: ShoppingItemRow;
        Insert: Omit<ShoppingItemRow, 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<ShoppingItemRow, 'id' | 'created_at'>>;
      };
    };
  };
}
