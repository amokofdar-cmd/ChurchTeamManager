import {
  notifyClockIn,
  notifyTaskStarted,
  notifyTaskCompleted,
  notifyAssignment,
  notifyLateDecision,
  notifyNewEvent,
  notifySkillGap,
  notifyLateJoiner,
} from '../../src/services/teamNotifications';

const mockScheduleNotificationAsync = jest.fn();

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: (opts: unknown) => mockScheduleNotificationAsync(opts),
}));

describe('Team Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockScheduleNotificationAsync.mockResolvedValue('notif-id');
  });

  describe('notifyClockIn', () => {
    it('sends notification with on-time status and null selfie when omitted', async () => {
      const id = await notifyClockIn('John Doe', 'Sunday Service', false);

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Team Member Clocked In',
          body: 'John Doe clocked in for Sunday Service',
          data: { type: 'clock_in', selfie_url: null },
          sound: true,
        },
        trigger: null,
      });
    });

    it('sends notification with late status', async () => {
      const id = await notifyClockIn('Jane Smith', 'Evening Service', true);

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Team Member Clocked In',
          body: 'Jane Smith clocked in (late) for Evening Service',
          data: { type: 'clock_in', selfie_url: null },
          sound: true,
        },
        trigger: null,
      });
    });

    it('includes selfie_url in notification data when provided', async () => {
      const url = 'https://example.com/selfies/abc.jpg';
      const id = await notifyClockIn('John Doe', 'Sunday Service', false, url);

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Team Member Clocked In',
          body: 'John Doe clocked in for Sunday Service',
          data: { type: 'clock_in', selfie_url: url },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyTaskStarted', () => {
    it('sends notification when task is started', async () => {
      const id = await notifyTaskStarted('John Doe', 'Setup Projector', 'Sunday Service');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Task Started',
          body: 'John Doe started "Setup Projector" for Sunday Service',
          data: { type: 'task_started' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyTaskCompleted', () => {
    it('sends notification with duration', async () => {
      const id = await notifyTaskCompleted('John Doe', 'Setup Projector', 15, 'Sunday Service');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Task Completed',
          body: 'John Doe completed "Setup Projector" in 15 min',
          data: { type: 'task_completed' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyAssignment', () => {
    it('sends assignment notification', async () => {
      const id = await notifyAssignment('Setup Projector', 'Sunday Service');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Task Assigned',
          body: 'You\'ve been assigned "Setup Projector" for Sunday Service',
          data: { type: 'task_assigned' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyLateDecision', () => {
    it('sends approval notification', async () => {
      const id = await notifyLateDecision('Sunday Service', true);

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Late Request Approved',
          body: 'Your late request for "Sunday Service" was approved',
          data: { type: 'late_decision' },
          sound: true,
        },
        trigger: null,
      });
    });

    it('sends denial notification', async () => {
      const id = await notifyLateDecision('Sunday Service', false);

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Late Request Denied',
          body: 'Your late request for "Sunday Service" was denied',
          data: { type: 'late_decision' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyNewEvent', () => {
    it('sends new event notification with formatted date', async () => {
      const id = await notifyNewEvent('Sunday Service', '2026-04-13T09:00:00Z');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: expect.objectContaining({
          title: 'New Event',
          data: { type: 'new_event' },
          sound: true,
        }),
        trigger: null,
      });
      // Verify body contains event title
      const call = mockScheduleNotificationAsync.mock.calls[0][0];
      expect(call.content.body).toContain('Sunday Service');
    });
  });

  describe('notifySkillGap', () => {
    it('sends skill gap warning', async () => {
      const id = await notifySkillGap('Mix Audio', 'Sunday Service');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Skill Gap Warning',
          body: 'No one available can do "Mix Audio" for Sunday Service. Consider cross-training.',
          data: { type: 'skill_gap' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('notifyLateJoiner', () => {
    it('sends late joiner notification', async () => {
      const id = await notifyLateJoiner('John Doe', 'Setup Projector');

      expect(id).toBe('notif-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Late Joiner',
          body: 'John Doe joined "Setup Projector" (in progress)',
          data: { type: 'late_joiner' },
          sound: true,
        },
        trigger: null,
      });
    });
  });

  describe('error handling', () => {
    it('returns empty string on failure', async () => {
      mockScheduleNotificationAsync.mockRejectedValue(new Error('fail'));

      const id = await notifyClockIn('John', 'Event', false);
      expect(id).toBe('');
    });
  });
});
