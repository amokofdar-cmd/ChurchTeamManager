import { useEffect, useState, useCallback } from 'react';
import { getTasksForEvent, getClockIns } from '../services/events';
import { getAllSkills } from '../services/skills';
import { getAssignmentsForEvent } from '../services/taskAssignments';
import { supabase } from '../services/supabase';
import { suggestAssignments, type AssignmentSuggestion } from '../services/assignmentEngine';
import type { Task, Skill, Profile, ClockIn, TaskAssignment } from '../types/database';

export interface AssignmentEngineResult {
  suggestions: AssignmentSuggestion[];
  tasks: Task[];
  clockIns: ClockIn[];
  assignments: TaskAssignment[];
  allProfiles: Profile[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAssignmentEngine(eventId: string): AssignmentEngineResult {
  const [suggestions, setSuggestions] = useState<AssignmentSuggestion[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clockIns, setClockIns] = useState<ClockIn[]>([]);
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAndCompute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fetchedTasks, fetchedClockIns, fetchedSkills, fetchedAssignments, profilesRes] =
        await Promise.all([
          getTasksForEvent(eventId),
          getClockIns(eventId),
          getAllSkills(),
          getAssignmentsForEvent(eventId),
          supabase.from('profiles').select('*').eq('is_active', true),
        ]);

      const profiles = (profilesRes.data ?? []) as Profile[];

      // Build userId → taskId[] map for load calculation
      const existingMap = new Map<string, string[]>();
      for (const a of fetchedAssignments) {
        const userTasks = existingMap.get(a.user_id) ?? [];
        userTasks.push(a.task_id);
        existingMap.set(a.user_id, userTasks);
      }

      const clockedInUserIds = fetchedClockIns.map((c) => c.user_id);

      const result = suggestAssignments(
        fetchedTasks,
        clockedInUserIds,
        fetchedSkills,
        profiles,
        existingMap,
      );

      setTasks(fetchedTasks);
      setClockIns(fetchedClockIns);
      setAssignments(fetchedAssignments);
      setAllProfiles(profiles);
      setSuggestions(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchAndCompute();
  }, [fetchAndCompute]);

  return { suggestions, tasks, clockIns, assignments, allProfiles, loading, error, refetch: fetchAndCompute };
}
