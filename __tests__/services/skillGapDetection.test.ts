import { detectSkillGaps } from '../../src/services/skillGapDetection';
import type { Task, Skill } from '../../src/types/database';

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

describe('detectSkillGaps', () => {
  it('returns empty array when all tasks have at least one capable clocked-in member', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Audio', status: 'pending' }),
      makeTask({ id: 't2', required_skill: 'Lighting', status: 'in_progress' }),
    ];
    const clockedInUserIds = ['u1', 'u2'];
    const allSkills = [
      makeSkill({ id: 's1', user_id: 'u1', skill_name: 'Audio' }),
      makeSkill({ id: 's2', user_id: 'u2', skill_name: 'Lighting' }),
    ];

    const gaps = detectSkillGaps(tasks, clockedInUserIds, allSkills);

    expect(gaps).toEqual([]);
  });

  it('returns task when required_skill has zero clocked-in members with that skill', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Mix Audio', required_skill: 'Audio', status: 'pending' }),
    ];
    const clockedInUserIds = ['u2']; // u2 is clocked in but has no Audio skill
    const allSkills = [
      makeSkill({ id: 's1', user_id: 'u1', skill_name: 'Audio' }), // u1 not clocked in
      makeSkill({ id: 's2', user_id: 'u2', skill_name: 'Lighting' }),
    ];

    const gaps = detectSkillGaps(tasks, clockedInUserIds, allSkills);

    expect(gaps).toHaveLength(1);
    expect(gaps[0].task.id).toBe('t1');
    expect(gaps[0].requiredSkill).toBe('Audio');
  });

  it('ignores completed/skipped tasks (only checks pending/in_progress)', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Audio', status: 'completed' }),
      makeTask({ id: 't2', required_skill: 'Lighting', status: 'skipped' }),
    ];
    const clockedInUserIds: string[] = []; // no one clocked in
    const allSkills: Skill[] = [];

    const gaps = detectSkillGaps(tasks, clockedInUserIds, allSkills);

    expect(gaps).toEqual([]);
  });

  it('tasks with no required_skill are never flagged as gaps', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: null, status: 'pending' }),
      makeTask({ id: 't2', required_skill: undefined as unknown as null, status: 'pending' }),
    ];
    const clockedInUserIds: string[] = [];
    const allSkills: Skill[] = [];

    const gaps = detectSkillGaps(tasks, clockedInUserIds, allSkills);

    expect(gaps).toEqual([]);
  });

  it('returns multiple gap tasks when multiple are uncoverable', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Mix Audio', required_skill: 'Audio', status: 'pending' }),
      makeTask({ id: 't2', title: 'Run Camera', required_skill: 'Video', status: 'in_progress' }),
      makeTask({ id: 't3', title: 'Set Lights', required_skill: 'Lighting', status: 'pending' }),
    ];
    const clockedInUserIds = ['u1'];
    const allSkills = [
      makeSkill({ id: 's1', user_id: 'u1', skill_name: 'Lighting' }), // only covers t3
    ];

    const gaps = detectSkillGaps(tasks, clockedInUserIds, allSkills);

    expect(gaps).toHaveLength(2);
    const gapTaskIds = gaps.map((g) => g.task.id);
    expect(gapTaskIds).toContain('t1');
    expect(gapTaskIds).toContain('t2');
  });
});
