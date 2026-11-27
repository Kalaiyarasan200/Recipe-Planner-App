import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '@/constants/theme';
import { useAuthStore } from '@/store/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ToastProvider } from '@/components/ToastProvider';
import { GuidedTour } from '@/components/GuidedTour';
import { useThemeStore, useAppTheme } from '@/store/theme';
import { useTourStore } from '@/store/tour';

export default function RootLayout() {
  const { session, isLoading, isInitialized, initialize } = useAuthStore();
  const { colors: themeColors, isDark } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();

  // Initialize auth session, theme mode, and tour on mount
  useEffect(() => {
    initialize();
    useThemeStore.getState().initializeTheme();
  }, [initialize]);

  // Check guided tour once user is logged in
  useEffect(() => {
    if (session) {
      useTourStore.getState().checkInitialTour();
    }
  }, [session]);

  // Route protection
  useEffect(() => {
    if (isLoading || !isInitialized) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      // User is not signed in and trying to access app screens -> redirect to login
      router.replace('/(auth)/login' as any);
    } else if (session && inAuthGroup) {
      // User is signed in and on an auth screen -> redirect to main tabs
      router.replace('/(tabs)' as any);
    }
  }, [session, isLoading, isInitialized, segments, router]);

  // If Supabase environment variables are missing completely, display clear error screen
  if (!isSupabaseConfigured) {
    return (
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.errorContainer, { backgroundColor: themeColors.background }]}>
          <View style={[styles.errorCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <View style={styles.errorIconCircle}>
              <Ionicons name="warning" size={36} color={themeColors.danger} />
            </View>
            <Text style={[styles.errorTitle, { color: themeColors.text }]}>Supabase Not Configured</Text>
            <Text style={[styles.errorMessage, { color: themeColors.muted }]}>
              The required Supabase environment variables are missing from your configuration.
            </Text>
            <View style={styles.codeSnippet}>
              <Text style={styles.codeLine}>EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co</Text>
              <Text style={styles.codeLine}>EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key</Text>
            </View>
            <Text style={[styles.errorHelpText, { color: themeColors.muted }]}>
              Please verify that your <Text style={{ fontWeight: 'bold' }}>.env</Text> file contains valid Supabase credentials and restart the Expo server.
            </Text>
          </View>
        </View>
      </SafeAreaProvider>
    );
  }

  // Loading screen while verifying initial session from AsyncStorage
  if (isLoading && !isInitialized) {
    return (
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.loadingContainer, { backgroundColor: themeColors.background }]}>
          <View style={styles.loadingCard}>
            <Text style={styles.loadingEmoji}>🍳</Text>
            <ActivityIndicator size="large" color={themeColors.primary} style={{ marginVertical: spacing.md }} />
            <Text style={[styles.loadingTitle, { color: themeColors.text }]}>Recipe &amp; Meal Planner</Text>
            <Text style={[styles.loadingSubtitle, { color: themeColors.muted }]}>Setting up your kitchen...</Text>
          </View>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <OfflineBanner />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: themeColors.background,
            },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen
            name="recipe/[id]"
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="recipe/new"
            options={{
              headerShown: false,
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="recipe/import"
            options={{
              headerShown: false,
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="recipe/edit/[id]"
            options={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          />
        </Stack>
        <GuidedTour />
        <ToastProvider />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  loadingCard: {
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 48,
  },
  loadingTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  loadingSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    marginTop: 4,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorCard: {
    maxWidth: 500,
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFEBEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  errorTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  errorMessage: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  codeSnippet: {
    backgroundColor: '#F5F5F5',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    width: '100%',
    marginBottom: spacing.md,
  },
  codeLine: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: typography.sizes.xs,
    color: '#D32F2F',
    marginVertical: 2,
  },
  errorHelpText: {
    fontSize: typography.sizes.xs,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
