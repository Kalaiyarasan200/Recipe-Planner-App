import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { haptic } from '@/lib/haptics';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    // Subscribe to network state changes
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(Boolean(offline));
    });

    // Check once on mount
    NetInfo.fetch().then((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(Boolean(offline));
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleRetry = async () => {
    haptic.selection();
    setIsChecking(true);
    try {
      const state = await NetInfo.fetch();
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(Boolean(offline));
    } finally {
      setIsChecking(false);
    }
  };

  if (!isOffline) return null;

  return (
    <View style={styles.bannerContainer}>
      <View style={styles.bannerContent}>
        <Ionicons name="cloud-offline" size={18} color="#FFFFFF" style={styles.icon} />
        <Text style={styles.bannerText}>
          You are currently offline. Viewing cached recipes &amp; meal plans.
        </Text>
        <Pressable
          onPress={handleRetry}
          disabled={isChecking}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={styles.retryButtonText}>
            {isChecking ? 'Checking...' : 'Retry'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#C62828',
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    zIndex: 9998,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  icon: {
    marginRight: 2,
  },
  bannerText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: '#FFFFFF',
    flex: 1,
  },
  retryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: borderRadius.sm,
  },
  retryButtonText: {
    fontSize: typography.sizes.xs - 2,
    fontWeight: typography.weights.heavy,
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
});
