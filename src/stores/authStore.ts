import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { Profile } from '../types/database';
import * as authService from '../services/auth';
import { getProfile } from '../services/profiles';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  initialize: () => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  setSession: (session: Session | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  session: null,
  profile: null,
  isLoading: false,
  isInitialized: false,
  error: null,

  initialize: async () => {
    try {
      const session = await authService.getSession();
      if (session) {
        const profile = await getProfile(session.user.id);
        set({ session, profile, isInitialized: true });
      } else {
        set({ session: null, profile: null, isInitialized: true });
      }
    } catch {
      set({ session: null, profile: null, isInitialized: true });
    }
  },

  signUp: async (email, password, fullName) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.signUp(email, password, fullName);
      if (data.session) {
        const profile = await getProfile(data.session.user.id);
        set({ session: data.session, profile, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.signIn(email, password);
      const profile = await getProfile(data.session.user.id);
      set({ session: data.session, profile, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  signInWithGoogle: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.signInWithGoogle();
      if (data.session) {
        const profile = await getProfile(data.session.user.id);
        set({ session: data.session, profile, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  signOut: async () => {
    set({ isLoading: true, error: null });
    try {
      await authService.signOut();
      set({ session: null, profile: null, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  resetPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await authService.resetPassword(email);
      set({ isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  refreshProfile: async () => {
    const { session } = get();
    if (!session) return;
    try {
      const profile = await getProfile(session.user.id);
      set({ profile });
    } catch {
      // Profile fetch failed silently
    }
  },

  setSession: (session) => {
    if (session) {
      set({ session, isInitialized: true });
      getProfile(session.user.id)
        .then((profile) => set({ profile }))
        .catch(() => {});
    } else {
      set({ session: null, profile: null, isInitialized: true });
    }
  },

  clearError: () => set({ error: null }),
}));
