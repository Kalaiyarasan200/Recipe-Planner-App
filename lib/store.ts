import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Recipe, ShoppingItem, DayMealPlan, MealType, UserProfile } from '@/types';
import { SAMPLE_RECIPES, INITIAL_SHOPPING_ITEMS, generateInitialWeekPlan, MOCK_USER } from '@/mock/data';

const USER_PROFILE_STORAGE_KEY = '@recipe_planner_user_profile';

interface AppState {
  recipes: Recipe[];
  mealPlans: DayMealPlan[];
  selectedDate: string;
  shoppingItems: ShoppingItem[];
  favorites: string[];
  user: UserProfile;

  // Profile actions
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  loadUserProfile: () => Promise<void>;

  // Planner actions
  setSelectedDate: (date: string) => void;
  setMealSlot: (date: string, mealType: MealType, recipe: Recipe | null) => void;

  // Shopping actions
  toggleShoppingItem: (id: string) => void;
  addRecipeIngredientsToShopping: (recipe: Recipe) => void;
  clearCompletedShopping: () => void;
  addCustomShoppingItem: (name: string, category?: ShoppingItem['category']) => void;

  // Favorites
  toggleFavorite: (recipeId: string) => void;
  isFavorite: (recipeId: string) => boolean;
}

const initialWeek = generateInitialWeekPlan();

export const useAppStore = create<AppState>((set, get) => ({
  recipes: SAMPLE_RECIPES,
  mealPlans: initialWeek,
  selectedDate: initialWeek[0].date,
  shoppingItems: INITIAL_SHOPPING_ITEMS,
  favorites: ['pasta-tuscan-chicken', 'salad-mediterranean-chickpea'],
  user: MOCK_USER,

  updateUserProfile: (updates: Partial<UserProfile>) => {
    set((state) => {
      const updatedUser = {
        ...state.user,
        ...updates,
        foodLevel: updates.foodLevel
          ? { ...state.user.foodLevel, ...updates.foodLevel }
          : state.user.foodLevel,
        bodyCondition: updates.bodyCondition
          ? { ...state.user.bodyCondition, ...updates.bodyCondition }
          : state.user.bodyCondition,
        stats: updates.stats
          ? { ...state.user.stats, ...updates.stats }
          : state.user.stats,
      } as UserProfile;

      AsyncStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(updatedUser)).catch((err) => {
        console.warn('[ProfileStore] Failed to save profile to AsyncStorage:', err);
      });

      return { user: updatedUser };
    });
  },

  loadUserProfile: async () => {
    try {
      const saved = await AsyncStorage.getItem(USER_PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        set((state) => ({
          user: {
            ...state.user,
            ...parsed,
          },
        }));
      }
    } catch (err) {
      console.warn('[ProfileStore] Failed to load profile from AsyncStorage:', err);
    }
  },

  setSelectedDate: (date: string) => set({ selectedDate: date }),

  setMealSlot: (date: string, mealType: MealType, recipe: Recipe | null) =>
    set((state) => ({
      mealPlans: state.mealPlans.map((day) => {
        if (day.date === date) {
          return {
            ...day,
            meals: {
              ...day.meals,
              [mealType]: recipe,
            },
          };
        }
        return day;
      }),
    })),

  toggleShoppingItem: (id: string) =>
    set((state) => ({
      shoppingItems: state.shoppingItems.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    })),

  addRecipeIngredientsToShopping: (recipe: Recipe) =>
    set((state) => {
      const newItems: ShoppingItem[] = recipe.ingredients.map((ing) => ({
        id: `shop-${Date.now()}-${ing.id}`,
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
        category: (ing.category as ShoppingItem['category']) || 'Pantry & Grains',
        checked: false,
        recipeTitle: recipe.title,
      }));
      return {
        shoppingItems: [...state.shoppingItems, ...newItems],
      };
    }),

  clearCompletedShopping: () =>
    set((state) => ({
      shoppingItems: state.shoppingItems.filter((item) => !item.checked),
    })),

  addCustomShoppingItem: (name: string, category: ShoppingItem['category'] = 'Produce') =>
    set((state) => ({
      shoppingItems: [
        {
          id: `shop-custom-${Date.now()}`,
          name,
          amount: 1,
          unit: 'item',
          category,
          checked: false,
        },
        ...state.shoppingItems,
      ],
    })),

  toggleFavorite: (recipeId: string) =>
    set((state) => {
      const exists = state.favorites.includes(recipeId);
      return {
        favorites: exists
          ? state.favorites.filter((id) => id !== recipeId)
          : [...state.favorites, recipeId],
      };
    }),

  isFavorite: (recipeId: string) => get().favorites.includes(recipeId),
}));
