import type { Event, ClockIn, Task, Profile } from '../types/database';
import type {
  PunctualityRecord,
  PunctualityStats,
  PunctualitySummary,
  TaskDurationStats,
  WhoDidWhatEntry,
  WhoDidWhatMember,
  WhoDidWhatEvent,
} from '../types/analyticsV2';

// --- Shared helpers ---

function buildEventMap(events: Event[]): Map<string, Event> {
  const map = new Map<string, Event>();
  for (const e of events) {
    map.set(e.id, e);
  }
  return map;
}

function buildProfileMap(profiles: Profile[]): Map<string, Profile> {
  const map = new Map<string, Profile>();
  for (const p of profiles) {
    map.set(p.id, p);
  }
  return map;
}

function getExpectedTime(event: Event): string {
  // clock_in_time exists on Event type from Phase 10 migration; fall back to starts_at
  return event.clock_in_time ?? event.starts_at;
}

function diffMinutesBetween(actual: string, expected: string): number {
  return (new Date(actual).getTime() - new Date(expected).getTime()) / 60000;
}

// On-time threshold: within 5 minutes (inclusive)
const ON_TIME_THRESHOLD = 5;

// ==========================================
// R13.1 — Clock-In Punctuality
// ==========================================

export function computePunctualityStats(
  events: Event[],
  clockIns: ClockIn[],
  profiles: Profile[]
): PunctualitySummary {
  if (clockIns.length === 0 || events.length === 0) {
    return { overallAvgMinutes: 0, memberStats: [], perEventAvg: [] };
  }

  const eventMap = buildEventMap(events);
  const profileMap = buildProfileMap(profiles);

  // Build all punctuality records
  const allRecords: PunctualityRecord[] = [];
  for (const ci of clockIns) {
    const event = eventMap.get(ci.event_id);
    if (!event) continue;
    const expectedTime = getExpectedTime(event);
    const diff = diffMinutesBetween(ci.clocked_in_at, expectedTime);
    const profile = profileMap.get(ci.user_id);

    allRecords.push({
      eventId: event.id,
      eventTitle: event.title,
      userId: ci.user_id,
      memberName: profile?.full_name ?? 'Unknown',
      expectedTime,
      actualTime: ci.clocked_in_at,
      diffMinutes: diff,
    });
  }

  // Group by member
  const memberRecordsMap = new Map<string, PunctualityRecord[]>();
  for (const record of allRecords) {
    const existing = memberRecordsMap.get(record.userId) ?? [];
    existing.push(record);
    memberRecordsMap.set(record.userId, existing);
  }

  const memberStats: PunctualityStats[] = [];
  for (const [memberId, records] of Array.from(memberRecordsMap.entries())) {
    const profile = profileMap.get(memberId);
    const avgDiff = records.reduce((sum, r) => sum + r.diffMinutes, 0) / records.length;

    let onTimeCount = 0;
    let lateCount = 0;
    let earlyCount = 0;
    for (const r of records) {
      if (Math.abs(r.diffMinutes) <= ON_TIME_THRESHOLD) {
        onTimeCount++;
      } else if (r.diffMinutes > 0) {
        lateCount++;
      } else {
        earlyCount++;
      }
    }

    memberStats.push({
      memberId,
      memberName: profile?.full_name ?? 'Unknown',
      avgDiffMinutes: avgDiff,
      onTimeCount,
      lateCount,
      earlyCount,
      totalEvents: records.length,
      records,
    });
  }

  // Group by event for per-event averages
  const eventRecordsMap = new Map<string, PunctualityRecord[]>();
  for (const record of allRecords) {
    const existing = eventRecordsMap.get(record.eventId) ?? [];
    existing.push(record);
    eventRecordsMap.set(record.eventId, existing);
  }

  const perEventAvg: PunctualitySummary['perEventAvg'] = [];
  for (const [eventId, records] of Array.from(eventRecordsMap.entries())) {
    const event = eventMap.get(eventId);
    perEventAvg.push({
      eventId,
      eventTitle: event?.title ?? 'Unknown',
      avgDiffMinutes: records.reduce((sum, r) => sum + r.diffMinutes, 0) / records.length,
    });
  }

  const overallAvgMinutes =
    allRecords.reduce((sum, r) => sum + r.diffMinutes, 0) / allRecords.length;

  return { overallAvgMinutes, memberStats, perEventAvg };
}

// ==========================================
// R13.2 — Task Duration Analytics
// ==========================================

export function computeTaskDurationStats(tasks: Task[]): TaskDurationStats[] {
  // Filter to completed tasks with actual_minutes
  const eligible = tasks.filter(
    (t) => t.status === 'completed' && t.actual_minutes != null
  );

  // Group by required_skill (null -> 'General')
  const grouped = new Map<string, Task[]>();
  for (const task of eligible) {
    const key = task.required_skill ?? 'General';
    const group = grouped.get(key) ?? [];
    group.push(task);
    grouped.set(key, group);
  }

  const stats: TaskDurationStats[] = [];
  for (const [taskType, group] of Array.from(grouped.entries())) {
    const totalActual = group.reduce((sum, t) => sum + (t.actual_minutes ?? 0), 0);
    const avgActualMinutes = totalActual / group.length;

    const withEstimates = group.filter((t) => t.estimated_minutes != null);
    let avgEstimatedMinutes = 0;
    let estimateAccuracyPct = 0;

    if (withEstimates.length > 0) {
      avgEstimatedMinutes =
        withEstimates.reduce((sum, t) => sum + (t.estimated_minutes ?? 0), 0) /
        withEstimates.length;

      if (avgEstimatedMinutes > 0) {
        estimateAccuracyPct = Math.round(
          (Math.min(avgActualMinutes, avgEstimatedMinutes) /
            Math.max(avgActualMinutes, avgEstimatedMinutes)) *
            100
        );
      }
    }

    stats.push({
      taskType,
      avgActualMinutes,
      avgEstimatedMinutes,
      estimateAccuracyPct,
      sampleCount: group.length,
    });
  }

  return stats;
}

// ==========================================
// R13.3 — Who-Did-What History
// ==========================================

export function computeWhoDidWhatByMember(
  tasks: Task[],
  events: Event[],
  profiles: Profile[]
): WhoDidWhatMember[] {
  const eventMap = buildEventMap(events);
  const profileMap = buildProfileMap(profiles);

  // Filter to tasks with an identifiable doer (completed_by or assigned_to)
  const relevantTasks = tasks.filter(
    (t) =>
      (t.status === 'completed' || t.status === 'in_progress') &&
      (t.completed_by ?? t.assigned_to) != null
  );

  // Group by member (completed_by preferred, assigned_to as fallback)
  const memberTasksMap = new Map<string, Task[]>();
  for (const task of relevantTasks) {
    const memberId = task.completed_by ?? task.assigned_to;
    if (!memberId) continue;
    const existing = memberTasksMap.get(memberId) ?? [];
    existing.push(task);
    memberTasksMap.set(memberId, existing);
  }

  // Build result for ALL profiles (including those with no tasks)
  return profiles.map((profile) => {
    const memberTasks = memberTasksMap.get(profile.id) ?? [];
    const entries: WhoDidWhatEntry[] = memberTasks.map((t) => {
      const event = eventMap.get(t.event_id);
      return {
        taskId: t.id,
        taskTitle: t.title,
        eventId: t.event_id,
        eventTitle: event?.title ?? 'Unknown',
        eventDate: event?.starts_at ?? '',
        durationMinutes: t.actual_minutes,
        status: t.status,
      };
    });

    return {
      memberId: profile.id,
      memberName: profile.full_name,
      tasks: entries,
      totalTasks: entries.length,
      totalMinutes: entries.reduce((sum, e) => sum + (e.durationMinutes ?? 0), 0),
    };
  });
}

export function computeWhoDidWhatByEvent(
  tasks: Task[],
  events: Event[],
  profiles: Profile[]
): WhoDidWhatEvent[] {
  const eventMap = buildEventMap(events);
  const profileMap = buildProfileMap(profiles);

  // Group tasks by event_id
  const eventTasksMap = new Map<string, Task[]>();
  for (const task of tasks) {
    const existing = eventTasksMap.get(task.event_id) ?? [];
    existing.push(task);
    eventTasksMap.set(task.event_id, existing);
  }

  // Build per-event results
  const results: WhoDidWhatEvent[] = [];
  for (const [eventId, eventTasks] of Array.from(eventTasksMap.entries())) {
    const event = eventMap.get(eventId);

    const assignments = eventTasks.map((task) => {
      const memberId = task.completed_by ?? task.assigned_to;
      const profile = memberId ? profileMap.get(memberId) : null;

      return {
        taskTitle: task.title,
        memberId: memberId ?? 'Unassigned',
        memberName: profile?.full_name ?? 'Unassigned',
        durationMinutes: task.actual_minutes,
        status: task.status,
      };
    });

    results.push({
      eventId,
      eventTitle: event?.title ?? 'Unknown',
      eventDate: event?.starts_at ?? '',
      assignments,
    });
  }

  // Sort by date descending
  results.sort(
    (a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
  );

  return results;
}
