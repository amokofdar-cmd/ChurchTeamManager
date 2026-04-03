import type { Task, Skill, TaskAssignment } from '../types/database';

/**
 * Given a user who just completed a task, suggest the next unfinished task
 * they have skills for. Returns null if no suitable task found.
 */
export function suggestNextTask(
  userId: string,
  allTasks: Task[],
  userSkills: Skill[],
  assignments: TaskAssignment[]
): Task | null {
  const userSkillNames = new Set(userSkills.map((s) => s.skill_name.toLowerCase()));
  const userAssignedTaskIds = new Set(
    assignments.filter((a) => a.user_id === userId).map((a) => a.task_id)
  );

  // Find incomplete tasks the user isn't already assigned to
  const candidates = allTasks.filter((task) => {
    if (task.status === 'completed' || task.status === 'skipped') return false;
    if (userAssignedTaskIds.has(task.id)) return false;
    return true;
  });

  // Prioritize tasks matching user's skills
  const skillMatch = candidates.find(
    (task) => task.required_skill && userSkillNames.has(task.required_skill.toLowerCase())
  );
  if (skillMatch) return skillMatch;

  // Fall back to any unassigned task
  const unassigned = candidates.find((task) => !task.assigned_to);
  if (unassigned) return unassigned;

  // Fall back to any remaining task
  return candidates[0] ?? null;
}
