import '../global.css';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { useAuthStore } from '../src/stores/authStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { useNotifications } from '../src/hooks/useNotifications';
import { supabase } from '../src/services/supabase';
import { View, ActivityIndicator } from 'react-native';

/** Syncs the settings store theme preference to NativeWind's color scheme */
function ThemeSync() {
  const theme = useSettingsStore((s) => s.theme);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    setColorScheme(theme);
  }, [theme, setColorScheme]);

  return null;
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, isInitialized, setSession } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Single source of truth: onAuthStateChange fires INITIAL_SESSION on mount
    // and handles all subsequent auth state changes. No separate initialize() needed.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!session && !inAuthGroup) {
      router.replace('/auth/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, isInitialized, segments]);

  if (!isInitialized) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return <>{children}</>;
}

/** Registers for push notifications when authenticated. Silently fails in Expo Go. */
function NotificationInit() {
  useNotifications();
  return null;
}

/** Error boundary so notification failures never crash the app */
class NotificationBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <AuthGate>
      <ThemeSync />
      <NotificationBoundary><NotificationInit /></NotificationBoundary>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="auth" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="equipment" options={{ presentation: 'modal' }} />
        <Stack.Screen name="event" options={{ presentation: 'modal' }} />
      </Stack>
    </AuthGate>
  );
}
