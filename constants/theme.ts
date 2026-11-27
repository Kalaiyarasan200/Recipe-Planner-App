/**
 * Recipe Planner Theme Configuration
 * Warm food-friendly color palette, spacing, and border radius scales.
 * Supports both Light and Dark mode.
 */

export const lightColors = {
  // Brand & Accent
  primary: '#E64A19', // Warm tomato red-orange
  primaryLight: '#FF7D47',
  primaryDark: '#AC1900',
  secondary: '#F59E0B', // Golden honey / warm amber
  secondaryLight: '#FDE68A',
  secondaryDark: '#B45309',

  // Canvas & Structure
  background: '#FFFDF9', // Warm cream background
  surface: '#FFFFFF', // Clean white card surface
  surfaceVariant: '#F7F3EE', // Secondary container / pill background
  border: '#EFE7DC', // Soft warm divider border
  borderFocus: '#E64A19', // Focus outline

  // Typography
  text: '#2D231E', // Rich deep roasted espresso
  textSecondary: '#594B42', // Secondary content text
  muted: '#8C7D73', // Warm stone / placeholder text
  mutedLight: '#D8D1C9', // Subtle disabled indicator

  // Semantic Status Colors
  success: '#2E7D32', // Fresh herb green
  successLight: '#E8F5E9',
  danger: '#D32F2F', // Spicy pepper red
  dangerLight: '#FFEBEE',
  warning: '#ED6C02', // Citrus orange warning
  warningLight: '#FFF3E0',
  info: '#0288D1', // Cool accent info
  infoLight: '#E1F5FE',

  // Essentials
  white: '#FFFFFF',
  black: '#000000',
  cardOverlay: 'rgba(0, 0, 0, 0.4)',
} as const;

export const darkColors = {
  // Brand & Accent
  primary: '#FF6D3B', // Vibrant tomato orange for dark background
  primaryLight: '#FF8A5B',
  primaryDark: '#D84315',
  secondary: '#FBBF24', // Warm golden yellow
  secondaryLight: '#FDE68A',
  secondaryDark: '#D97706',

  // Canvas & Structure
  background: '#12100E', // Deep obsidian dark canvas
  surface: '#1E1916', // Elevated card surface
  surfaceVariant: '#2A2420', // Secondary container / pill background
  border: '#38302B', // Subtle dark border
  borderFocus: '#FF6D3B', // Focus outline

  // Typography
  text: '#FBF8F5', // Crisp cream text
  textSecondary: '#D4C9C1', // Secondary content text
  muted: '#9E9086', // Muted text
  mutedLight: '#4E443E', // Disabled indicator

  // Semantic Status Colors
  success: '#4CAF50',
  successLight: '#1B2E1E',
  danger: '#EF5350',
  dangerLight: '#3B1E1E',
  warning: '#FFA726',
  warningLight: '#3E2B1A',
  info: '#29B6F6',
  infoLight: '#1A2E3B',

  // Essentials
  white: '#FFFFFF',
  black: '#000000',
  cardOverlay: 'rgba(0, 0, 0, 0.6)',
};

export type ThemeColors = {
  [K in keyof typeof lightColors]: string;
};

// Default colors (Light mode fallback)
export const colors: ThemeColors = lightColors;

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? darkColors : lightColors;
}

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const borderRadius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 9999,
  full: 9999,
} as const;

export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    display: 40,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
} as const;

export const shadows = {
  subtle: {
    shadowColor: '#2D231E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  card: {
    shadowColor: '#2D231E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  button: {
    shadowColor: '#E64A19',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;
