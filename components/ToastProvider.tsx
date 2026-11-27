import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useToastStore } from '@/store/toast';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAppTheme } from '@/store/theme';

export function ToastProvider() {
  const { currentToast, isVisible, hideToast, triggerUndo } = useToastStore();
  const { colors: themeColors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  if (!isVisible || !currentToast) return null;

  const isWide = width > 768;

  const getToastIcon = (): keyof typeof Ionicons.glyphMap => {
    if (currentToast.icon) return currentToast.icon;
    switch (currentToast.type) {
      case 'warning':
        return 'alert-circle';
      case 'error':
        return 'close-circle';
      case 'info':
        return 'information-circle';
      default:
        return 'checkmark-circle';
    }
  };

  const getIconColor = () => {
    switch (currentToast.type) {
      case 'warning':
        return themeColors.warning;
      case 'error':
        return themeColors.danger;
      case 'info':
        return themeColors.info;
      default:
        return themeColors.success;
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.toastWrapper,
        isWide && styles.toastWrapperWide,
      ]}
    >
      <View
        style={[
          styles.toastCard,
          {
            backgroundColor: isDark ? '#2A2420' : '#2D231E',
            borderColor: isDark ? '#3D342F' : '#3E322C',
          },
        ]}
      >
        <Ionicons
          name={getToastIcon()}
          size={20}
          color={getIconColor()}
          style={styles.icon}
        />

        <Text style={styles.toastMessage} numberOfLines={2}>
          {currentToast.message}
        </Text>

        {currentToast.undoAction && (
          <Pressable
            onPress={triggerUndo}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={({ pressed }) => [
              styles.undoButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons name="arrow-undo" size={14} color="#FF9E7D" style={{ marginRight: 4 }} />
            <Text style={styles.undoText}>
              {currentToast.undoLabel || 'Undo'}
            </Text>
          </Pressable>
        )}

        <Pressable
          onPress={hideToast}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="close" size={16} color="#A89A91" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 70,
    left: spacing.md,
    right: spacing.md,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastWrapperWide: {
    left: 0,
    right: 0,
    bottom: 32,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    minHeight: 52,
    maxWidth: 500,
    width: '100%',
    ...shadows.card,
  },
  icon: {
    marginRight: spacing.sm,
  },
  toastMessage: {
    flex: 1,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: '#FFFDF9',
    lineHeight: 20,
  },
  undoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(230, 74, 25, 0.25)',
    borderRadius: borderRadius.md,
    marginLeft: spacing.sm,
  },
  undoText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: '#FF9E7D',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  closeBtn: {
    padding: 4,
    marginLeft: spacing.xs,
  },
});
