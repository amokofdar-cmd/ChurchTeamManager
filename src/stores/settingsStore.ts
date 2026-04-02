import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeMode = 'light' | 'dark' | 'system';

interface NotificationPrefs {
  eventReminders: boolean;
  reminderMinutesBefore: number;
  taskAssignments: boolean;
  failoverAlerts: boolean;
  clockInReminders: boolean;
}

interface SettingsState {
  theme: ThemeMode;
  notifications: NotificationPrefs;
  hasCompletedOnboarding: boolean;

  setTheme: (theme: ThemeMode) => void;
  updateNotifications: (prefs: Partial<NotificationPrefs>) => void;
  completeOnboarding: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      notifications: {
        eventReminders: true,
        reminderMinutesBefore: 30,
        taskAssignments: true,
        failoverAlerts: true,
        clockInReminders: true,
      },
      hasCompletedOnboarding: false,

      setTheme: (theme) => set({ theme }),
      updateNotifications: (prefs) =>
        set((s) => ({ notifications: { ...s.notifications, ...prefs } })),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
    }),
    {
      name: 'app-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
