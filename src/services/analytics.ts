import type { Event, ClockIn, Task, Profile, Equipment } from '../types/database';

export interface AttendanceStats {
  memberId: string;
  memberName: string;
  totalEvents: number;
  attended: number;
  rate: number;
  lateCount: number;
  trend: 'improving' | 'declining' | 'stable';
}

export interface TaskStats {
  taskType: string;
  avgMinutes: number;
  completionRate: number;
  estimateAccuracy: number;
}

export interface CapacityInsight {
  needMorePeople: boolean;
  reason: string;
  evidence: string;
  setupTimeTrend: 'increasing' | 'decreasing' | 'stable';
}

export interface EquipmentStats {
  totalItems: number;
  available: number;
  inUse: number;
  maintenance: number;
  unaccounted: number;
}

export interface DashboardSummary {
  upcomingEvents: number;
  attendanceRate: number;
  taskCompletionRate: number;
  equipmentStatus: EquipmentStats;
  spofCount: number;
}

// Attendance Analytics
export function computeAttendanceStats(
  events: Event[],
  clockIns: ClockIn[],
  profiles: Profile[]
): AttendanceStats[] {
  const completedEvents = events.filter((e) => e.status === 'completed' || e.status === 'active');
  if (completedEvents.length === 0) return [];

  return profiles.map((member) => {
    const memberClockIns = clockIns.filter((c) => c.user_id === member.id);
    const eventsAttended = new Set(memberClockIns.map((c) => c.event_id));
    const attended = eventsAttended.size;
    const rate = completedEvents.length > 0 ? attended / completedEvents.length : 0;

    // Late = clocked in after event start
    let lateCount = 0;
    for (const ci of memberClockIns) {
      const event = completedEvents.find((e) => e.id === ci.event_id);
      if (event && new Date(ci.clocked_in_at) > new Date(event.starts_at)) {
        lateCount++;
      }
    }

    // Simple trend: compare first half vs second half attendance
    const midpoint = Math.floor(completedEvents.length / 2);
    const firstHalf = completedEvents.slice(0, midpoint);
    const secondHalf = completedEvents.slice(midpoint);
    const firstRate = firstHalf.filter((e) => eventsAttended.has(e.id)).length / (firstHalf.length || 1);
    const secondRate = secondHalf.filter((e) => eventsAttended.has(e.id)).length / (secondHalf.length || 1);
    const trend = secondRate > firstRate + 0.1 ? 'improving' : secondRate < firstRate - 0.1 ? 'declining' : 'stable';

    return {
      memberId: member.id,
      memberName: member.full_name,
      totalEvents: completedEvents.length,
      attended,
      rate,
      lateCount,
      trend,
    };
  });
}

// Task Performance Analytics
export function computeTaskStats(tasks: Task[]): TaskStats[] {
  const completedTasks = tasks.filter((t) => t.status === 'completed' && t.actual_minutes);
  const groupedBySkill = new Map<string, Task[]>();

  for (const task of completedTasks) {
    const key = task.required_skill ?? 'General';
    const group = groupedBySkill.get(key) ?? [];
    group.push(task);
    groupedBySkill.set(key, group);
  }

  const stats: TaskStats[] = [];
  for (const [taskType, group] of groupedBySkill) {
    const totalMinutes = group.reduce((sum, t) => sum + (t.actual_minutes ?? 0), 0);
    const avgMinutes = totalMinutes / group.length;

    const withEstimates = group.filter((t) => t.estimated_minutes);
    const estimateAccuracy = withEstimates.length > 0
      ? withEstimates.reduce((sum, t) => {
          const ratio = (t.actual_minutes ?? 0) / (t.estimated_minutes ?? 1);
          return sum + Math.min(ratio, 1 / ratio);
        }, 0) / withEstimates.length
      : 0;

    stats.push({
      taskType,
      avgMinutes,
      completionRate: group.length / tasks.filter((t) => (t.required_skill ?? 'General') === taskType).length,
      estimateAccuracy,
    });
  }

  return stats;
}

// Capacity Analysis
export function computeCapacityInsight(
  events: Event[],
  tasks: Task[],
  clockIns: ClockIn[]
): CapacityInsight {
  const recentEvents = events
    .filter((e) => e.status === 'completed')
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
    .slice(0, 10);

  if (recentEvents.length < 3) {
    return { needMorePeople: false, reason: 'Not enough data', evidence: 'Need at least 3 completed events', setupTimeTrend: 'stable' };
  }

  // Calculate setup time per event (time from first clock-in to last task completion)
  const setupTimes: number[] = [];
  for (const event of recentEvents) {
    const eventClockIns = clockIns.filter((c) => c.event_id === event.id);
    const eventTasks = tasks.filter((t) => t.event_id === event.id && t.status === 'completed');

    if (eventClockIns.length === 0 || eventTasks.length === 0) continue;

    const firstClockIn = Math.min(...eventClockIns.map((c) => new Date(c.clocked_in_at).getTime()));
    const lastCompletion = Math.max(...eventTasks.map((t) => new Date(t.completed_at ?? t.created_at).getTime()));
    setupTimes.push((lastCompletion - firstClockIn) / 60000); // minutes
  }

  if (setupTimes.length < 3) {
    return { needMorePeople: false, reason: 'Insufficient timing data', evidence: '', setupTimeTrend: 'stable' };
  }

  // recentEvents sorted descending, so earlier indices = newer data
  const secondHalf = setupTimes.slice(0, Math.floor(setupTimes.length / 2)); // newer
  const firstHalf = setupTimes.slice(Math.floor(setupTimes.length / 2));     // older
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const setupTimeTrend = secondAvg > firstAvg * 1.15 ? 'increasing' : secondAvg < firstAvg * 0.85 ? 'decreasing' : 'stable';

  const incompleteTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'skipped');
  const incompleteRate = tasks.length > 0 ? incompleteTasks.length / tasks.length : 0;

  const needMorePeople = setupTimeTrend === 'increasing' || incompleteRate > 0.2;
  const reason = needMorePeople
    ? setupTimeTrend === 'increasing'
      ? 'Setup times are increasing over recent events'
      : 'More than 20% of tasks are incomplete or skipped'
    : 'Team capacity appears adequate';
  const evidence = `Avg setup time: ${secondAvg.toFixed(0)}min (was ${firstAvg.toFixed(0)}min). ${incompleteTasks.length} incomplete tasks.`;

  return { needMorePeople, reason, evidence, setupTimeTrend };
}

// Equipment Analytics
export function computeEquipmentStats(equipment: Equipment[]): EquipmentStats {
  return {
    totalItems: equipment.length,
    available: equipment.filter((e) => e.status === 'available').length,
    inUse: equipment.filter((e) => e.status === 'in_use').length,
    maintenance: equipment.filter((e) => e.status === 'maintenance').length,
    unaccounted: equipment.filter((e) => e.status === 'in_use' && !e.current_holder_id).length,
  };
}

// Dashboard Summary
export function computeDashboardSummary(
  events: Event[],
  clockIns: ClockIn[],
  tasks: Task[],
  equipment: Equipment[],
  spofCount: number,
  teamSize: number = 1
): DashboardSummary {
  const upcomingEvents = events.filter((e) => e.status === 'upcoming').length;
  const completedEvents = events.filter((e) => e.status === 'completed' || e.status === 'active');
  const totalAttendance = clockIns.length;
  const attendanceRate = completedEvents.length > 0 && teamSize > 0
    ? totalAttendance / (completedEvents.length * teamSize)
    : 0;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const taskCompletionRate = tasks.length > 0 ? completedTasks / tasks.length : 0;

  return {
    upcomingEvents,
    attendanceRate: Math.min(attendanceRate, 1),
    taskCompletionRate,
    equipmentStatus: computeEquipmentStats(equipment),
    spofCount,
  };
}
