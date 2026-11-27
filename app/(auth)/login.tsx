import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { colors, spacing, borderRadius, typography, shadows } from '@/constants/theme';
import { useAuthStore } from '@/store/auth';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { DEMO_EMAIL, DEMO_PASSWORD, seedDemoData } from '@/lib/demoData';
import { toast } from '@/store/toast';

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithPassword, signUpWithPassword, isLoading, error, clearError } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  // Clear stale errors when switching back to Login screen
  useFocusEffect(
    useCallback(() => {
      setLocalError(null);
      clearError();
    }, [clearError])
  );

  const handleDemoLogin = async () => {
    setLocalError(null);
    clearError();
    setIsDemoLoading(true);

    try {
      const demoEmail = DEMO_EMAIL;
      const demoPassword = DEMO_PASSWORD;

      // 1. Try to sign in
      let res = await signInWithPassword(demoEmail, demoPassword);
      if (!res.success) {
        // 2. Auto-create demo user if not present yet
        const signUpRes = await signUpWithPassword(demoEmail, demoPassword, 'Demo Chef');
        if (!signUpRes.success && signUpRes.error) {
          throw new Error(signUpRes.error);
        }
        res = await signInWithPassword(demoEmail, demoPassword);
      }

      if (res.success) {
        // Auto-seed demo dataset in background if needed
        const { data: userAuth } = await supabase.auth.getUser();
        if (userAuth?.user) {
          await seedDemoData(userAuth.user.id).catch((e) =>
            console.warn('[Demo] Auto-seed background error:', e)
          );
        }
        toast.success('Welcome to Recipe Planner Demo!');
      } else if (res.error) {
        setLocalError(res.error);
      }
    } catch (err: any) {
      console.error('[Demo] Demo login failed:', err);
      setLocalError(err?.message || 'Could not launch demo mode. Please check credentials.');
    } finally {
      setIsDemoLoading(false);
    }
  };

  const handleLogin = async () => {
    setLocalError(null);
    clearError();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setLocalError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (cleanEmail.endsWith('.coms') || cleanEmail.endsWith('.con') || cleanEmail.endsWith('.cmo')) {
      setLocalError('Please check your email domain (did you mean .com?).');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    const result = await signInWithPassword(cleanEmail, password);
    if (!result.success && result.error) {
      setLocalError(result.error);
    }
  };

  const handleForgotPassword = () => {
    const message = 'Password reset instructions will be sent to your email address once configured.';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(message);
    } else {
      Alert.alert('Reset Password', message);
    }
  };

  const displayedError = localError || error;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Missing Supabase Env Warning Banner */}
          {!isSupabaseConfigured && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning" size={20} color={colors.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.warningTitle}>Supabase Not Configured</Text>
                <Text style={styles.warningText}>
                  Please add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file.
                </Text>
              </View>
            </View>
          )}

          <Card style={styles.authCard} interactive={false} elevation="card">
            {/* Header Brand */}
            <View style={styles.header}>
              <View style={styles.iconCircle}>
                <Text style={styles.iconEmoji}>🍳</Text>
              </View>
              <Text style={styles.title}>Recipe &amp; Meal Planner</Text>
              <Text style={styles.subtitle}>Welcome back! Sign in to continue cooking.</Text>
            </View>

            {/* Error Message Box */}
            {displayedError && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{displayedError}</Text>
              </View>
            )}

            {/* Form Fields */}
            <View style={styles.form}>
              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="mail-outline" size={18} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="chef@example.com"
                    placeholderTextColor={colors.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (displayedError) {
                        setLocalError(null);
                        clearError();
                      }
                    }}
                  />
                </View>
              </View>

              {/* Password */}
              <View style={styles.inputGroup}>
                <View style={styles.passwordLabelRow}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <Pressable
                    onPress={handleForgotPassword}
                    style={({ pressed }) => [pressed && { opacity: 0.6 }]}
                  >
                    <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                  </Pressable>
                </View>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      if (displayedError) {
                        setLocalError(null);
                        clearError();
                      }
                    }}
                    onSubmitEditing={handleLogin}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
              </View>

              {/* Submit Button */}
              <Button
                label="Log in"
                variant="primary"
                size="lg"
                loading={isLoading}
                disabled={isLoading || isDemoLoading}
                onPress={handleLogin}
                style={styles.submitButton}
              />

              {/* Demo Mode Divider */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or explore instantly</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Try the Demo Button */}
              <Button
                label={isDemoLoading ? 'Setting up Demo Kitchen...' : 'Try the demo'}
                variant="outline"
                size="lg"
                loading={isDemoLoading}
                disabled={isLoading || isDemoLoading}
                onPress={handleDemoLogin}
                leftIcon={<Ionicons name="sparkles" size={18} color={colors.primary} />}
                style={styles.demoButton}
              />
            </View>

            {/* Sign Up Link */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <Pressable
                onPress={() => {
                  setLocalError(null);
                  clearError();
                  router.push('/(auth)/signup' as any);
                }}
                style={({ pressed }) => [
                  pressed && { opacity: 0.7 },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
              >
                <Text style={styles.signUpLink}>Sign up</Text>
              </Pressable>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  warningBanner: {
    maxWidth: 440,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FFF3E0',
    borderWidth: 1,
    borderColor: '#FFE0B2',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  warningTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.warning,
  },
  warningText: {
    fontSize: typography.sizes.xs - 1,
    color: colors.textSecondary,
    marginTop: 2,
  },
  authCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF0E6',
    borderWidth: 1.5,
    borderColor: '#FFD7C2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.subtle,
  },
  iconEmoji: {
    fontSize: 34,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  errorText: {
    flex: 1,
    fontSize: typography.sizes.xs + 1,
    color: colors.danger,
    fontWeight: typography.weights.medium,
  },
  form: {
    gap: spacing.md,
  },
  inputGroup: {
    gap: spacing.xs,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  forgotPasswordText: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    height: 50,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: typography.sizes.sm + 1,
    color: colors.text,
    outlineStyle: 'none' as any,
  },
  eyeButton: {
    padding: 6,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: spacing.sm,
    fontSize: typography.sizes.xs - 1,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: typography.weights.semibold,
  },
  demoButton: {
    borderColor: '#FFD7C2',
    backgroundColor: '#FFF8F4',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    fontSize: typography.sizes.sm,
    color: colors.muted,
  },
  signUpLink: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
});
