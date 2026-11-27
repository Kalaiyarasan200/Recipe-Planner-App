import { create } from 'zustand';
import { Ionicons } from '@expo/vector-icons';
import { haptic } from '@/lib/haptics';

export interface ToastConfig {
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
  icon?: keyof typeof Ionicons.glyphMap;
  duration?: number;
  undoAction?: () => void;
  undoLabel?: string;
}

interface ToastState {
  currentToast: ToastConfig | null;
  isVisible: boolean;
  showToast: (config: ToastConfig | string) => void;
  hideToast: () => void;
  triggerUndo: () => void;
}

let toastTimer: any = null;

export const useToastStore = create<ToastState>((set, get) => ({
  currentToast: null,
  isVisible: false,

  showToast: (config: ToastConfig | string) => {
    if (toastTimer) clearTimeout(toastTimer);

    const toastObj: ToastConfig =
      typeof config === 'string'
        ? { message: config, type: 'success' }
        : { type: 'success', ...config };

    if (toastObj.type === 'success') haptic.success();
    else if (toastObj.type === 'warning') haptic.warning();
    else haptic.light();

    set({
      currentToast: toastObj,
      isVisible: true,
    });

    const duration = toastObj.duration || (toastObj.undoAction ? 5000 : 3500);

    toastTimer = setTimeout(() => {
      set({ isVisible: false });
    }, duration);
  },

  hideToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ isVisible: false });
  },

  triggerUndo: () => {
    const { currentToast } = get();
    if (currentToast?.undoAction) {
      haptic.medium();
      currentToast.undoAction();
    }
    if (toastTimer) clearTimeout(toastTimer);
    set({ isVisible: false });
  },
}));

/**
 * Global helper to show toasts from anywhere
 */
export const toast = {
  success: (message: string, undoAction?: () => void) => {
    useToastStore.getState().showToast({
      message,
      type: 'success',
      icon: 'checkmark-circle',
      undoAction,
    });
  },
  info: (message: string) => {
    useToastStore.getState().showToast({
      message,
      type: 'info',
      icon: 'information-circle',
    });
  },
  warning: (message: string, undoAction?: () => void) => {
    useToastStore.getState().showToast({
      message,
      type: 'warning',
      icon: 'alert-circle',
      undoAction,
    });
  },
  error: (message: string) => {
    useToastStore.getState().showToast({
      message,
      type: 'error',
      icon: 'close-circle',
    });
  },
  undo: (message: string, undoAction: () => void, undoLabel = 'Undo') => {
    useToastStore.getState().showToast({
      message,
      type: 'info',
      icon: 'arrow-undo',
      undoAction,
      undoLabel,
      duration: 6000,
    });
  },
};
