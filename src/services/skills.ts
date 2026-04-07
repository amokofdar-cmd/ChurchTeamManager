import { supabase } from './supabase';
import type { Skill, SkillCatalogItem, SkillCatalogUpdate, Proficiency, Profile, Task, FailoverSuggestion, SinglePointOfFailure, SkillCategory } from '../types/database';

// Skill Catalog
export async function getSkillCatalog(): Promise<SkillCatalogItem[]> {
  const { data, error } = await supabase
    .from('skill_catalog')
    .select('*')
    .eq('is_archived', false)
    .order('category, name');

  if (error) throw error;
  return (data ?? []) as SkillCatalogItem[];
}

export async function getFullCatalog(): Promise<SkillCatalogItem[]> {
  const { data, error } = await supabase
    .from('skill_catalog')
    .select('*')
    .order('category, name');

  if (error) throw error;
  return (data ?? []) as SkillCatalogItem[];
}

export async function addSkillToCatalog(name: string, category: SkillCategory, description?: string, estimatedDuration?: number | null): Promise<SkillCatalogItem> {
  const { data, error } = await supabase
    .from('skill_catalog')
    .insert({ name, category, description: description ?? null, estimated_duration: estimatedDuration ?? null })
    .select()
    .single();

  if (error) throw error;
  return data as SkillCatalogItem;
}

export async function updateCatalogItem(id: string, updates: SkillCatalogUpdate): Promise<SkillCatalogItem> {
  const { data, error } = await supabase
    .from('skill_catalog')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as SkillCatalogItem;
}

export async function archiveCatalogItem(id: string): Promise<void> {
  await updateCatalogItem(id, { is_archived: true });
}

// Member Skills
export async function getMemberSkills(userId: string): Promise<Skill[]> {
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .eq('user_id', userId)
    .order('skill_name');

  if (error) throw error;
  return (data ?? []) as Skill[];
}

export async function getAllSkills(): Promise<Skill[]> {
  const { data, error } = await supabase
    .from('skills')
    .select('*, user:profiles!user_id(*)')
    .order('skill_name');

  if (error) throw error;
  return (data ?? []) as Skill[];
}

export async function addSkill(userId: string, skillName: string, proficiency: Proficiency): Promise<Skill> {
  const { data, error } = await supabase
    .from('skills')
    .insert({ user_id: userId, skill_name: skillName, proficiency })
    .select()
    .single();

  if (error) throw error;
  return data as Skill;
}

export async function updateSkillProficiency(skillId: string, proficiency: Proficiency): Promise<Skill> {
  const { data, error } = await supabase
    .from('skills')
    .update({ proficiency })
    .eq('id', skillId)
    .select()
    .single();

  if (error) throw error;
  return data as Skill;
}

export async function verifySkill(skillId: string, verifiedBy: string): Promise<Skill> {
  const { data, error } = await supabase
    .from('skills')
    .update({ verified_by: verifiedBy, verified_at: new Date().toISOString() })
    .eq('id', skillId)
    .select()
    .single();

  if (error) throw error;
  return data as Skill;
}

export async function removeSkill(skillId: string): Promise<void> {
  const { error } = await supabase
    .from('skills')
    .delete()
    .eq('id', skillId);

  if (error) throw error;
}

// Failover Logic (runs client-side with pre-fetched data)
export function computeFailover(
  tasks: Task[],
  clockedInUserIds: string[],
  allSkills: Skill[],
  allProfiles: Profile[]
): FailoverSuggestion[] {
  const suggestions: FailoverSuggestion[] = [];

  for (const task of tasks) {
    if (task.status === 'completed' || task.status === 'skipped') continue;
    if (!task.assigned_to) continue;
    if (clockedInUserIds.includes(task.assigned_to)) continue;

    const missingUser = allProfiles.find((p) => p.id === task.assigned_to);
    if (!missingUser) continue;

    const requiredSkill = task.required_skill;
    const candidates = requiredSkill
      ? allSkills
          .filter((s) => s.skill_name === requiredSkill && clockedInUserIds.includes(s.user_id) && s.user_id !== task.assigned_to)
          .sort((a, b) => proficiencyRank(b.proficiency) - proficiencyRank(a.proficiency))
          .map((s) => ({
            profile: allProfiles.find((p) => p.id === s.user_id)!,
            skill: s,
          }))
          .filter((c) => c.profile)
      : [];

    suggestions.push({ task, missingUser, candidates });
  }

  return suggestions;
}

// SPOF Detection
export function detectSPOFs(
  allSkills: Skill[],
  catalog: SkillCatalogItem[],
  allProfiles: Profile[]
): SinglePointOfFailure[] {
  const spofs: SinglePointOfFailure[] = [];
  const skillGroups = new Map<string, Skill[]>();

  for (const skill of allSkills) {
    const existing = skillGroups.get(skill.skill_name) ?? [];
    existing.push(skill);
    skillGroups.set(skill.skill_name, existing);
  }

  for (const [skillName, holders] of skillGroups) {
    if (holders.length === 1) {
      const catalogItem = catalog.find((c) => c.name === skillName);
      const soleHolder = allProfiles.find((p) => p.id === holders[0].user_id);
      if (!soleHolder || !catalogItem) continue;

      // Find people with skills in the same category who could cross-train
      const relatedSkillHolders = allSkills
        .filter((s) => {
          const cat = catalog.find((c) => c.name === s.skill_name);
          return cat?.category === catalogItem.category && s.skill_name !== skillName && s.user_id !== soleHolder.id;
        })
        .map((s) => allProfiles.find((p) => p.id === s.user_id)!)
        .filter((p) => p)
        .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i);

      spofs.push({
        skillName,
        category: catalogItem.category,
        soleHolder,
        relatedSkillHolders,
      });
    }
  }

  return spofs;
}

function proficiencyRank(p: Proficiency): number {
  return { beginner: 1, intermediate: 2, expert: 3 }[p];
}
