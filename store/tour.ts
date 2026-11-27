import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '@/lib/haptics';

export interface TourStep {
  title: string;
  caption: string;
  icon: keyof typeof Ionicons.glyphMap;
  targetTab?: string;
  badge: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Save your favourite recipes',
    caption: 'Discover over 94 world recipes across 7 cuisines, desserts, and fresh juices, or create and save your own kitchen creations.',
    icon: 'book',
    badge: 'Step 1 of 4 • Recipes',
    targetTab: 'recipes',
  },
  {
    title: 'Import from any website',
    caption: 'Have a recipe link? Paste any URL to instantly extract photo, ingredients, instructions, and cooking time into your cookbook.',
    icon: 'link',
    badge: 'Step 2 of 4 • Smart Import',
    targetTab: 'recipes',
  },
  {
    title: 'Plan your week',
    caption: 'Schedule breakfasts, lunches, dinners, and snacks across a smooth 7-day strip with automatic serving steppers.',
    icon: 'calendar',
    badge: 'Step 3 of 4 • Meal Planner',
    targetTab: 'planner',
  },
  {
    title: 'Get your shopping list automatically',
    caption: 'One tap merges all ingredients from your planned meals into an interactive, aisle-grouped shopping checklist.',
    icon: 'cart',
    badge: 'Step 4 of 4 • Shopping List',
    targetTab: 'shopping',
  },
];

const TOUR_STORAGE_KEY = '@recipe_planner_tour_completed';

interface TourState {
  isTourVisible: boolean;
  currentStepIndex: number;
  hasCheckedStorage: boolean;
  checkInitialTour: () => Promise<void>;
  startTour: () => void;
  nextStep: () => Promise<void>;
  prevStep: () => void;
  skipTour: () => Promise<void>;
  completeTour: () => Promise<void>;
}

export const useTourStore = create<TourState>((set, get) => ({
  isTourVisible: false,
  currentStepIndex: 0,
  hasCheckedStorage: false,

  checkInitialTour: async () => {
    try {
      const completed = await AsyncStorage.getItem(TOUR_STORAGE_KEY);
      if (!completed) {
        // First time user! Trigger tour
        set({ isTourVisible: true, currentStepIndex: 0, hasCheckedStorage: true });
      } else {
        set({ isTourVisible: false, hasCheckedStorage: true });
      }
    } catch {
      set({ hasCheckedStorage: true });
    }
  },

  startTour: () => {
    haptic.selection();
    set({ isTourVisible: true, currentStepIndex: 0 });
  },

  nextStep: async () => {
    const { currentStepIndex } = get();
    haptic.light();
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      set({ currentStepIndex: currentStepIndex + 1 });
    } else {
      await get().completeTour();
    }
  },

  prevStep: () => {
    const { currentStepIndex } = get();
    haptic.light();
    if (currentStepIndex > 0) {
      set({ currentStepIndex: currentStepIndex - 1 });
    }
  },

  skipTour: async () => {
    haptic.selection();
    await AsyncStorage.setItem(TOUR_STORAGE_KEY, 'true');
    set({ isTourVisible: false });
  },

  completeTour: async () => {
    haptic.success();
    await AsyncStorage.setItem(TOUR_STORAGE_KEY, 'true');
    set({ isTourVisible: false, currentStepIndex: 0 });
  },
}));
