import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  DimensionValue,
  StyleProp,
  ViewStyle,
  View,
} from 'react-native';
import { colors, borderRadius } from '@/constants/theme';

export interface SkeletonLoaderProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  variant?: 'rect' | 'circle' | 'card';
  style?: StyleProp<ViewStyle>;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width = '100%',
  height = 20,
  borderRadius: radius = 8,
  variant = 'rect',
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  if (variant === 'card') {
    return (
      <View style={[styles.cardContainer, style]}>
        <Animated.View
          style={[
            styles.shimmer,
            { height: 160, borderTopLeftRadius: 16, borderTopRightRadius: 16, opacity: pulseAnim },
          ]}
        />
        <View style={{ padding: 16, gap: 10 }}>
          <Animated.View
            style={[styles.shimmer, { width: '80%', height: 20, borderRadius: 6, opacity: pulseAnim }]}
          />
          <Animated.View
            style={[styles.shimmer, { width: '50%', height: 14, borderRadius: 4, opacity: pulseAnim }]}
          />
        </View>
      </View>
    );
  }

  const computedRadius = variant === 'circle' ? 9999 : radius;

  return (
    <Animated.View
      style={[
        styles.shimmer,
        {
          width,
          height,
          borderRadius: computedRadius,
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  shimmer: {
    backgroundColor: colors.border,
  },
  cardContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});

export default SkeletonLoader;
