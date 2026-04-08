import { computeFailover, detectSPOFs } from '../../src/services/skills';
import type { Task, Skill, Profile, SkillCatalogItem } from '../../src/types/database';

jest.mock('../../src/services/supabase', () => ({
  supabase: {},
}));

const profiles: Profile[] = [
  { id: 'u1', full_name: 'Alice', role: 'admin', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
  { id: 'u2', full_name: 'Bob', role: 'member', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
  { id: 'u3', full_name: 'Charlie', role: 'member', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
];

const skills: Skill[] = [
  { id: 's1', user_id: 'u1', skill_name: 'Sound Board', proficiency: 'expert', verified_by: null, verified_at: null, created_at: '' },
  { id: 's2', user_id: 'u2', skill_name: 'Sound Board', proficiency: 'intermediate', verified_by: null, verified_at: null, created_at: '' },
  { id: 's3', user_id: 'u3', skill_name: 'Projector', proficiency: 'expert', verified_by: null, verified_at: null, created_at: '' },
  { id: 's4', user_id: 'u1', skill_name: 'Projector', proficiency: 'beginner', verified_by: null, verified_at: null, created_at: '' },
  { id: 's5', user_id: 'u1', skill_name: 'Livestream', proficiency: 'expert', verified_by: null, verified_at: null, created_at: '' },
];

const catalog: SkillCatalogItem[] = [
  { id: 'c1', name: 'Sound Board', category: 'Audio', description: null, estimated_duration: null, is_archived: false, created_at: '' },
  { id: 'c2', name: 'Projector', category: 'Visual', description: null, estimated_duration: null, is_archived: false, created_at: '' },
  { id: 'c3', name: 'Livestream', category: 'Visual', description: null, estimated_duration: null, is_archived: false, created_at: '' },
];

describe('computeFailover', () => {
  const tasks: Task[] = [
    {
      id: 't1', event_id: 'e1', title: 'Run sound', description: null,
      assigned_to: 'u1', completed_by: null, completed_on_behalf: false,
      status: 'pending', proof_photo_url: null, depends_on: [],
      sort_order: 0, required_skill: 'Sound Board', estimated_minutes: null,
      actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '',
    },
    {
      id: 't2', event_id: 'e1', title: 'Run projector', description: null,
      assigned_to: 'u3', completed_by: null, completed_on_behalf: false,
      status: 'pending', proof_photo_url: null, depends_on: [],
      sort_order: 1, required_skill: 'Projector', estimated_minutes: null,
      actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '',
    },
  ];

  it('returns suggestions when assigned user is absent', () => {
    // u1 is absent, u2 and u3 are clocked in
    const suggestions = computeFailover(tasks, ['u2', 'u3'], skills, profiles);

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].missingUser.id).toBe('u1');
    expect(suggestions[0].task.title).toBe('Run sound');
    expect(suggestions[0].candidates).toHaveLength(1);
    expect(suggestions[0].candidates[0].profile.id).toBe('u2');
  });

  it('returns empty when all assigned users are present', () => {
    const suggestions = computeFailover(tasks, ['u1', 'u2', 'u3'], skills, profiles);
    expect(suggestions).toHaveLength(0);
  });

  it('ranks candidates by proficiency (expert first)', () => {
    // Add an expert-level sound user
    const extendedSkills = [
      ...skills,
      { id: 's6', user_id: 'u3', skill_name: 'Sound Board', proficiency: 'expert' as const, verified_by: null, verified_at: null, created_at: '' },
    ];
    const suggestions = computeFailover(tasks, ['u2', 'u3'], extendedSkills, profiles);

    expect(suggestions[0].candidates[0].skill.proficiency).toBe('expert');
    expect(suggestions[0].candidates[0].profile.id).toBe('u3');
  });

  it('skips completed tasks', () => {
    const completedTasks = tasks.map((t) => ({ ...t, status: 'completed' as const }));
    const suggestions = computeFailover(completedTasks, ['u2', 'u3'], skills, profiles);
    expect(suggestions).toHaveLength(0);
  });
});

describe('detectSPOFs', () => {
  it('detects skills held by only one person', () => {
    const spofs = detectSPOFs(skills, catalog, profiles);

    // Livestream is only held by u1
    const livestreamSpof = spofs.find((s) => s.skillName === 'Livestream');
    expect(livestreamSpof).toBeDefined();
    expect(livestreamSpof?.soleHolder.id).toBe('u1');
  });

  it('does not flag skills held by multiple people', () => {
    const spofs = detectSPOFs(skills, catalog, profiles);

    const soundSpof = spofs.find((s) => s.skillName === 'Sound Board');
    expect(soundSpof).toBeUndefined(); // 2 people have Sound Board
  });

  it('includes related skill holders for cross-training', () => {
    const spofs = detectSPOFs(skills, catalog, profiles);
    const livestreamSpof = spofs.find((s) => s.skillName === 'Livestream');

    // u3 has Projector (same Visual category) — should be suggested for cross-training
    expect(livestreamSpof?.relatedSkillHolders.some((p) => p.id === 'u3')).toBe(true);
  });
});
