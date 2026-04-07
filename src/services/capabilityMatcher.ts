import type { Skill, Profile, Proficiency } from '../types/database';

export interface CapabilityMatch {
  taskName: string;
  candidates: Array<{
    userId: string;
    profile: Profile;
    proficiency: Proficiency;
    proficiencyRank: number; // 1=beginner, 2=intermediate, 3=expert
  }>;
  isGap: boolean; // true if no candidates
}

export interface MatchResult {
  matches: CapabilityMatch[];
  gaps: CapabilityMatch[]; // subset where isGap=true
  coverage: number; // percentage of tasks with at least one candidate (0-100)
}

/**
 * Pure function that determines which available members can perform each task.
 * Returns ranked candidates (expert first) and flags skill gaps.
 *
 * @param requiredTaskNames - Skill names required by tasks (null means any member can do it)
 * @param availableMemberIds - User IDs of members present/available for assignment
 * @param allSkills - Full skill list for all members
 * @param allProfiles - Full profile list for all members
 */
export function matchCapabilities(
  requiredTaskNames: Array<string | null>,
  availableMemberIds: string[],
  allSkills: Skill[],
  allProfiles: Profile[]
): MatchResult {
  const matches: CapabilityMatch[] = requiredTaskNames.map((taskName) => {
    let candidates: CapabilityMatch['candidates'];

    if (taskName === null) {
      // No required skill — all available members are candidates
      candidates = availableMemberIds
        .map((userId) => {
          const profile = allProfiles.find((p) => p.id === userId);
          if (!profile) return null;
          return {
            userId,
            profile,
            proficiency: 'beginner' as Proficiency,
            proficiencyRank: 1,
          };
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);
    } else {
      // Find members who have this skill AND are available
      candidates = allSkills
        .filter((s) => s.skill_name === taskName && availableMemberIds.includes(s.user_id))
        .sort((a, b) => proficiencyRank(b.proficiency) - proficiencyRank(a.proficiency))
        .map((s) => {
          const profile = allProfiles.find((p) => p.id === s.user_id);
          if (!profile) return null;
          return {
            userId: s.user_id,
            profile,
            proficiency: s.proficiency,
            proficiencyRank: proficiencyRank(s.proficiency),
          };
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);
    }

    const isGap = candidates.length === 0;
    const resolvedName = taskName ?? '(any skill)';

    return {
      taskName: resolvedName,
      candidates,
      isGap,
    };
  });

  const gaps = matches.filter((m) => m.isGap);
  const tasksWithCandidates = matches.filter((m) => !m.isGap).length;
  const coverage =
    matches.length === 0 ? 100 : Math.round((tasksWithCandidates / matches.length) * 100);

  return { matches, gaps, coverage };
}

function proficiencyRank(p: Proficiency): number {
  return { beginner: 1, intermediate: 2, expert: 3 }[p];
}
