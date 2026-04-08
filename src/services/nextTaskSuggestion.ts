import type { Task, Skill, TaskAssignment, Proficiency } from '../types/database';

const proficiencyRank: Record<Proficiency, number> = {
  beginner: 1,
  intermediate: 2,
  expert: 3,
};

/**
 * Pure function to suggest the next best task for a member based on:
 * 1. Task status (only 'pending' tasks are candidates)
 * 2. Dependency ordering (depends_on tasks must be completed)
 * 3. Member capabilities (required_skill must match member's skills)
 * 4. Proficiency ranking (higher proficiency match = higher priority)
 * 5. Sort order (lower sort_order = higher priority among equal proficiency)
 *
 * Returns null if no suitable tasks remain.
 */
export function suggestNextTask(
  allTasks: Task[],
  memberSkills: Skill[],
  memberId: string,
  assignments: TaskAssignment[]
): Task | null {
  // Build a set of completed task IDs for dependency checks
  const completedTaskIds = new Set(
    allTasks
      .filter((t) => t.status === 'completed')
      .map((t) => t.id)
  );

  // Build a skill lookup for the member: skill_name -> proficiency rank
  const memberSkillMap = new Map<string, number>();
  for (const skill of memberSkills) {
    if (skill.user_id === memberId) {
      memberSkillMap.set(skill.skill_name, proficiencyRank[skill.proficiency]);
    }
  }

  // Step 1: Filter to pending tasks only
  const candidates = allTasks.filter((task) => task.status === 'pending');

  // Step 2: Filter out tasks with unmet dependencies
  const withDepsResolved = candidates.filter((task) => {
    if (!task.depends_on || task.depends_on.length === 0) return true;
    return task.depends_on.every((depId) => completedTaskIds.has(depId));
  });

  // Step 3: Filter to tasks matching member capabilities
  const capable = withDepsResolved.filter((task) => {
    if (task.required_skill === null || task.required_skill === undefined) {
      return true; // No skill required — anyone can do it
    }
    return memberSkillMap.has(task.required_skill);
  });

  if (capable.length === 0) return null;

  // Step 4: Sort by proficiency rank descending, then sort_order ascending
  capable.sort((a, b) => {
    const rankA = a.required_skill ? (memberSkillMap.get(a.required_skill) ?? 0) : 0;
    const rankB = b.required_skill ? (memberSkillMap.get(b.required_skill) ?? 0) : 0;

    // Higher proficiency first
    if (rankB !== rankA) return rankB - rankA;

    // Then lower sort_order first
    return a.sort_order - b.sort_order;
  });

  // Step 5: Return first candidate
  return capable[0];
}
