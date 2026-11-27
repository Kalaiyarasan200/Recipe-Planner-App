import React, { useRef } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  count?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  size?: 'sm' | 'md';
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  count,
  style,
  textStyle,
  size = 'md',
}) => {
  const { colors: themeColors, isDark } = useAppTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 35,
      bounciness: 2,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 4,
    }).start();
  };

  const activeColor = colors.white;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={[
          styles.base,
          size === 'sm' ? styles.size_sm : styles.size_md,
          selected
            ? [styles.selected, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }]
            : [
                styles.unselected,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.border,
                },
              ],
          Platform.OS === 'web' && ({ cursor: 'pointer', userSelect: 'none' } as any),
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={size === 'sm' ? 14 : 16}
            color={selected ? activeColor : themeColors.primary}
            style={styles.icon}
          />
        )}
        <Text
          style={[
            styles.text,
            size === 'sm' ? styles.text_sm : styles.text_md,
            selected
              ? [styles.text_selected, { color: colors.white }]
              : [styles.text_unselected, { color: themeColors.textSecondary }],
            textStyle,
          ]}
        >
          {label}
        </Text>
        {typeof count === 'number' && (
          <Text
            style={[
              styles.countBadge,
              selected
                ? styles.count_selected
                : [styles.count_unselected, { backgroundColor: themeColors.surfaceVariant, color: themeColors.muted }],
            ]}
          >
            {count}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  size_sm: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    gap: 4,
  },
  size_md: {
    paddingVertical: spacing.xs + 3,
    paddingHorizontal: spacing.md,
    gap: 6,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unselected: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  icon: {
    marginRight: 2,
  },
  text: {
    fontWeight: typography.weights.semibold,
  },
  text_sm: {
    fontSize: typography.sizes.xs,
  },
  text_md: {
    fontSize: typography.sizes.sm,
  },
  text_selected: {
    color: colors.white,
  },
  text_unselected: {
    color: colors.textSecondary,
  },
  countBadge: {
    fontSize: typography.sizes.xs,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
    fontWeight: typography.weights.bold,
    overflow: 'hidden',
  },
  count_selected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    color: colors.white,
  },
  count_unselected: {
    backgroundColor: colors.surfaceVariant,
    color: colors.muted,
  },
});

export default Chip;
