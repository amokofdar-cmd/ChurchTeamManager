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
 * Hook to initialize push notifications.
 * Gracefully degrades in Expo Go where some notification APIs are unavailable.
 */
export function useNotifications(): void {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const notificationPrefs = useSettingsStore((s) => s.notifications);
  const responseListener = useRef<Notifications.Subscription | null>(null);
  const notificationListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    try {
      configureNotificationHandler();
    } catch {
      // Notification handler not available (e.g. Expo Go)
    }

    if (profile?.id) {
      registerForPushNotifications()
        .then(async (token) => {
          if (token) {
            await supabase
              .from('profiles')
              .update({ push_token: token, updated_at: new Date().toISOString() })
              .eq('id', profile.id)
              .catch(() => {});
          }
        })
        .catch(() => {
          // Push registration unavailable (e.g. Expo Go, simulator)
        });
    }

    try {
      if (typeof Notifications.addNotificationReceivedListener === 'function') {
        notificationListener.current = Notifications.addNotificationReceivedListener(
          () => {}
        );
      }
    } catch {
      // Listener not available
    }

    try {
      if (typeof Notifications.addNotificationResponseReceivedListener === 'function') {
        responseListener.current = Notifications.addNotificationResponseReceivedListener(
          (response) => {
            const data = response.notification.request.content.data;
            if (data?.eventId && typeof data.eventId === 'string') {
              router.push(`/event/${data.eventId}`);
            }
          }
        );
      }
    } catch {
      // Listener not available
    }

    return () => {
      try {
        if (notificationListener.current && typeof Notifications.removeNotificationSubscription === 'function') {
          Notifications.removeNotificationSubscription(notificationListener.current);
        }
      } catch {}
      try {
        if (responseListener.current && typeof Notifications.removeNotificationSubscription === 'function') {
          Notifications.removeNotificationSubscription(responseListener.current);
        }
      } catch {}
    };
  }, [profile?.id, router, notificationPrefs]);
}
