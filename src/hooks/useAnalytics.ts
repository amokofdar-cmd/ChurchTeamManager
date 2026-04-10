import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import {
  computeAttendanceStats,
  computeTaskStats,
  computeEquipmentStats,
  computeCapacityInsight,
  type AttendanceStats,
  type TaskStats,
  type EquipmentStats,
  type CapacityInsight,
} from '../services/analytics';
import {
  computePunctualityStats,
  computeTaskDurationStats,
  computeWhoDidWhatByMember,
  computeWhoDidWhatByEvent,
} from '../services/analyticsV2';
import type {
  PunctualitySummary,
  TaskDurationStats as TaskDurationStatsV2,
  WhoDidWhatMember,
  WhoDidWhatEvent,
} from '../types/analyticsV2';
import type { Event, ClockIn, Task, Profile, Equipment } from '../types/database';

type DateRange = '7d' | '30d' | '90d';

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function rangeToDays(range: DateRange): number {
  return range === '7d' ? 7 : range === '30d' ? 30 : 90;
}

export interface AnalyticsData {
  attendanceStats: AttendanceStats[];
  taskStats: TaskStats[];
  equipmentStats: EquipmentStats;
  capacityInsight: CapacityInsight;
  attendanceOverTime: { label: string; rate: number }[];
  punctuality: PunctualitySummary;
  taskDuration: TaskDurationStatsV2[];
  whoDidWhatByMember: WhoDidWhatMember[];
  whoDidWhatByEvent: WhoDidWhatEvent[];
  isLoading: boolean;
  error: string | null;
}

export function useAnalytics(dateRange: DateRange, filterUserId?: string): AnalyticsData {
  const [data, setData] = useState<Omit<AnalyticsData, 'isLoading' | 'error'>>({
    attendanceStats: [],
    taskStats: [],
    equipmentStats: { totalItems: 0, available: 0, inUse: 0, maintenance: 0, unaccounted: 0 },
    capacityInsight: { needMorePeople: false, reason: 'Loading...', evidence: '', setupTimeTrend: 'stable' },
    attendanceOverTime: [],
    punctuality: { overallAvgMinutes: 0, memberStats: [], perEventAvg: [] },
    taskDuration: [],
    whoDidWhatByMember: [],
    whoDidWhatByEvent: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setIsLoading(true);
      setError(null);
      try {
        const cutoff = daysAgo(rangeToDays(dateRange));

        const [eventsRes, clockInsRes, tasksRes, profilesRes, equipmentRes] = await Promise.all([
          supabase.from('events').select('*').gte('starts_at', cutoff).order('starts_at'),
          supabase.from('clock_ins').select('*, user:profiles!user_id(*)').gte('clocked_in_at', cutoff),
          supabase.from('tasks').select('*, assigned_user:profiles!assigned_to(*)').gte('created_at', cutoff),
          supabase.from('profiles').select('*').eq('is_active', true),
          supabase.from('equipment').select('*').neq('status', 'retired'),
        ]);

        if (cancelled) return;

        const events = (eventsRes.data ?? []) as Event[];
        const allClockIns = (clockInsRes.data ?? []) as ClockIn[];
        const allTasks = (tasksRes.data ?? []) as Task[];
        const allProfiles = (profilesRes.data ?? []) as Profile[];
        const equipment = (equipmentRes.data ?? []) as Equipment[];

        // When filterUserId is provided, scope all member-centric data to
        // that single user. Equipment and capacity stats remain unfiltered
        // because they reflect the whole team's context, not any one person.
        const profiles = filterUserId
          ? allProfiles.filter((p) => p.id === filterUserId)
          : allProfiles;
        const clockIns = filterUserId
          ? allClockIns.filter((c) => c.user_id === filterUserId)
          : allClockIns;
        const tasks = filterUserId
          ? allTasks.filter(
              (t) =>
                t.assigned_to === filterUserId ||
                t.completed_by === filterUserId
            )
          : allTasks;

        const attendanceStats = computeAttendanceStats(events, clockIns, profiles);
        const taskStats = computeTaskStats(tasks);
        const equipmentStats = computeEquipmentStats(equipment);
        const capacityInsight = computeCapacityInsight(events, tasks, clockIns);

        // Compute attendance rate over time (group events by week/day)
        const completedEvents = events.filter((e) => e.status === 'completed' || e.status === 'active');
        const attendanceOverTime = computeAttendanceOverTime(
          completedEvents,
          clockIns,
          profiles.length || 1
        );

        // V2 analytics computations (reuse same raw data — no new queries)
        const punctuality = computePunctualityStats(events, clockIns, profiles);
        const taskDuration = computeTaskDurationStats(tasks);
        const whoDidWhatByMember = computeWhoDidWhatByMember(tasks, events, profiles);
        const whoDidWhatByEvent = computeWhoDidWhatByEvent(tasks, events, profiles);

        setData({
          attendanceStats, taskStats, equipmentStats, capacityInsight, attendanceOverTime,
          punctuality, taskDuration, whoDidWhatByMember, whoDidWhatByEvent,
        });
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [dateRange, filterUserId]);

  return { ...data, isLoading, error };
}

function computeAttendanceOverTime(
  events: Event[],
  clockIns: ClockIn[],
  memberCount: number
): { label: string; rate: number }[] {
  if (events.length === 0 || memberCount === 0) return [];

  // Group by event (chronological), cap at last 8 events
  const recent = events.slice(-8);
  return recent.map((event) => {
    const eventClockIns = clockIns.filter((c) => c.event_id === event.id);
    const rate = Math.min(eventClockIns.length / memberCount, 1);
    const d = new Date(event.starts_at);
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    return { label, rate };
  });
}
