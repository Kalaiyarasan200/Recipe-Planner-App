import { create } from 'zustand';
import { Appearance, ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors, ThemeColors } from '@/constants/theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type AppColorScheme = ColorSchemeName | null | undefined;

interface ThemeState {
  mode: ThemeMode;
  systemScheme: AppColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  initializeTheme: () => Promise<void>;
}

const THEME_STORAGE_KEY = '@recipe_planner_theme_mode';

function computeIsDark(mode: ThemeMode, systemScheme?: AppColorScheme): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return systemScheme === 'dark';
}

const initialScheme: AppColorScheme = Appearance.getColorScheme();
const initialDark = computeIsDark('system', initialScheme);

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'system',
  systemScheme: initialScheme,
  isDark: initialDark,
  colors: initialDark ? darkColors : lightColors,

  initializeTheme: async () => {
    try {
      const savedMode = (await AsyncStorage.getItem(THEME_STORAGE_KEY)) as ThemeMode | null;
      const initialMode: ThemeMode = savedMode || 'system';
      const currentSystemScheme = Appearance.getColorScheme();
      const isDark = computeIsDark(initialMode, currentSystemScheme);

      set({
        mode: initialMode,
        systemScheme: currentSystemScheme,
        isDark,
        colors: isDark ? darkColors : lightColors,
      });

      // Listen for system theme changes
      Appearance.addChangeListener(({ colorScheme }) => {
        const { mode } = get();
        const nextIsDark = computeIsDark(mode, colorScheme);
        set({
          systemScheme: colorScheme,
          isDark: nextIsDark,
          colors: nextIsDark ? darkColors : lightColors,
        });
      });
    } catch (err) {
      console.warn('[Theme] Failed to load saved theme:', err);
    }
  },

  setThemeMode: async (newMode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
      const isDark = computeIsDark(newMode, get().systemScheme);
      set({
        mode: newMode,
        isDark,
        colors: isDark ? darkColors : lightColors,
      });
    } catch (err) {
      console.warn('[Theme] Failed to save theme mode:', err);
    }
  },
}));

/**
 * Convenient React hook to access current theme colors and toggle modes
 */
export function useAppTheme() {
  const { colors, isDark, mode, setThemeMode } = useThemeStore();
  return { colors, isDark, mode, setThemeMode };
}
