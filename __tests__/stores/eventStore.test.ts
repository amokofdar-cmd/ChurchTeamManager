import { useEventStore } from '../../src/stores/eventStore';
import type { Event, ClockIn, Task } from '../../src/types/database';

jest.mock('../../src/services/events', () => ({
  getEvents: jest.fn(),
  getEventById: jest.fn(),
  createEvent: jest.fn(),
  createEnhancedEvent: jest.fn(),
  updateEventStatus: jest.fn(),
  getClockIns: jest.fn(),
  clockIn: jest.fn(),
  getTasksForEvent: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  completeTask: jest.fn(),
  subscribeToClockIns: jest.fn(),
  subscribeToTasks: jest.fn(),
}));

jest.mock('../../src/services/clockIn', () => ({
  enhancedClockIn: jest.fn(),
}));

jest.mock('../../src/services/supabase', () => ({
  supabase: { removeChannel: jest.fn() },
}));

jest.mock('../../src/services/notifications', () => ({
  scheduleEventReminder: jest.fn().mockResolvedValue('notif-1'),
  notifyTaskAssignment: jest.fn().mockResolvedValue('notif-2'),
  notifyNewEvent: jest.fn().mockResolvedValue('notif-3'),
}));

const eventService = jest.requireMock('../../src/services/events');
const clockInService = jest.requireMock('../../src/services/clockIn');
const notificationService = jest.requireMock('../../src/services/notifications');

const mockEvents: Event[] = [
  {
    id: 'e1', title: 'Sunday Service', description: null, event_type: 'service',
    template_id: null, starts_at: '2026-04-06T09:00:00Z', ends_at: null,
    clock_in_time: null,
    status: 'upcoming', created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: 'e2', title: 'Wednesday Meeting', description: null, event_type: 'meeting',
    template_id: null, starts_at: '2026-04-09T19:00:00Z', ends_at: null,
    clock_in_time: null,
    status: 'active', created_by: 'u1', created_at: '', updated_at: '',
  },
];

const mockTasks: Task[] = [
  {
    id: 't1', event_id: 'e1', title: 'Set up projector', description: null,
    assigned_to: 'u2', completed_by: null, completed_on_behalf: false,
    status: 'pending', proof_photo_url: null, depends_on: [],
    sort_order: 0, required_skill: null, estimated_minutes: 15,
    actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '',
  },
  {
    id: 't2', event_id: 'e1', title: 'Sound check', description: null,
    assigned_to: 'u3', completed_by: null, completed_on_behalf: false,
    status: 'pending', proof_photo_url: null, depends_on: ['t1'],
    sort_order: 1, required_skill: 'sound', estimated_minutes: 10,
    actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '',
  },
];

describe('EventStore', () => {
  beforeEach(() => {
    useEventStore.setState({
      events: [], selectedEvent: null, clockIns: [], tasks: [],
      isLoading: false, error: null,
    });
    jest.clearAllMocks();
  });

  it('fetchEvents loads events', async () => {
    eventService.getEvents.mockResolvedValue(mockEvents);
    await useEventStore.getState().fetchEvents();
    expect(useEventStore.getState().events).toHaveLength(2);
  });

  it('createEvent adds to state and returns event', async () => {
    const newEvent = { ...mockEvents[0], id: 'e3', title: 'New Event' };
    eventService.createEvent.mockResolvedValue(newEvent);

    const result = await useEventStore.getState().createEvent({
      title: 'New Event', event_type: 'service', starts_at: '2026-04-13T09:00:00Z', created_by: 'u1',
    });

    expect(result.id).toBe('e3');
    expect(useEventStore.getState().events).toHaveLength(1);
  });

  it('updateEventStatus updates event in state', async () => {
    useEventStore.setState({ events: mockEvents });
    eventService.updateEventStatus.mockResolvedValue(undefined);

    await useEventStore.getState().updateEventStatus('e1', 'active');

    const event = useEventStore.getState().events.find((e) => e.id === 'e1');
    expect(event?.status).toBe('active');
  });

  it('fetchClockIns loads clock-ins', async () => {
    const mockClockIns: ClockIn[] = [
      { id: 'c1', event_id: 'e1', user_id: 'u1', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '' },
    ];
    eventService.getClockIns.mockResolvedValue(mockClockIns);

    await useEventStore.getState().fetchClockIns('e1');
    expect(useEventStore.getState().clockIns).toHaveLength(1);
  });

  it('clockIn adds new clock-in to state', async () => {
    const newClockIn: ClockIn = { id: 'c2', event_id: 'e1', user_id: 'u2', selfie_url: 'url2', late_status: 'on_time', clocked_in_at: '' };
    clockInService.enhancedClockIn.mockResolvedValue(newClockIn);

    await useEventStore.getState().clockIn('e1', 'u2', 'url2');
    expect(useEventStore.getState().clockIns).toHaveLength(1);
  });

  it('addRealtimeClockIn avoids duplicates', () => {
    const clockIn: ClockIn = { id: 'c1', event_id: 'e1', user_id: 'u1', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '' };
    useEventStore.setState({ clockIns: [clockIn] });

    useEventStore.getState().addRealtimeClockIn(clockIn);
    expect(useEventStore.getState().clockIns).toHaveLength(1);
  });

  it('fetchTasks loads tasks', async () => {
    eventService.getTasksForEvent.mockResolvedValue(mockTasks);
    await useEventStore.getState().fetchTasks('e1');
    expect(useEventStore.getState().tasks).toHaveLength(2);
  });

  it('createTask adds task to state', async () => {
    const newTask = { ...mockTasks[0], id: 't3', title: 'New Task' };
    eventService.createTask.mockResolvedValue(newTask);

    await useEventStore.getState().createTask({ event_id: 'e1', title: 'New Task' });
    expect(useEventStore.getState().tasks).toHaveLength(1);
  });

  it('completeTask updates task status', async () => {
    useEventStore.setState({ tasks: mockTasks });
    const completedTask = { ...mockTasks[0], status: 'completed' as const, completed_by: 'u1', completed_on_behalf: false };
    eventService.completeTask.mockResolvedValue(completedTask);

    await useEventStore.getState().completeTask('t1', 'u1', false);

    const task = useEventStore.getState().tasks.find((t) => t.id === 't1');
    expect(task?.status).toBe('completed');
  });

  it('completeTask on behalf sets completed_on_behalf', async () => {
    useEventStore.setState({ tasks: mockTasks });
    const completedTask = { ...mockTasks[0], status: 'completed' as const, completed_by: 'admin1', completed_on_behalf: true };
    eventService.completeTask.mockResolvedValue(completedTask);

    await useEventStore.getState().completeTask('t1', 'admin1', true);

    const task = useEventStore.getState().tasks.find((t) => t.id === 't1');
    expect(task?.completed_on_behalf).toBe(true);
  });

  it('updateRealtimeTask updates task in state', () => {
    useEventStore.setState({ tasks: mockTasks });
    const updatedTask = { ...mockTasks[1], status: 'in_progress' as const };

    useEventStore.getState().updateRealtimeTask(updatedTask);

    const task = useEventStore.getState().tasks.find((t) => t.id === 't2');
    expect(task?.status).toBe('in_progress');
  });

  it('createEvent auto-schedules reminder notifications', async () => {
    const newEvent = { ...mockEvents[0], id: 'e3', title: 'Auto Notify Event' };
    eventService.createEvent.mockResolvedValue(newEvent);

    await useEventStore.getState().createEvent({
      title: 'Auto Notify Event', event_type: 'service', starts_at: '2026-04-13T09:00:00Z', created_by: 'u1',
    });

    expect(notificationService.scheduleEventReminder).toHaveBeenCalledTimes(2);
    expect(notificationService.scheduleEventReminder).toHaveBeenCalledWith(
      'e3', 'Auto Notify Event', expect.any(Date), 60
    );
    expect(notificationService.scheduleEventReminder).toHaveBeenCalledWith(
      'e3', 'Auto Notify Event', expect.any(Date), 15
    );
  });

  it('createTask notifies assignee when task has assigned_to', async () => {
    const assignedTask = { ...mockTasks[0], id: 't4', title: 'Notify Task', assigned_to: 'u2' };
    eventService.createTask.mockResolvedValue(assignedTask);
    useEventStore.setState({ selectedEvent: mockEvents[0] });

    await useEventStore.getState().createTask({ event_id: 'e1', title: 'Notify Task', assigned_to: 'u2' });

    expect(notificationService.notifyTaskAssignment).toHaveBeenCalledWith(
      't4', 'Notify Task', 'Sunday Service'
    );
  });

  it('createEnhancedEvent adds event to state and fires notifyNewEvent', async () => {
    const newEvent = { ...mockEvents[0], id: 'e4', title: 'Enhanced Event', starts_at: '2026-04-13T09:00:00Z', clock_in_time: '2026-04-13T08:30:00Z' };
    eventService.createEnhancedEvent.mockResolvedValue({
      event: newEvent,
      tasks: [],
      equipment: [],
    });

    const result = await useEventStore.getState().createEnhancedEvent(
      { title: 'Enhanced Event', event_type: 'service', starts_at: '2026-04-13T09:00:00Z', clock_in_time: '2026-04-13T08:30:00Z', created_by: 'u1' },
      [{ task_name: 'Setup', catalog_task_id: 'cat-1' }],
      [{ equipment_id: 'eq-1' }]
    );

    expect(result.id).toBe('e4');
    expect(useEventStore.getState().events).toHaveLength(1);
    expect(notificationService.notifyNewEvent).toHaveBeenCalledWith('e4', 'Enhanced Event', '2026-04-13T09:00:00Z');
    expect(notificationService.scheduleEventReminder).toHaveBeenCalledTimes(2);
  });

  it('createTask does NOT notify when task has no assignee', async () => {
    const unassignedTask = { ...mockTasks[0], id: 't5', title: 'Unassigned', assigned_to: null };
    eventService.createTask.mockResolvedValue(unassignedTask);

    await useEventStore.getState().createTask({ event_id: 'e1', title: 'Unassigned' });

    expect(notificationService.notifyTaskAssignment).not.toHaveBeenCalled();
  });
});
