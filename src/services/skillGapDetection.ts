import type { Task, Skill } from '../types/database';

export interface SkillGap {
  task: Task;
  requiredSkill: string;
}

/**
 * Detects tasks that have no capable clocked-in members.
 *
 * Pure function -- no side effects or Supabase calls.
 *
 * Algorithm:
 * 1. Filter to pending/in_progress tasks with a required_skill
 * 2. For each, check if ANY clocked-in user has the matching skill
 * 3. If none do, flag it as a gap
 */
export function detectSkillGaps(
  eventTasks: Task[],
  clockedInUserIds: string[],
  allSkills: Skill[]
): SkillGap[] {
  const gaps: SkillGap[] = [];

  // Only check tasks that are still actionable
  const activeTasks = eventTasks.filter(
    (t) =>
      (t.status === 'pending' || t.status === 'in_progress') &&
      t.required_skill != null &&
      t.required_skill !== ''
  );

  // Build a set of skills held by clocked-in users for fast lookup
  const clockedInSkills = new Set<string>();
  for (const skill of allSkills) {
    if (clockedInUserIds.includes(skill.user_id)) {
      clockedInSkills.add(skill.skill_name);
    }
  }

  for (const task of activeTasks) {
    if (!clockedInSkills.has(task.required_skill!)) {
      gaps.push({
        task,
        requiredSkill: task.required_skill!,
      });
    }
  }

  return gaps;
}
