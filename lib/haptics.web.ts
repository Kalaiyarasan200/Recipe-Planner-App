/**
 * Web no-op implementation of Haptic Feedback.
 * Automatically resolved by Metro / Expo on Web builds so native expo-haptics is skipped.
 */
const noop = () => {};

export const haptic = {
  selection: noop,
  light: noop,
  medium: noop,
  heavy: noop,
  success: noop,
  warning: noop,
  error: noop,
};
