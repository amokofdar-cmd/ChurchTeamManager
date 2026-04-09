import {
  suggestAssignments,
  proficiencyScore,
  type CandidateRanking,
  type AssignmentSuggestion,
} from '../../src/services/assignmentEngine';
import type { Task, Skill, Profile, Proficiency, TaskStatus, ExecutionMode } from '../../src/types/database';

// ── Test data helpers ──────────────────────────────────────────────

function makeProfile(overrides: Partial<Profile> & { id: string; full_name: string }): Profile {
  return {
    role: 'member',
    is_active: true,
    avatar_url: null,
    phone: null,
    push_token: null,
    created_at: '',
    updated_at: '',
    ...overrides,
  };
}

function makeSkill(
  overrides: Partial<Skill> & { user_id: string; skill_name: string; proficiency: Proficiency },
): Skill {
  return {
    id: `skill-${overrides.user_id}-${overrides.skill_name}`,
    verified_by: null,
    verified_at: null,
    created_at: '',
    ...overrides,
  };
}

function makeTask(
  overrides: Partial<Task> & { id: string; title: string },
): Task {
  return {
    event_id: 'evt-1',
    description: null,
    assigned_to: null,
    completed_by: null,
    completed_on_behalf: false,
    status: 'pending' as TaskStatus,
    proof_photo_url: null,
    depends_on: [],
    sort_order: 0,
    required_skill: null,
    estimated_minutes: null,
    actual_minutes: null,
    execution_mode: 'parallel' as ExecutionMode,
    started_at: null,
    completed_at: null,
    created_at: '',
    ...overrides,
  };
}

// ── Shared fixtures ────────────────────────────────────────────────

const profiles: Profile[] = [
  makeProfile({ id: 'u1', full_name: 'Alice' }),
  makeProfile({ id: 'u2', full_name: 'Bob' }),
  makeProfile({ id: 'u3', full_name: 'Charlie' }),
  makeProfile({ id: 'u4', full_name: 'Dana' }),
];

// ── Tests ──────────────────────────────────────────────────────────

describe('proficiencyScore', () => {
  it('returns 3 for can_do, 2 for can_help, 0 for cant_do', () => {
    expect(proficiencyScore('can_do')).toBe(3);
    expect(proficiencyScore('can_help')).toBe(2);
    expect(proficiencyScore('cant_do')).toBe(0);
  });
});

describe('suggestAssignments', () => {
  // 1. Expert ranked first
  it('ranks expert highest among candidates with varying proficiency', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Run Sound Board', required_skill: 'Sound Board', sort_order: 0 }),
      makeTask({ id: 't2', title: 'Set up Projector', required_skill: 'Projector', sort_order: 1 }),
      makeTask({ id: 't3', title: 'Mix Livestream', required_skill: 'Livestream', sort_order: 2 }),
    ];
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Sound Board', proficiency: 'can_do' }),
      makeSkill({ user_id: 'u2', skill_name: 'Sound Board', proficiency: 'cant_do' }),
      makeSkill({ user_id: 'u3', skill_name: 'Sound Board', proficiency: 'can_help' }),
      makeSkill({ user_id: 'u1', skill_name: 'Projector', proficiency: 'can_help' }),
      makeSkill({ user_id: 'u4', skill_name: 'Projector', proficiency: 'can_do' }),
      makeSkill({ user_id: 'u2', skill_name: 'Livestream', proficiency: 'cant_do' }),
    ];
    const clockedIn = ['u1', 'u2', 'u3', 'u4'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    // Sound Board: u1 (can_do, score 30) > u3 (can_help, 20). u2 (cant_do) excluded.
    expect(result[0].candidates).toHaveLength(2);
    expect(result[0].candidates[0].userId).toBe('u1');
    expect(result[0].candidates[0].proficiency).toBe('can_do');
    expect(result[0].candidates[0].score).toBeGreaterThan(result[0].candidates[1].score);

    // Projector: u4 (can_do) > u1 (can_help)
    expect(result[1].candidates[0].userId).toBe('u4');

    // Livestream: u2 is cant_do so excluded — skill gap
    expect(result[2].candidates).toHaveLength(0);
    expect(result[2].isSkillGap).toBe(true);
  });

  // 2. Load balancing
  it('ranks less-loaded expert higher than heavily-loaded expert', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Sound Check', required_skill: 'Sound Board' }),
    ];
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Sound Board', proficiency: 'can_do' }),
      makeSkill({ user_id: 'u2', skill_name: 'Sound Board', proficiency: 'can_do' }),
    ];
    const clockedIn = ['u1', 'u2'];
    // u1 already has 2 tasks
    const existing = new Map<string, string[]>([
      ['u1', ['other-t1', 'other-t2']],
    ]);

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    // u1 score: 3*10 - 2*3 = 24, u2 score: 3*10 - 0*3 = 30
    expect(result[0].topPick?.userId).toBe('u2');
    expect(result[0].candidates[0].userId).toBe('u2');
    expect(result[0].candidates[1].userId).toBe('u1');
  });

  // 3. Skill gap
  it('flags skill gap when no clocked-in member has the required skill', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Run Livestream', required_skill: 'Livestream' }),
    ];
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Sound Board', proficiency: 'can_do' }),
    ];
    const clockedIn = ['u1', 'u2'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    expect(result[0].isSkillGap).toBe(true);
    expect(result[0].candidates).toHaveLength(0);
    expect(result[0].topPick).toBeNull();
  });

  // 4. Sequential ordering — Task B depends on Task A (incomplete)
  it('excludes from Task B the person assigned to incomplete predecessor Task A', () => {
    const taskA = makeTask({
      id: 'tA',
      title: 'Set up cables',
      required_skill: 'Setup',
      status: 'pending',
      assigned_to: 'u1',
      execution_mode: 'sequential',
      sort_order: 0,
    });
    const taskB = makeTask({
      id: 'tB',
      title: 'Test cables',
      required_skill: 'Setup',
      depends_on: ['tA'],
      execution_mode: 'sequential',
      sort_order: 1,
    });
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Setup', proficiency: 'can_do' }),
      makeSkill({ user_id: 'u2', skill_name: 'Setup', proficiency: 'can_help' }),
    ];
    const clockedIn = ['u1', 'u2'];
    const existing = new Map<string, string[]>([
      ['u1', ['tA']],
    ]);

    const result = suggestAssignments([taskA, taskB], clockedIn, skills, profiles, existing);

    // Task B should not include u1 (assigned to incomplete dependency tA)
    const taskBResult = result.find((s) => s.task.id === 'tB');
    expect(taskBResult).toBeDefined();
    const taskBUserIds = taskBResult!.candidates.map((c) => c.userId);
    expect(taskBUserIds).not.toContain('u1');
    expect(taskBUserIds).toContain('u2');
  });

  // 5. Parallel tasks — no ordering constraint
  it('suggests candidates independently for parallel tasks', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Sound', required_skill: 'Sound Board', execution_mode: 'parallel', sort_order: 0 }),
      makeTask({ id: 't2', title: 'Lights', required_skill: 'Lighting', execution_mode: 'parallel', sort_order: 1 }),
    ];
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Sound Board', proficiency: 'can_do' }),
      makeSkill({ user_id: 'u1', skill_name: 'Lighting', proficiency: 'can_help' }),
      makeSkill({ user_id: 'u2', skill_name: 'Lighting', proficiency: 'can_do' }),
    ];
    const clockedIn = ['u1', 'u2'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    // Both tasks get suggestions independently — u1 can appear in both
    expect(result[0].candidates.map((c) => c.userId)).toContain('u1');
    expect(result[1].candidates.map((c) => c.userId)).toContain('u1');
    expect(result[1].candidates.map((c) => c.userId)).toContain('u2');
  });

  // 6. No required_skill — all clocked-in members are candidates
  it('includes all clocked-in members when task has no required skill', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'General setup', required_skill: null }),
    ];
    const skills: Skill[] = [];
    const clockedIn = ['u1', 'u2', 'u3'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    expect(result[0].candidates).toHaveLength(3);
    expect(result[0].isSkillGap).toBe(false);
    // Base score 10 for everyone with 0 load
    result[0].candidates.forEach((c) => {
      expect(c.score).toBe(10);
    });
  });

  // 7. Empty clocked-in list — all tasks become skill gaps
  it('treats all tasks as skill gaps when no one is clocked in', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Sound', required_skill: 'Sound Board' }),
      makeTask({ id: 't2', title: 'General', required_skill: null }),
    ];
    const skills: Skill[] = [
      makeSkill({ user_id: 'u1', skill_name: 'Sound Board', proficiency: 'can_do' }),
    ];
    const clockedIn: string[] = [];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    expect(result[0].isSkillGap).toBe(true);
    expect(result[0].candidates).toHaveLength(0);
    expect(result[1].isSkillGap).toBe(true);
    expect(result[1].candidates).toHaveLength(0);
  });

  // 8. Already-assigned tasks skipped — completed/skipped excluded
  it('excludes completed and skipped tasks from suggestions', () => {
    const tasks = [
      makeTask({ id: 't1', title: 'Done task', required_skill: null, status: 'completed' }),
      makeTask({ id: 't2', title: 'Skipped task', required_skill: null, status: 'skipped' }),
      makeTask({ id: 't3', title: 'Pending task', required_skill: null, status: 'pending' }),
      makeTask({ id: 't4', title: 'In progress', required_skill: null, status: 'in_progress' }),
    ];
    const skills: Skill[] = [];
    const clockedIn = ['u1'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);

    // Only pending and in_progress tasks should appear
    expect(result).toHaveLength(2);
    expect(result.map((s) => s.task.id)).toEqual(['t3', 't4']);
  });

  // Additional: results sorted by sort_order
  it('returns suggestions sorted by task sort_order', () => {
    const tasks = [
      makeTask({ id: 't3', title: 'Third', required_skill: null, sort_order: 3 }),
      makeTask({ id: 't1', title: 'First', required_skill: null, sort_order: 1 }),
      makeTask({ id: 't2', title: 'Second', required_skill: null, sort_order: 2 }),
    ];
    const clockedIn = ['u1'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, [], profiles, existing);

    expect(result[0].task.id).toBe('t1');
    expect(result[1].task.id).toBe('t2');
    expect(result[2].task.id).toBe('t3');
  });
});
