import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase';
import type { ClockIn, Event, Task } from '../types/database';

interface ActiveEventData {
  activeEvent: Event | null;
  clockIns: ClockIn[];
  tasks: Task[];
  upcomingEvents: Event[];
  isLoading: boolean;
  hasUserClockedIn: boolean;
  refetch: () => void;
}

const POLL_INTERVAL_MS = 30_000;

export function useActiveEvent(userId: string | undefined): ActiveEventData {
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const [clockIns, setClockIns] = useState<ClockIn[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Track the active event ID separately so realtime subscription effect can
  // react to it without re-running on every clockIns state change.
  const activeEventIdRef = useRef<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Find the most recently started active event
      const { data: activeRows, error: activeErr } = await supabase
        .from('events')
        .select('*')
        .eq('status', 'active')
        .order('starts_at', { ascending: false })
        .limit(1);
      if (activeErr) throw activeErr;

      const active = (activeRows?.[0] as Event | undefined) ?? null;
      setActiveEvent(active);
      activeEventIdRef.current = active?.id ?? null;

      if (active) {
        // 2a. Clock-ins for that event, with profile joined
        const { data: ciRows, error: ciErr } = await supabase
          .from('clock_ins')
          .select('*, user:profiles!user_id(*)')
          .eq('event_id', active.id)
          .order('clocked_in_at', { ascending: false });
        if (ciErr) throw ciErr;
        setClockIns((ciRows ?? []) as ClockIn[]);

        // 2b. Tasks for that event
        const { data: taskRows, error: taskErr } = await supabase
          .from('tasks')
          .select('*')
          .eq('event_id', active.id)
          .order('sort_order');
        if (taskErr) throw taskErr;
        setTasks((taskRows ?? []) as Task[]);

        setUpcomingEvents([]);
      } else {
        // 3. No active event — fetch upcoming list
        setClockIns([]);
        setTasks([]);
        const { data: upRows, error: upErr } = await supabase
          .from('events')
          .select('*')
          .eq('status', 'upcoming')
          .order('starts_at', { ascending: true })
          .limit(5);
        if (upErr) throw upErr;
        setUpcomingEvents((upRows ?? []) as Event[]);
      }
    } catch {
      // Swallow — home screen should never crash on fetch errors.
      // The UI renders empty states naturally.
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial fetch and polling
  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => {
      void fetchData();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Realtime subscription on clock_ins for the active event.
  // Re-runs when the active event id changes.
  useEffect(() => {
    const eventId = activeEvent?.id;
    if (!eventId) return;

    const channel = supabase
      .channel(`home-clock-ins-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'clock_ins',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          void fetchData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeEvent?.id, fetchData]);

  const hasUserClockedIn = userId
    ? clockIns.some((ci) => ci.user_id === userId)
    : false;

  return {
    activeEvent,
    clockIns,
    tasks,
    upcomingEvents,
    isLoading,
    hasUserClockedIn,
    refetch: fetchData,
  };
}
