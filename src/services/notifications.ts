import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

/**
 * Registers for push notifications and returns the Expo push token.
 * Returns null on simulator/web, if permission is denied, or in Expo Go
 * where getExpoPushTokenAsync requires a projectId.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  try {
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

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4F46E5',
      });
    }

    return token;
  } catch {
    // getExpoPushTokenAsync fails in Expo Go without projectId
    return null;
  }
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
  try {
    const triggerDate = new Date(startsAt.getTime() - minutesBefore * 60 * 1000);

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
  } catch {
    return '';
  }
}

/**
 * Sends an immediate local notification for a task assignment.
 */
export async function notifyTaskAssignment(
  taskId: string,
  taskTitle: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'New Task Assigned',
        body: `You've been assigned "${taskTitle}" for ${eventTitle}`,
        data: { taskId, type: 'task_assignment' },
        sound: true,
      },
      trigger: null,
    });

    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends a clock-in reminder notification.
 */
export async function notifyClockInReminder(
  eventId: string,
  eventTitle: string
): Promise<string> {
  try {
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
  } catch {
    return '';
  }
}

/**
 * Sends an immediate local notification when a new event is created.
 */
export async function notifyNewEvent(
  eventId: string,
  eventTitle: string,
  startsAt: string
): Promise<string> {
  try {
    const date = new Date(startsAt);
    const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'New Event Created',
        body: `"${eventTitle}" on ${dateStr} at ${timeStr}. Tap to RSVP.`,
        data: { eventId, type: 'new_event' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends an immediate notification when admin approves a late RSVP.
 */
export async function notifyLateApproval(
  eventId: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Late Arrival Approved',
        body: `Your late arrival for "${eventTitle}" has been approved.`,
        data: { eventId, type: 'late_approved' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends an immediate notification when admin denies a late RSVP.
 */
export async function notifyLateDenial(
  eventId: string,
  eventTitle: string
): Promise<string> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Late Arrival Denied',
        body: `Your late arrival for "${eventTitle}" was not approved. Please try to arrive on time or update your RSVP.`,
        data: { eventId, type: 'late_denied' },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Sends an immediate local notification when a team member clocks in.
 */
export async function notifyClockIn(
  eventId: string,
  memberName: string,
  lateStatus: import('../types/database').LateStatus,
): Promise<string> {
  try {
    const statusText =
      lateStatus === 'on_time'
        ? 'on time'
        : lateStatus === 'approved_late'
          ? 'late - approved'
          : 'late - unapproved';

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Team Member Clocked In',
        body: `${memberName} has clocked in (${statusText})`,
        data: { eventId, type: 'clock_in', lateStatus },
        sound: true,
      },
      trigger: null,
    });
    return identifier;
  } catch {
    return '';
  }
}

/**
 * Cancels a scheduled notification by its identifier.
 */
export async function cancelNotification(identifier: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {}
}

/**
 * Cancels all scheduled notifications.
 */
export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}

/**
 * Configures notification handler for foreground display.
 */
export function configureNotificationHandler(): void {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch {
    // Not available in Expo Go
  }
}
