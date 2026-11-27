import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTourStore, TOUR_STEPS } from '@/store/tour';
import { Button } from './Button';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';

export function GuidedTour() {
  const { isTourVisible, currentStepIndex, nextStep, prevStep, skipTour, completeTour } = useTourStore();
  const { colors: themeColors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  if (!isTourVisible) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const isLast = currentStepIndex === TOUR_STEPS.length - 1;
  const isFirst = currentStepIndex === 0;

  return (
    <Modal
      visible={isTourVisible}
      transparent
      animationType="fade"
      onRequestClose={skipTour}
    >
      <View style={styles.backdrop}>
        <View style={styles.spotlightHighlightArea} />

        <View style={[styles.cardContainer, { width: Math.min(width - 32, 440) }]}>
          <View
            style={[
              styles.tourCard,
              {
                backgroundColor: isDark ? '#201A17' : '#FFFFFF',
                borderColor: isDark ? '#3D342F' : '#EFE8E2',
              },
            ]}
          >
            {/* Top Bar with Badge & Skip */}
            <View style={styles.cardHeaderRow}>
              <View style={styles.badgePill}>
                <Text style={styles.badgeText}>{currentStep.badge}</Text>
              </View>

              <Pressable
                onPress={skipTour}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={({ pressed }) => [styles.skipBtn, pressed && { opacity: 0.6 }]}
                accessibilityLabel="Skip guided tour"
                accessibilityRole="button"
              >
                <Text style={styles.skipBtnText}>Skip Tour</Text>
              </Pressable>
            </View>

            {/* Icon Graphic */}
            <View style={styles.iconCircle}>
              <Ionicons name={currentStep.icon} size={36} color={colors.primary} />
            </View>

            {/* Title & Caption */}
            <Text style={[styles.title, { color: isDark ? '#FBF8F5' : '#2D231E' }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.caption, { color: isDark ? '#BDB0A7' : '#6A5B52' }]}>
              {currentStep.caption}
            </Text>

            {/* Step Indicators */}
            <View style={styles.dotsRow}>
              {TOUR_STEPS.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    idx === currentStepIndex
                      ? styles.dotActive
                      : { backgroundColor: isDark ? '#3D342F' : '#E0D6CE' },
                  ]}
                />
              ))}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionsRow}>
              {!isFirst ? (
                <Button
                  label="Back"
                  variant="outline"
                  size="md"
                  onPress={prevStep}
                  style={{ flex: 1 }}
                />
              ) : null}

              <Button
                label={isLast ? 'Get Cooking!' : 'Next'}
                variant="primary"
                size="md"
                onPress={isLast ? completeTour : nextStep}
                style={{ flex: isFirst ? 1 : 1.5 }}
                rightIcon={
                  !isLast ? (
                    <Ionicons name="arrow-forward" size={16} color={colors.white} />
                  ) : undefined
                }
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  spotlightHighlightArea: {
    ...StyleSheet.absoluteFill,
  },
  cardContainer: {
    alignSelf: 'center',
  },
  tourCard: {
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: spacing.md,
  },
  badgePill: {
    backgroundColor: '#FFF0E6',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: borderRadius.full,
  },
  badgeText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  skipBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.muted,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF2EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
    borderWidth: 2,
    borderColor: '#FFD7C2',
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: spacing.xs + 2,
  },
  caption: {
    fontSize: typography.sizes.sm + 1,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.lg,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
});
