import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

/**
 * Registers for push notifications and returns the Expo push token.
 * Returns null on simulator/web or if permission is denied.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const tokenResponse = await Notifications.getExpoPushTokenAsync();
  const token = tokenResponse.data;

  // Android needs a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4F46E5',
    });
  }

  return token;
}

/**
 * Schedules a local notification for an event reminder.
 */
export async function scheduleEventReminder(
  eventId: string,
  eventTitle: string,
  startsAt: Date,
  minutesBefore: number
): Promise<string> {
  const triggerDate = new Date(startsAt.getTime() - minutesBefore * 60 * 1000);

  // Don't schedule if the reminder time has already passed
  if (triggerDate <= new Date()) {
    return '';
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Event Reminder',
      body: `"${eventTitle}" starts in ${minutesBefore} minutes`,
      data: { eventId, type: 'event_reminder' },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return identifier;
}

/**
 * Sends an immediate local notification for a task assignment.
 */
export async function notifyTaskAssignment(
  taskId: string,
  taskTitle: string,
  eventTitle: string
): Promise<string> {
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'New Task Assigned',
      body: `You've been assigned "${taskTitle}" for ${eventTitle}`,
      data: { taskId, type: 'task_assignment' },
      sound: true,
    },
    trigger: null, // Immediate delivery
  });

  return identifier;
}

/**
 * Sends a clock-in reminder notification.
 */
export async function notifyClockInReminder(
  eventId: string,
  eventTitle: string
): Promise<string> {
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Clock In Reminder',
      body: `"${eventTitle}" is active. Don't forget to clock in!`,
      data: { eventId, type: 'clock_in_reminder' },
      sound: true,
    },
    trigger: null,
  });

  return identifier;
}

/**
 * Cancels a scheduled notification by its identifier.
 */
export async function cancelNotification(identifier: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(identifier);
}

/**
 * Cancels all scheduled notifications.
 */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Configures notification handler for foreground display.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
