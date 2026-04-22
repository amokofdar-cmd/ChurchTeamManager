/**
 * Tests for the updated proficiency model: can_do | can_help | cant_do
 * RED phase: these tests should fail until implementation is done
 */
import type { Proficiency } from '../types/database';
import { proficiencyScore, suggestAssignments } from '../services/assignmentEngine';

// Helper to create a typed proficiency value without TypeScript errors
function asProficiency(val: string): Proficiency {
  return val as Proficiency;
}

describe('Proficiency type — can_do / can_help / cant_do', () => {
  it('accepts can_do as a valid Proficiency value', () => {
    const p: Proficiency = 'can_do';
    expect(p).toBe('can_do');
  });

  it('accepts can_help as a valid Proficiency value', () => {
    const p: Proficiency = 'can_help';
    expect(p).toBe('can_help');
  });

  it('accepts cant_do as a valid Proficiency value', () => {
    const p: Proficiency = 'cant_do';
    expect(p).toBe('cant_do');
  });
});

describe('proficiencyScore — new model', () => {
  it('returns 3 for can_do', () => {
    expect(proficiencyScore('can_do')).toBe(3);
  });

  it('returns 2 for can_help', () => {
    expect(proficiencyScore('can_help')).toBe(2);
  });

  it('returns 0 for cant_do', () => {
    expect(proficiencyScore('cant_do')).toBe(0);
  });
});

describe('suggestAssignments — cant_do exclusion and can_do priority', () => {
  function makeProfile(id: string, name: string) {
    return {
      id,
      full_name: name,
      role: 'member' as const,
      is_active: true,
      avatar_url: null,
      phone: null,
      push_token: null,
      created_at: '',
      updated_at: '',
    };
  }

  function makeSkill(userId: string, skillName: string, proficiency: Proficiency) {
    return {
      id: `skill-${userId}-${skillName}`,
      user_id: userId,
      skill_name: skillName,
      proficiency,
      verified_by: null,
      verified_at: null,
      created_at: '',
    };
  }

  function makeTask(id: string, title: string, requiredSkill: string | null = null) {
    return {
      id,
      event_id: 'evt-1',
      title,
      description: null,
      assigned_to: null,
      completed_by: null,
      completed_on_behalf: false,
      status: 'pending' as const,
      proof_photo_url: null,
      depends_on: [],
      sort_order: 0,
      required_skill: requiredSkill,
      estimated_minutes: null,
      actual_minutes: null,
      execution_mode: 'parallel' as const,
      started_at: null,
      completed_at: null,
      created_at: '',
    };
  }

  const profiles = [
    makeProfile('u1', 'Alice'),
    makeProfile('u2', 'Bob'),
    makeProfile('u3', 'Charlie'),
  ];

  it('excludes cant_do users from skill task candidates', () => {
    const tasks = [makeTask('t1', 'Run Sound Board', 'Sound Board')];
    const skills = [
      makeSkill('u1', 'Sound Board', 'can_do'),
      makeSkill('u2', 'Sound Board', 'cant_do'),
      makeSkill('u3', 'Sound Board', 'can_help'),
    ];
    const clockedIn = ['u1', 'u2', 'u3'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);
    const userIds = result[0].candidates.map((c) => c.userId);

    expect(userIds).not.toContain('u2'); // cant_do excluded
    expect(userIds).toContain('u1');
    expect(userIds).toContain('u3');
  });

  it('ranks can_do above can_help', () => {
    const tasks = [makeTask('t1', 'Run Sound Board', 'Sound Board')];
    const skills = [
      makeSkill('u1', 'Sound Board', 'can_help'),
      makeSkill('u2', 'Sound Board', 'can_do'),
    ];
    const clockedIn = ['u1', 'u2'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);
    expect(result[0].topPick?.userId).toBe('u2'); // can_do ranked first
    expect(result[0].candidates[0].userId).toBe('u2');
    expect(result[0].candidates[0].score).toBeGreaterThan(result[0].candidates[1].score);
  });

  it('has empty candidates and isSkillGap=true when only cant_do holders are clocked in', () => {
    const tasks = [makeTask('t1', 'Run Sound Board', 'Sound Board')];
    const skills = [makeSkill('u1', 'Sound Board', 'cant_do')];
    const clockedIn = ['u1'];
    const existing = new Map<string, string[]>();

    const result = suggestAssignments(tasks, clockedIn, skills, profiles, existing);
    expect(result[0].candidates).toHaveLength(0);
    expect(result[0].isSkillGap).toBe(true);
  });
});
