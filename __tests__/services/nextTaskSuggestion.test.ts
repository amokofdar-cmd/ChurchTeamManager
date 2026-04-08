import { suggestNextTask } from '../../src/services/nextTaskSuggestion';
import type { Task, Skill, TaskAssignment } from '../../src/types/database';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  event_id: 'e1',
  title: 'Task',
  description: null,
  assigned_to: null,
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
  created_at: '',
  ...overrides,
});

const makeSkill = (overrides: Partial<Skill> = {}): Skill => ({
  id: 's1',
  user_id: 'u1',
  skill_name: 'Audio',
  proficiency: 'intermediate',
  verified_by: null,
  verified_at: null,
  created_at: '',
  ...overrides,
});

const makeAssignment = (overrides: Partial<TaskAssignment> = {}): TaskAssignment => ({
  id: 'a1',
  task_id: 't1',
  user_id: 'u1',
  started_at: null,
  completed_at: null,
  created_at: '',
  ...overrides,
});

describe('suggestNextTask', () => {
  const memberId = 'u1';

  it('returns highest-proficiency matching task when multiple available', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Audio', sort_order: 0 }),
      makeTask({ id: 't2', required_skill: 'Lighting', sort_order: 1 }),
    ];
    const skills = [
      makeSkill({ skill_name: 'Audio', proficiency: 'beginner' }),
      makeSkill({ skill_name: 'Lighting', proficiency: 'expert' }),
    ];

    const result = suggestNextTask(tasks, skills, memberId, []);

    // Lighting has expert proficiency (rank 3) vs Audio beginner (rank 1)
    expect(result?.id).toBe('t2');
  });

  it('skips tasks whose depends_on tasks are not yet completed', () => {
    const tasks = [
      makeTask({ id: 't1', status: 'pending', sort_order: 0 }),
      makeTask({ id: 't2', depends_on: ['t1'], status: 'pending', sort_order: 1 }),
    ];

    const result = suggestNextTask(tasks, [], memberId, []);

    // t2 depends on t1 which is not completed, so only t1 is eligible
    expect(result?.id).toBe('t1');
  });

  it('skips tasks that are already completed or in_progress', () => {
    const tasks = [
      makeTask({ id: 't1', status: 'completed', sort_order: 0 }),
      makeTask({ id: 't2', status: 'in_progress', sort_order: 1 }),
      makeTask({ id: 't3', status: 'pending', sort_order: 2 }),
    ];

    const result = suggestNextTask(tasks, [], memberId, []);

    expect(result?.id).toBe('t3');
  });

  it('skips tasks the member has no capability for (required_skill not in their skills)', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Video Editing', sort_order: 0 }),
      makeTask({ id: 't2', required_skill: 'Audio', sort_order: 1 }),
    ];
    const skills = [
      makeSkill({ skill_name: 'Audio', proficiency: 'intermediate' }),
    ];

    const result = suggestNextTask(tasks, skills, memberId, []);

    // t1 requires Video Editing which the member doesn't have
    expect(result?.id).toBe('t2');
  });

  it('returns null when no suitable tasks remain', () => {
    const tasks = [
      makeTask({ id: 't1', status: 'completed' }),
      makeTask({ id: 't2', status: 'completed' }),
    ];

    const result = suggestNextTask(tasks, [], memberId, []);

    expect(result).toBeNull();
  });

  it('tasks with no required_skill are eligible for anyone', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Video Editing', sort_order: 0 }),
      makeTask({ id: 't2', required_skill: null, sort_order: 1 }),
    ];
    // Member has no skills at all
    const skills: Skill[] = [];

    const result = suggestNextTask(tasks, skills, memberId, []);

    // t1 requires a skill the member doesn't have, t2 has no requirement
    expect(result?.id).toBe('t2');
  });

  it('among equally-proficient matches, respects sort_order (lower first)', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Audio', sort_order: 5 }),
      makeTask({ id: 't2', required_skill: 'Audio', sort_order: 2 }),
      makeTask({ id: 't3', required_skill: 'Audio', sort_order: 8 }),
    ];
    const skills = [
      makeSkill({ skill_name: 'Audio', proficiency: 'expert' }),
    ];

    const result = suggestNextTask(tasks, skills, memberId, []);

    // All have same proficiency match (expert), so sort_order wins: t2 (2) < t1 (5) < t3 (8)
    expect(result?.id).toBe('t2');
  });
});
