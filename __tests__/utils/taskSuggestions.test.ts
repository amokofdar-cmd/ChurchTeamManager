import { suggestNextTask } from '../../src/utils/taskSuggestions';
import type { Task, Skill, TaskAssignment } from '../../src/types/database';

const makeTask = (overrides: Partial<Task>): Task => ({
  id: 't1', event_id: 'e1', title: 'Task', description: null,
  assigned_to: null, completed_by: null, completed_on_behalf: false,
  status: 'pending', proof_photo_url: null, depends_on: [],
  sort_order: 0, required_skill: null, estimated_minutes: null,
  actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '',
  ...overrides,
});

const makeSkill = (name: string): Skill => ({
  id: 's1', user_id: 'u1', skill_name: name, proficiency: 'intermediate',
  verified_by: null, verified_at: null, created_at: '',
});

describe('suggestNextTask', () => {
  it('suggests task matching user skill', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Projector', status: 'pending' }),
      makeTask({ id: 't2', required_skill: 'Sound Board', status: 'pending' }),
    ];
    const skills = [makeSkill('Sound Board')];
    const result = suggestNextTask('u1', tasks, skills, []);
    expect(result?.id).toBe('t2');
  });

  it('skips completed and assigned tasks', () => {
    const tasks = [
      makeTask({ id: 't1', status: 'completed' }),
      makeTask({ id: 't2', status: 'pending' }),
    ];
    const assignments: TaskAssignment[] = [
      { id: 'a1', task_id: 't2', user_id: 'u1', started_at: null, completed_at: null, created_at: '' },
    ];
    const result = suggestNextTask('u1', tasks, [], assignments);
    expect(result).toBeNull();
  });

  it('falls back to unassigned task when no skill match', () => {
    const tasks = [
      makeTask({ id: 't1', assigned_to: 'u2', status: 'pending' }),
      makeTask({ id: 't2', assigned_to: null, status: 'pending' }),
    ];
    const result = suggestNextTask('u1', tasks, [], []);
    expect(result?.id).toBe('t2');
  });

  it('returns null when all tasks are done', () => {
    const tasks = [makeTask({ id: 't1', status: 'completed' })];
    const result = suggestNextTask('u1', tasks, [], []);
    expect(result).toBeNull();
  });
});
