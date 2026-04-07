import { matchCapabilities } from '../../src/services/capabilityMatcher';
import type { Skill, Profile } from '../../src/types/database';

// Pure function tests — no Supabase needed

const profiles: Profile[] = [
  {
    id: 'u1',
    full_name: 'Alice',
    role: 'admin',
    is_active: true,
    avatar_url: null,
    phone: null,
    push_token: null,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'u2',
    full_name: 'Bob',
    role: 'member',
    is_active: true,
    avatar_url: null,
    phone: null,
    push_token: null,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'u3',
    full_name: 'Charlie',
    role: 'member',
    is_active: true,
    avatar_url: null,
    phone: null,
    push_token: null,
    created_at: '',
    updated_at: '',
  },
];

const skills: Skill[] = [
  {
    id: 's1',
    user_id: 'u1',
    skill_name: 'Sound Board',
    proficiency: 'expert',
    verified_by: null,
    verified_at: null,
    created_at: '',
  },
  {
    id: 's2',
    user_id: 'u2',
    skill_name: 'Sound Board',
    proficiency: 'intermediate',
    verified_by: null,
    verified_at: null,
    created_at: '',
  },
  {
    id: 's3',
    user_id: 'u3',
    skill_name: 'Lighting',
    proficiency: 'beginner',
    verified_by: null,
    verified_at: null,
    created_at: '',
  },
];

describe('matchCapabilities', () => {
  it('ranks candidates by proficiency (expert first)', () => {
    const result = matchCapabilities(
      ['Sound Board'],
      ['u1', 'u2', 'u3'],
      skills,
      profiles
    );

    expect(result.matches).toHaveLength(1);
    const soundMatch = result.matches[0];
    expect(soundMatch.taskName).toBe('Sound Board');
    expect(soundMatch.candidates).toHaveLength(2);
    // Expert should come first
    expect(soundMatch.candidates[0].proficiency).toBe('expert');
    expect(soundMatch.candidates[0].userId).toBe('u1');
    expect(soundMatch.candidates[0].proficiencyRank).toBe(3);
    // Intermediate second
    expect(soundMatch.candidates[1].proficiency).toBe('intermediate');
    expect(soundMatch.candidates[1].proficiencyRank).toBe(2);
    expect(soundMatch.isGap).toBe(false);
  });

  it('flags task as skill gap when no member can do it', () => {
    const result = matchCapabilities(
      ['Livestream'],
      ['u1', 'u2', 'u3'],
      skills,
      profiles
    );

    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].isGap).toBe(true);
    expect(result.matches[0].candidates).toHaveLength(0);
    expect(result.gaps).toHaveLength(1);
    expect(result.gaps[0].taskName).toBe('Livestream');
    expect(result.coverage).toBe(0);
  });

  it('flags all tasks as gaps when no available members', () => {
    const result = matchCapabilities(
      ['Sound Board', 'Lighting'],
      [], // no available members
      skills,
      profiles
    );

    expect(result.gaps).toHaveLength(2);
    expect(result.coverage).toBe(0);
    expect(result.matches.every((m) => m.isGap)).toBe(true);
  });

  it('allows a member with multiple skills to appear in multiple task matches', () => {
    const extendedSkills: Skill[] = [
      ...skills,
      {
        id: 's4',
        user_id: 'u1',
        skill_name: 'Lighting',
        proficiency: 'expert',
        verified_by: null,
        verified_at: null,
        created_at: '',
      },
    ];

    const result = matchCapabilities(
      ['Sound Board', 'Lighting'],
      ['u1', 'u2', 'u3'],
      extendedSkills,
      profiles
    );

    const soundCandidates = result.matches.find((m) => m.taskName === 'Sound Board')?.candidates ?? [];
    const lightingCandidates = result.matches.find((m) => m.taskName === 'Lighting')?.candidates ?? [];

    // u1 should appear in both
    expect(soundCandidates.some((c) => c.userId === 'u1')).toBe(true);
    expect(lightingCandidates.some((c) => c.userId === 'u1')).toBe(true);
  });

  it('returns all available members as candidates when task has no required skill (null)', () => {
    const result = matchCapabilities(
      [null as unknown as string], // null skill = any member
      ['u1', 'u2', 'u3'],
      skills,
      profiles
    );

    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].candidates).toHaveLength(3);
    expect(result.matches[0].isGap).toBe(false);
  });

  it('computes coverage percentage correctly', () => {
    // Sound Board has candidates, Livestream does not
    const result = matchCapabilities(
      ['Sound Board', 'Livestream'],
      ['u1', 'u2', 'u3'],
      skills,
      profiles
    );

    // 1 out of 2 tasks has candidates = 50%
    expect(result.coverage).toBe(50);
    expect(result.gaps).toHaveLength(1);
  });

  it('only considers members in availableMemberIds, not all members', () => {
    // u1 (expert) is NOT in availableMemberIds
    const result = matchCapabilities(
      ['Sound Board'],
      ['u2', 'u3'], // only Bob and Charlie available
      skills,
      profiles
    );

    const soundMatch = result.matches[0];
    // u1 should not appear even though they have expert Sound Board skill
    expect(soundMatch.candidates.some((c) => c.userId === 'u1')).toBe(false);
    expect(soundMatch.candidates).toHaveLength(1);
    expect(soundMatch.candidates[0].userId).toBe('u2');
  });
});
