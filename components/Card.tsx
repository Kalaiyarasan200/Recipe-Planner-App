import React, { useRef } from 'react';
import {
  View,
  Pressable,
  Animated,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
  GestureResponderEvent,
} from 'react-native';
import { colors, borderRadius, shadows } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';

export interface CardProps {
  children: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  elevation?: 'none' | 'subtle' | 'card';
  testID?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  style,
  interactive = true,
  elevation = 'card',
  testID,
}) => {
  const { colors: themeColors } = useAppTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isClickable = interactive && !!onPress;

  const handlePressIn = () => {
    if (!isClickable) return;
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 30,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    if (!isClickable) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 6,
    }).start();
  };

  const elevationStyle =
    elevation === 'subtle'
      ? shadows.subtle
      : elevation === 'card'
      ? shadows.card
      : undefined;

  return (
    <Animated.View
      style={[
        styles.base,
        {
          backgroundColor: themeColors.surface,
          borderColor: themeColors.border,
        },
        elevationStyle,
        style,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      {isClickable ? (
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          testID={testID}
          style={[
            styles.pressable,
            Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
          ]}
        >
          {children}
        </Pressable>
      ) : (
        <View style={styles.pressable}>{children}</View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressable: {
    width: '100%',
  },
});

export default Card;
