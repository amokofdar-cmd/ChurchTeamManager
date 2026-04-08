import { startTask, completeTaskWithTracking } from '../../src/services/liveTaskTracking';
import { startTaskTiming, completeTaskTiming } from '../../src/services/taskAssignments';
import { updateTask } from '../../src/services/events';
import type { Task, TaskAssignment } from '../../src/types/database';

jest.mock('../../src/services/taskAssignments');
jest.mock('../../src/services/events');

const mockSingle = jest.fn();
jest.mock('../../src/services/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: mockSingle,
        }),
      }),
    })),
  },
}));

const mockStartTaskTiming = startTaskTiming as jest.MockedFunction<typeof startTaskTiming>;
const mockCompleteTaskTiming = completeTaskTiming as jest.MockedFunction<typeof completeTaskTiming>;
const mockUpdateTask = updateTask as jest.MockedFunction<typeof updateTask>;

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  event_id: 'event-1',
  title: 'Set up projector',
  description: null,
  assigned_to: 'user-1',
  assigned_user: undefined,
  completed_by: null,
  completed_on_behalf: false,
  status: 'pending',
  proof_photo_url: null,
  depends_on: [],
  sort_order: 0,
  required_skill: null,
  estimated_minutes: null,
  actual_minutes: null,
  execution_mode: 'parallel',
  started_at: null,
  completed_at: null,
  created_at: '2026-04-08T00:00:00Z',
  ...overrides,
});

const makeAssignment = (overrides: Partial<TaskAssignment> = {}): TaskAssignment => ({
  id: 'assign-1',
  task_id: 'task-1',
  user_id: 'user-1',
  started_at: null,
  completed_at: null,
  created_at: '2026-04-08T00:00:00Z',
  ...overrides,
});

describe('liveTaskTracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2026-04-08T10:30:00Z').getTime());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('startTask', () => {
    it('calls startTaskTiming and updateTask with in_progress status and started_at', async () => {
      const pendingTask = makeTask({ status: 'pending' });
      const assignment = makeAssignment({ started_at: '2026-04-08T10:30:00Z' });
      const updatedTask = makeTask({ status: 'in_progress', started_at: '2026-04-08T10:30:00Z' });

      mockSingle.mockResolvedValue({ data: pendingTask, error: null });
      mockStartTaskTiming.mockResolvedValue(assignment);
      mockUpdateTask.mockResolvedValue(updatedTask);

      const result = await startTask('task-1', 'user-1');

      expect(mockStartTaskTiming).toHaveBeenCalledWith('task-1', 'user-1');
      expect(mockUpdateTask).toHaveBeenCalledWith('task-1', expect.objectContaining({
        status: 'in_progress',
        started_at: expect.any(String),
      }));
      expect(result.task.status).toBe('in_progress');
      expect(result.assignment).toBe(assignment);
    });

    it('throws if task is already completed', async () => {
      const completedTask = makeTask({ id: 'task-1', status: 'completed' });
      mockSingle.mockResolvedValue({ data: completedTask, error: null });

      await expect(startTask('task-1', 'user-1')).rejects.toThrow(
        'Cannot start a task that is already completed'
      );
      expect(mockStartTaskTiming).not.toHaveBeenCalled();
    });
  });

  describe('completeTaskWithTracking', () => {
    it('calls completeTaskTiming and updateTask with completed status, completed_at, and actual_minutes', async () => {
      const startedAt = '2026-04-08T10:00:00Z';
      const inProgressTask = makeTask({ id: 'task-1', status: 'in_progress', started_at: startedAt });
      const completedAssignment = makeAssignment({ completed_at: '2026-04-08T10:30:00Z' });
      const completedTask = makeTask({
        status: 'completed',
        started_at: startedAt,
        completed_at: '2026-04-08T10:30:00Z',
        actual_minutes: 30,
      });

      mockSingle.mockResolvedValue({ data: inProgressTask, error: null });
      mockCompleteTaskTiming.mockResolvedValue(completedAssignment);
      mockUpdateTask.mockResolvedValue(completedTask);

      const result = await completeTaskWithTracking('task-1', 'user-1');

      expect(mockCompleteTaskTiming).toHaveBeenCalledWith('task-1', 'user-1');
      expect(mockUpdateTask).toHaveBeenCalledWith('task-1', expect.objectContaining({
        status: 'completed',
        completed_at: expect.any(String),
        actual_minutes: 30,
        completed_by: 'user-1',
      }));
      expect(result.actualMinutes).toBe(30);
      expect(result.task.status).toBe('completed');
    });

    it('calculates actual_minutes correctly (30 min difference)', async () => {
      const startedAt = '2026-04-08T10:00:00Z'; // 30 min before Date.now()
      const inProgressTask = makeTask({ id: 'task-1', status: 'in_progress', started_at: startedAt });
      const completedTask = makeTask({
        status: 'completed',
        started_at: startedAt,
        completed_at: '2026-04-08T10:30:00Z',
        actual_minutes: 30,
      });

      mockSingle.mockResolvedValue({ data: inProgressTask, error: null });
      mockCompleteTaskTiming.mockResolvedValue(makeAssignment({ completed_at: '2026-04-08T10:30:00Z' }));
      mockUpdateTask.mockResolvedValue(completedTask);

      const result = await completeTaskWithTracking('task-1', 'user-1');

      expect(result.actualMinutes).toBe(30);
    });

    it('throws if task was never started (no started_at)', async () => {
      const pendingTask = makeTask({ id: 'task-1', status: 'pending', started_at: null });
      mockSingle.mockResolvedValue({ data: pendingTask, error: null });

      await expect(completeTaskWithTracking('task-1', 'user-1')).rejects.toThrow(
        'Cannot complete a task that was never started'
      );
      expect(mockCompleteTaskTiming).not.toHaveBeenCalled();
    });
  });
});
