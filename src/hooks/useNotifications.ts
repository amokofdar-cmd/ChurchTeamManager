import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import {
  registerForPushNotifications,
  configureNotificationHandler,
} from '../services/notifications';
import { useSettingsStore } from '../stores/settingsStore';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';

/**
 * Hook to initialize push notifications:
 * - Configures foreground handler
 * - Registers for push token and stores it in Supabase
 * - Handles notification taps (navigates to event detail)
 */
export function useNotifications(): void {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const notificationPrefs = useSettingsStore((s) => s.notifications);
  const responseListener = useRef<ReturnType<typeof Notifications.addNotificationResponseReceivedListener>>();
  const notificationListener = useRef<ReturnType<typeof Notifications.addNotificationReceivedListener>>();

  useEffect(() => {
    // Configure how notifications appear in foreground
    configureNotificationHandler();

    // Register for push and save token
    if (profile?.id) {
      registerForPushNotifications().then(async (token) => {
        if (token) {
          // Store the push token in the user's profile metadata
          // This allows the backend to send targeted push notifications
          await supabase
            .from('profiles')
            .update({ push_token: token, updated_at: new Date().toISOString() })
            .eq('id', profile.id)
            .then(() => {}); // Fire and forget
        }
      });
    }

    // Listen for notification received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (_notification) => {
        // Could update UI state here if needed
      }
    );

    // Listen for notification tap
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        if (data?.eventId && typeof data.eventId === 'string') {
          router.push(`/event/${data.eventId}`);
        }
      }
    );

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [profile?.id, router, notificationPrefs]);
}
