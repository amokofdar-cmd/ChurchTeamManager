import { scheduleOrQueue, processNotificationQueue } from '../../src/services/notificationQueue';
import type { QueuedNotification } from '../../src/services/notificationQueue';

jest.mock('../../src/utils/offline', () => ({
  isOnline: jest.fn(),
}));

jest.mock('../../src/services/notifications', () => ({
  scheduleEventReminder: jest.fn().mockResolvedValue('n1'),
  notifyTaskAssignment: jest.fn().mockResolvedValue('n2'),
  notifyClockInReminder: jest.fn().mockResolvedValue('n3'),
}));

const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockStorage[key] ?? null)),
  setItem: jest.fn((key: string, value: string) => {
    mockStorage[key] = value;
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    delete mockStorage[key];
    return Promise.resolve();
  }),
}));

const offlineModule = jest.requireMock('../../src/utils/offline');
const notifModule = jest.requireMock('../../src/services/notifications');

describe('notificationQueue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  });

  const eventReminder: QueuedNotification = {
    type: 'event_reminder',
    eventId: 'e1',
    eventTitle: 'Sunday Service',
    startsAt: '2026-04-13T09:00:00Z',
    minutesBefore: 60,
  };

  const taskAssignment: QueuedNotification = {
    type: 'task_assignment',
    taskId: 't1',
    taskTitle: 'Set up projector',
    eventTitle: 'Sunday Service',
  };

  it('dispatches immediately when online', async () => {
    offlineModule.isOnline.mockResolvedValue(true);

    await scheduleOrQueue(eventReminder);

    expect(notifModule.scheduleEventReminder).toHaveBeenCalledWith(
      'e1', 'Sunday Service', expect.any(Date), 60
    );
  });

  it('queues notification when offline', async () => {
    offlineModule.isOnline.mockResolvedValue(false);

    await scheduleOrQueue(eventReminder);

    expect(notifModule.scheduleEventReminder).not.toHaveBeenCalled();
    const queue = JSON.parse(mockStorage['notification_queue']);
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe('event_reminder');
  });

  it('processes queued notifications when back online', async () => {
    offlineModule.isOnline.mockResolvedValue(false);
    await scheduleOrQueue(eventReminder);
    await scheduleOrQueue(taskAssignment);

    const processed = await processNotificationQueue();

    expect(processed).toBe(2);
    expect(notifModule.scheduleEventReminder).toHaveBeenCalled();
    expect(notifModule.notifyTaskAssignment).toHaveBeenCalled();
    // Queue should be empty after processing
    const queue = JSON.parse(mockStorage['notification_queue']);
    expect(queue).toHaveLength(0);
  });

  it('retains failed notifications in queue', async () => {
    offlineModule.isOnline.mockResolvedValue(false);
    await scheduleOrQueue(eventReminder);
    await scheduleOrQueue(taskAssignment);

    // Make first dispatch fail
    notifModule.scheduleEventReminder.mockRejectedValueOnce(new Error('fail'));

    const processed = await processNotificationQueue();

    expect(processed).toBe(1); // only task succeeded
    const queue = JSON.parse(mockStorage['notification_queue']);
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe('event_reminder');
  });

  it('returns 0 when queue is empty', async () => {
    const processed = await processNotificationQueue();
    expect(processed).toBe(0);
  });

  it('dispatches clock_in_reminder type', async () => {
    offlineModule.isOnline.mockResolvedValue(true);
    const clockIn: QueuedNotification = {
      type: 'clock_in_reminder',
      eventId: 'e1',
      eventTitle: 'Sunday Service',
    };

    await scheduleOrQueue(clockIn);

    expect(notifModule.notifyClockInReminder).toHaveBeenCalledWith('e1', 'Sunday Service');
  });
});
