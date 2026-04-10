import { create } from 'zustand';
import type { Event, EventInsert, ClockIn, Task, TaskInsert, TaskUpdate, EventTaskInsert, EventEquipmentInsert } from '../types/database';
import * as eventService from '../services/events';
import { enhancedClockIn } from '../services/clockIn';
import { supabase } from '../services/supabase';
import { scheduleEventReminder, notifyTaskAssignment, notifyNewEvent } from '../services/notifications';

interface EventState {
  events: Event[];
  selectedEvent: Event | null;
  clockIns: ClockIn[];
  tasks: Task[];
  isLoading: boolean;
  error: string | null;

  fetchEvents: () => Promise<void>;
  fetchEventById: (id: string) => Promise<void>;
  createEvent: (event: EventInsert) => Promise<Event>;
  createEnhancedEvent: (
    event: EventInsert,
    eventTasks: Omit<EventTaskInsert, 'event_id'>[],
    eventEquipment: Omit<EventEquipmentInsert, 'event_id'>[]
  ) => Promise<Event>;
  updateEventStatus: (id: string, status: Event['status']) => Promise<void>;

  fetchClockIns: (eventId: string) => Promise<void>;
  clockIn: (eventId: string, userId: string, selfieUrl: string, userName?: string) => Promise<void>;
  addRealtimeClockIn: (clockIn: ClockIn) => void;

  fetchTasks: (eventId: string) => Promise<void>;
  createTask: (task: TaskInsert) => Promise<void>;
  updateTask: (id: string, updates: TaskUpdate) => Promise<void>;
  completeTask: (taskId: string, completedBy: string, onBehalf: boolean, proofPhotoUrl?: string) => Promise<void>;
  updateRealtimeTask: (task: Task) => void;
}

export const useEventStore = create<EventState>()((set, get) => ({
  events: [],
  selectedEvent: null,
  clockIns: [],
  tasks: [],
  isLoading: false,
  error: null,

  fetchEvents: async () => {
    set({ isLoading: true, error: null });
    try {
      const events = await eventService.getEvents();
      set({ events, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  fetchEventById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const event = await eventService.getEventById(id);
      set({ selectedEvent: event, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  createEvent: async (event) => {
    set({ isLoading: true, error: null });
    try {
      const created = await eventService.createEvent(event);
      set((s) => ({ events: [created, ...s.events], isLoading: false }));

      // Auto-schedule reminders (fire-and-forget, don't block on failure)
      const startsAt = new Date(created.starts_at);
      scheduleEventReminder(created.id, created.title, startsAt, 60).catch(() => {});
      scheduleEventReminder(created.id, created.title, startsAt, 15).catch(() => {});

      return created;
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  createEnhancedEvent: async (event, eventTasks, eventEquipment) => {
    set({ isLoading: true, error: null });
    try {
      const result = await eventService.createEnhancedEvent(event, eventTasks, eventEquipment);
      set((s) => ({ events: [result.event, ...s.events], isLoading: false }));

      // Notify team about new event (fire-and-forget)
      notifyNewEvent(result.event.id, result.event.title, result.event.starts_at).catch(() => {});

      // Auto-schedule reminders (fire-and-forget)
      const startsAt = new Date(result.event.starts_at);
      scheduleEventReminder(result.event.id, result.event.title, startsAt, 60).catch(() => {});
      scheduleEventReminder(result.event.id, result.event.title, startsAt, 15).catch(() => {});

      return result.event;
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  updateEventStatus: async (id, status) => {
    try {
      await eventService.updateEventStatus(id, status);
      set((s) => ({
        events: s.events.map((e) => (e.id === id ? { ...e, status } : e)),
        selectedEvent: s.selectedEvent?.id === id ? { ...s.selectedEvent, status } : s.selectedEvent,
      }));
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  fetchClockIns: async (eventId) => {
    try {
      const clockIns = await eventService.getClockIns(eventId);
      set({ clockIns });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  clockIn: async (eventId, userId, selfieUrl, userName) => {
    // Store-level guard — reject empty selfies before any service call.
    if (!selfieUrl || selfieUrl.trim() === '') {
      const err = new Error('Selfie is required to clock in');
      set({ error: err.message });
      throw err;
    }
    try {
      const record = await enhancedClockIn(eventId, userId, selfieUrl, userName ?? 'Team Member');
      set((s) => ({ clockIns: [...s.clockIns, record] }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  addRealtimeClockIn: (clockIn) => {
    set((s) => {
      if (s.clockIns.some((c) => c.id === clockIn.id)) return s;
      return { clockIns: [...s.clockIns, clockIn] };
    });
  },

  fetchTasks: async (eventId) => {
    try {
      const tasks = await eventService.getTasksForEvent(eventId);
      set({ tasks });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  createTask: async (task) => {
    try {
      const created = await eventService.createTask(task);
      set((s) => ({ tasks: [...s.tasks, created] }));

      // Notify assignee (fire-and-forget)
      if (created.assigned_to) {
        const event = get().selectedEvent ?? get().events.find((e) => e.id === created.event_id);
        notifyTaskAssignment(created.id, created.title, event?.title ?? 'Event').catch(() => {});
      }
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateTask: async (id, updates) => {
    try {
      const updated = await eventService.updateTask(id, updates);
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? updated : t)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  completeTask: async (taskId, completedBy, onBehalf, proofPhotoUrl) => {
    try {
      const updated = await eventService.completeTask(taskId, completedBy, onBehalf, proofPhotoUrl);
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === taskId ? updated : t)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateRealtimeTask: (task) => {
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
    }));
  },
}));
