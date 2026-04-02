import AsyncStorage from '@react-native-async-storage/async-storage';
import { isOnline } from '../utils/offline';
import {
  scheduleEventReminder,
  notifyTaskAssignment,
  notifyClockInReminder,
} from './notifications';

const NOTIFICATION_QUEUE_KEY = 'notification_queue';

export type QueuedNotification =
  | { type: 'event_reminder'; eventId: string; eventTitle: string; startsAt: string; minutesBefore: number }
  | { type: 'task_assignment'; taskId: string; taskTitle: string; eventTitle: string }
  | { type: 'clock_in_reminder'; eventId: string; eventTitle: string };

async function getQueue(): Promise<QueuedNotification[]> {
  const raw = await AsyncStorage.getItem(NOTIFICATION_QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function saveQueue(queue: QueuedNotification[]): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATION_QUEUE_KEY, JSON.stringify(queue));
}

async function enqueue(notification: QueuedNotification): Promise<void> {
  const queue = await getQueue();
  queue.push(notification);
  await saveQueue(queue);
}

async function dispatchNotification(n: QueuedNotification): Promise<void> {
  switch (n.type) {
    case 'event_reminder':
      await scheduleEventReminder(n.eventId, n.eventTitle, new Date(n.startsAt), n.minutesBefore);
      break;
    case 'task_assignment':
      await notifyTaskAssignment(n.taskId, n.taskTitle, n.eventTitle);
      break;
    case 'clock_in_reminder':
      await notifyClockInReminder(n.eventId, n.eventTitle);
      break;
  }
}

/**
 * Schedules a notification immediately if online, or queues it for later.
 */
export async function scheduleOrQueue(notification: QueuedNotification): Promise<void> {
  const online = await isOnline();
  if (online) {
    await dispatchNotification(notification);
  } else {
    await enqueue(notification);
  }
}

/**
 * Processes all queued notifications. Call this when the device comes back online.
 */
export async function processNotificationQueue(): Promise<number> {
  const queue = await getQueue();
  if (queue.length === 0) return 0;

  let processed = 0;
  const failed: QueuedNotification[] = [];

  for (const n of queue) {
    try {
      await dispatchNotification(n);
      processed++;
    } catch {
      failed.push(n);
    }
  }

  await saveQueue(failed);
  return processed;
}
