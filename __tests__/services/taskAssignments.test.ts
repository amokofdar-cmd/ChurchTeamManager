import { assignUserToTask, removeAssignment, startTaskTiming, completeTaskTiming } from '../../src/services/taskAssignments';

const mockUpsert = jest.fn();
const mockDelete = jest.fn();
const mockUpdate = jest.fn();

jest.mock('../../src/services/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockImplementation(() => mockUpsert()),
        }),
      }),
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockImplementation(() => mockDelete()),
        }),
      }),
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockImplementation(() => mockUpdate()),
            }),
          }),
        }),
      }),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

const mockAssignment = {
  id: 'ta1',
  task_id: 't1',
  user_id: 'u1',
  started_at: null,
  completed_at: null,
  created_at: '',
};

describe('TaskAssignments Service', () => {
  beforeEach(() => jest.clearAllMocks());

  it('assignUserToTask upserts assignment', async () => {
    mockUpsert.mockResolvedValue({ data: mockAssignment, error: null });
    const result = await assignUserToTask({ task_id: 't1', user_id: 'u1' });
    expect(result.id).toBe('ta1');
  });

  it('removeAssignment deletes', async () => {
    mockDelete.mockResolvedValue({ error: null });
    await expect(removeAssignment('t1', 'u1')).resolves.not.toThrow();
  });

  it('startTaskTiming sets started_at', async () => {
    const started = { ...mockAssignment, started_at: '2026-04-06T09:00:00Z' };
    mockUpdate.mockResolvedValue({ data: started, error: null });
    const result = await startTaskTiming('t1', 'u1');
    expect(result.started_at).toBeTruthy();
  });

  it('completeTaskTiming sets completed_at', async () => {
    const completed = { ...mockAssignment, completed_at: '2026-04-06T09:30:00Z' };
    mockUpdate.mockResolvedValue({ data: completed, error: null });
    const result = await completeTaskTiming('t1', 'u1');
    expect(result.completed_at).toBeTruthy();
  });

  it('assignUserToTask throws on error', async () => {
    mockUpsert.mockResolvedValue({ data: null, error: new Error('conflict') });
    await expect(assignUserToTask({ task_id: 't1', user_id: 'u1' })).rejects.toThrow('conflict');
  });
});
