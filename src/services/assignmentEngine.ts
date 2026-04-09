import type { Task, Skill, Profile, Proficiency } from '../types/database';

export interface CandidateRanking {
  userId: string;
  profile: Profile;
  proficiency: Proficiency;
  currentLoad: number;
  score: number;
}

export interface AssignmentSuggestion {
  task: Task;
  candidates: CandidateRanking[];
  topPick: CandidateRanking | null;
  isSkillGap: boolean;
}

export function proficiencyScore(p: Proficiency): number {
  return { can_do: 3, can_help: 2, cant_do: 0 }[p];
}

/**
 * Pure-function smart assignment engine.
 *
 * Takes event tasks, clocked-in user IDs, skills, profiles, and existing
 * assignments, then returns ranked suggestions for each unfinished task.
 *
 * Scoring: proficiencyScore(skill) * 10 - currentLoad * 3
 * For null-skill tasks: base score 10 - currentLoad * 3
 *
 * No Supabase calls — all data passed as arguments.
 */
export function suggestAssignments(
  tasks: Task[],
  clockedInUserIds: string[],
  allSkills: Skill[],
  allProfiles: Profile[],
  existingAssignments: Map<string, string[]>,
): AssignmentSuggestion[] {
  // Build lookup maps
  const profileMap = new Map<string, Profile>();
  for (const p of allProfiles) {
    profileMap.set(p.id, p);
  }

  // Build skill lookup: userId -> skillName -> Skill
  const skillMap = new Map<string, Map<string, Skill>>();
  for (const s of allSkills) {
    if (!skillMap.has(s.user_id)) {
      skillMap.set(s.user_id, new Map());
    }
    skillMap.get(s.user_id)!.set(s.skill_name, s);
  }

  // Build task lookup for dependency checking
  const taskMap = new Map<string, Task>();
  for (const t of tasks) {
    taskMap.set(t.id, t);
  }

  // Clocked-in set for fast lookup
  const clockedInSet = new Set(clockedInUserIds);

  // Load: count of existing task assignments per user
  const loadMap = new Map<string, number>();
  for (const [userId, taskIds] of existingAssignments) {
    loadMap.set(userId, taskIds.length);
  }

  // 1. Filter: skip completed/skipped tasks
  const actionableTasks = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'skipped',
  );

  // 2. Build suggestions for each task
  const suggestions: AssignmentSuggestion[] = actionableTasks.map((task) => {
    // Find users assigned to incomplete dependency tasks (for sequential exclusion)
    const excludedUserIds = new Set<string>();
    if (task.execution_mode === 'sequential' && task.depends_on.length > 0) {
      for (const depId of task.depends_on) {
        const depTask = taskMap.get(depId);
        if (depTask && depTask.status !== 'completed') {
          // Exclude anyone assigned to the incomplete dependency
          if (depTask.assigned_to) {
            excludedUserIds.add(depTask.assigned_to);
          }
        }
      }
    }

    // Find candidates from clocked-in users
    const candidates: CandidateRanking[] = [];

    for (const userId of clockedInUserIds) {
      // Skip excluded users (sequential dependency)
      if (excludedUserIds.has(userId)) continue;

      const profile = profileMap.get(userId);
      if (!profile) continue;

      const currentLoad = loadMap.get(userId) ?? 0;

      if (task.required_skill === null) {
        // No skill required — all clocked-in members are candidates
        const score = 10 - currentLoad * 3;
        candidates.push({
          userId,
          profile,
          proficiency: 'can_help', // default for no-skill tasks
          currentLoad,
          score,
        });
      } else {
        // Check if user has the required skill and is not cant_do
        const userSkills = skillMap.get(userId);
        const matchingSkill = userSkills?.get(task.required_skill);
        if (matchingSkill && matchingSkill.proficiency !== 'cant_do') {
          const score =
            proficiencyScore(matchingSkill.proficiency) * 10 - currentLoad * 3;
          candidates.push({
            userId,
            profile,
            proficiency: matchingSkill.proficiency,
            currentLoad,
            score,
          });
        }
      }
    }

    // Sort descending by score
    candidates.sort((a, b) => b.score - a.score);

    const isSkillGap = candidates.length === 0;
    const topPick = candidates.length > 0 ? candidates[0] : null;

    return {
      task,
      candidates,
      topPick,
      isSkillGap,
    };
  });

  // 4. Sort by task.sort_order
  suggestions.sort((a, b) => a.task.sort_order - b.task.sort_order);

  return suggestions;
}
