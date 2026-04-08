import {
  registerForPushNotifications,
  scheduleEventReminder,
  notifyTaskAssignment,
  notifyClockInReminder,
  notifyNewEvent,
  notifyLateApproval,
  notifyLateDenial,
  cancelNotification,
  cancelAllNotifications,
  configureNotificationHandler,
} from '../../src/services/notifications';

// Mock expo-notifications
const mockGetPermissionsAsync = jest.fn();
const mockRequestPermissionsAsync = jest.fn();
const mockGetExpoPushTokenAsync = jest.fn();
const mockScheduleNotificationAsync = jest.fn();
const mockCancelScheduledNotificationAsync = jest.fn();
const mockCancelAllScheduledNotificationsAsync = jest.fn();
const mockSetNotificationHandler = jest.fn();
const mockSetNotificationChannelAsync = jest.fn();

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: () => mockGetPermissionsAsync(),
  requestPermissionsAsync: () => mockRequestPermissionsAsync(),
  getExpoPushTokenAsync: () => mockGetExpoPushTokenAsync(),
  scheduleNotificationAsync: (opts: unknown) => mockScheduleNotificationAsync(opts),
  cancelScheduledNotificationAsync: (id: string) => mockCancelScheduledNotificationAsync(id),
  cancelAllScheduledNotificationsAsync: () => mockCancelAllScheduledNotificationsAsync(),
  setNotificationHandler: (handler: unknown) => mockSetNotificationHandler(handler),
  setNotificationChannelAsync: (name: string, opts: unknown) => mockSetNotificationChannelAsync(name, opts),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

// Mock expo-device
jest.mock('expo-device', () => ({
  isDevice: true,
}));

describe('Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerForPushNotifications', () => {
    it('returns token when permission already granted', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockGetExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[xxx]' });

      const token = await registerForPushNotifications();

      expect(token).toBe('ExponentPushToken[xxx]');
      expect(mockRequestPermissionsAsync).not.toHaveBeenCalled();
    });

    it('requests permission when not granted', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
      mockRequestPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockGetExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[yyy]' });

      const token = await registerForPushNotifications();

      expect(mockRequestPermissionsAsync).toHaveBeenCalled();
      expect(token).toBe('ExponentPushToken[yyy]');
    });

    it('returns null when permission denied', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
      mockRequestPermissionsAsync.mockResolvedValue({ status: 'denied' });

      const token = await registerForPushNotifications();

      expect(token).toBeNull();
    });
  });

  describe('scheduleEventReminder', () => {
    it('schedules a notification with correct trigger time', async () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      mockScheduleNotificationAsync.mockResolvedValue('notif-id-1');

      const id = await scheduleEventReminder('evt-1', 'Sunday Service', futureDate, 30);

      expect(id).toBe('notif-id-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'Event Reminder',
            body: '"Sunday Service" starts in 30 minutes',
            data: { eventId: 'evt-1', type: 'event_reminder' },
          }),
        })
      );
    });

    it('returns empty string for past events', async () => {
      const pastDate = new Date(Date.now() - 60 * 60 * 1000);

      const id = await scheduleEventReminder('evt-1', 'Past Event', pastDate, 30);

      expect(id).toBe('');
      expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    });
  });

  describe('notifyTaskAssignment', () => {
    it('sends immediate notification', async () => {
      mockScheduleNotificationAsync.mockResolvedValue('notif-task-1');

      const id = await notifyTaskAssignment('task-1', 'Setup Projector', 'Sunday Service');

      expect(id).toBe('notif-task-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'New Task Assigned',
            data: { taskId: 'task-1', type: 'task_assignment' },
          }),
          trigger: null,
        })
      );
    });
  });

  describe('notifyClockInReminder', () => {
    it('sends clock-in reminder', async () => {
      mockScheduleNotificationAsync.mockResolvedValue('notif-clock-1');

      const id = await notifyClockInReminder('evt-1', 'Sunday Service');

      expect(id).toBe('notif-clock-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'Clock In Reminder',
          }),
        })
      );
    });
  });

  describe('notifyNewEvent', () => {
    it('sends immediate notification for new event', async () => {
      mockScheduleNotificationAsync.mockResolvedValue('notif-new-1');

      const id = await notifyNewEvent('evt-1', 'Sunday Service', '2026-04-13T09:00:00Z');

      expect(id).toBe('notif-new-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'New Event Created',
            data: { eventId: 'evt-1', type: 'new_event' },
          }),
          trigger: null,
        })
      );
    });
  });

  describe('notifyLateApproval', () => {
    it('sends notification when late arrival is approved', async () => {
      mockScheduleNotificationAsync.mockResolvedValue('notif-late-1');

      const id = await notifyLateApproval('evt-1', 'Sunday Service');

      expect(id).toBe('notif-late-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'Late Arrival Approved',
            data: { eventId: 'evt-1', type: 'late_approved' },
          }),
          trigger: null,
        })
      );
    });
  });

  describe('notifyLateDenial', () => {
    it('sends notification when late arrival is denied', async () => {
      mockScheduleNotificationAsync.mockResolvedValue('notif-deny-1');

      const id = await notifyLateDenial('evt-1', 'Sunday Service');

      expect(id).toBe('notif-deny-1');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: 'Late Arrival Denied',
            data: { eventId: 'evt-1', type: 'late_denied' },
          }),
          trigger: null,
        })
      );
    });
  });

  describe('cancelNotification', () => {
    it('cancels a specific notification', async () => {
      await cancelNotification('notif-1');
      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');
    });
  });

  describe('cancelAllNotifications', () => {
    it('cancels all notifications', async () => {
      await cancelAllNotifications();
      expect(mockCancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    });
  });

  describe('configureNotificationHandler', () => {
    it('sets up the notification handler', () => {
      configureNotificationHandler();
      expect(mockSetNotificationHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          handleNotification: expect.any(Function),
        })
      );
    });
  });
});
