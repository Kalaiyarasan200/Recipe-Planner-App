import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  signUpWithPassword: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ success: boolean; error?: string; message?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

let authListenerSubscribed = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isLoading: true,
  isInitialized: false,
  error: null,

  initialize: async () => {
    if (!isSupabaseConfigured) {
      set({ isLoading: false, isInitialized: true, error: 'Supabase is not configured' });
      return;
    }

    try {
      set({ isLoading: true });
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.warn('[Auth] Error getting initial session:', error.message);
      }

      set({
        session: data?.session ?? null,
        user: data?.session?.user ?? null,
        isLoading: false,
        isInitialized: true,
      });

      // Subscribe to auth state changes only once
      if (!authListenerSubscribed) {
        authListenerSubscribed = true;
        supabase.auth.onAuthStateChange((_event, session) => {
          set({
            session,
            user: session?.user ?? null,
            isLoading: false,
          });
        });
      }
    } catch (err: any) {
      console.warn('[Auth] Exception in initialize:', err);
      set({ isLoading: false, isInitialized: true });
    }
  },

  signInWithPassword: async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      const err = 'Supabase credentials are not configured in .env';
      set({ error: err });
      return { success: false, error: err };
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      set({ isLoading: true, error: null });
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        let friendlyMessage = 'Unable to sign in. Please try again.';
        const msg = error.message.toLowerCase();

        if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
          friendlyMessage = 'Wrong email or password. Please double check and try again.';
        } else if (msg.includes('email not confirmed')) {
          friendlyMessage = 'Your email address has not been confirmed yet. Please check your inbox.';
        } else if (msg.includes('network') || msg.includes('failed to fetch')) {
          friendlyMessage = 'Network error. Please check your internet connection.';
        } else if (msg.includes('rate limit') || msg.includes('too many requests')) {
          friendlyMessage = 'Too many failed login attempts. Please wait a few minutes before trying again.';
        } else {
          friendlyMessage = error.message;
        }

        set({ isLoading: false, error: friendlyMessage });
        return { success: false, error: friendlyMessage };
      }

      set({
        session: data.session,
        user: data.user,
        isLoading: false,
        error: null,
      });
      return { success: true };
    } catch (err: any) {
      const friendlyMessage = err?.message || 'An unexpected error occurred during sign in.';
      set({ isLoading: false, error: friendlyMessage });
      return { success: false, error: friendlyMessage };
    }
  },

  signUpWithPassword: async (email: string, password: string, name: string) => {
    if (!isSupabaseConfigured) {
      const err = 'Supabase credentials are not configured in .env';
      set({ error: err });
      return { success: false, error: err };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    try {
      set({ isLoading: true, error: null });
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            name: trimmedName,
          },
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        const isEmailRateLimit =
          msg.includes('rate limit') ||
          msg.includes('too many') ||
          msg.includes('429');

        // Automatic fallback via Edge Function when Supabase built-in email SMTP hits 2/hr limit
        if (isEmailRateLimit) {
          try {
            const { data: fnData, error: fnError } = await supabase.functions.invoke('signup-instant', {
              body: { email: normalizedEmail, password, name: trimmedName },
            });

            if (!fnError && fnData?.success) {
              const signInRes = await supabase.auth.signInWithPassword({
                email: normalizedEmail,
                password,
              });
              if (!signInRes.error && signInRes.data.session) {
                set({
                  session: signInRes.data.session,
                  user: signInRes.data.user,
                  isLoading: false,
                  error: null,
                });
                return { success: true, message: 'Account created and signed in successfully!' };
              }
            } else if (fnData?.error) {
              set({ isLoading: false, error: fnData.error });
              return { success: false, error: fnData.error };
            }
          } catch {
            // Edge Function not deployed yet — fall through to friendly message
          }

          const friendlyRateLimitMsg =
            'Email verification quota temporarily reached. Please try again in a few minutes, or tap "Try the demo" on the login screen.';
          set({ isLoading: false, error: friendlyRateLimitMsg });
          return { success: false, error: friendlyRateLimitMsg };
        }

        let friendlyMessage = 'Unable to create account. Please try again.';
        if (msg.includes('already registered') || msg.includes('already exists')) {
          friendlyMessage = 'An account with this email address already exists. Please log in instead.';
        } else if (msg.includes('password') && (msg.includes('least') || msg.includes('characters'))) {
          friendlyMessage = 'Password must be at least 6 characters long.';
        } else if (msg.includes('valid email') || msg.includes('invalid')) {
          friendlyMessage = 'Please enter a valid email address.';
        } else {
          friendlyMessage = error.message;
        }

        set({ isLoading: false, error: friendlyMessage });
        return { success: false, error: friendlyMessage };
      }

      // If Supabase has email confirmation turned off, session is returned immediately.
      // If email confirmation is enabled, try signing in directly in case confirmation is off or auto-confirmed.
      set({
        session: data.session ?? null,
        user: data.user ?? null,
        isLoading: false,
        error: null,
      });

      const message = data.session
        ? 'Account created and signed in successfully!'
        : 'Account created! Please check your email inbox to confirm your address before logging in.';

      return { success: true, message };
    } catch (err: any) {
      const friendlyMessage = err?.message || 'An unexpected error occurred during registration.';
      set({ isLoading: false, error: friendlyMessage });
      return { success: false, error: friendlyMessage };
    }
  },

  signOut: async () => {
    try {
      set({ isLoading: true });
      await supabase.auth.signOut();
      set({ session: null, user: null, isLoading: false, error: null });
    } catch (err) {
      console.warn('[Auth] Sign out error:', err);
      set({ session: null, user: null, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
