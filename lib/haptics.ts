import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Cross-platform Haptic Feedback utility.
 * Triggers native haptic vibrations on iOS/Android; safely no-ops on web.
 */
export const haptic = {
  /**
   * Light selection click (e.g. tab press, chip toggle, segment change)
   */
  selection: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.selectionAsync();
      } catch {}
    }
  },

  /**
   * Subtle light tap impact (e.g. stepper press, button touch)
   */
  light: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
  },

  /**
   * Medium impact (e.g. checkbox check, item add, meal assign)
   */
  medium: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    }
  },

  /**
   * Heavy impact (e.g. primary submit, modal confirm)
   */
  heavy: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } catch {}
    }
  },

  /**
   * Success notification vibration (e.g. recipe saved, demo seeded)
   */
  success: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
    }
  },

  /**
   * Warning / delete vibration (e.g. delete recipe, clear cart)
   */
  warning: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {}
    }
  },

  /**
   * Error notification vibration
   */
  error: () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } catch {}
    }
  },
};
