import { supabase } from './supabase';
import type { Event, EventInsert, EventTemplate, ClockIn, Task, TaskInsert, TaskUpdate, EventTask, EventTaskInsert, EventEquipment, EventEquipmentInsert } from '../types/database';

// Events
export async function getEvents(): Promise<Event[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('starts_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Event[];
}

export async function getEventById(id: string): Promise<Event> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Event;
}

export async function createEvent(event: EventInsert): Promise<Event> {
  const { data, error } = await supabase
    .from('events')
    .insert(event)
    .select()
    .single();

  if (error) throw error;
  return data as Event;
}

export async function updateEventStatus(id: string, status: Event['status']): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

// Templates
export async function getTemplates(): Promise<EventTemplate[]> {
  const { data, error } = await supabase
    .from('event_templates')
    .select('*')
    .order('name');

  if (error) throw error;
  return (data ?? []) as EventTemplate[];
}

export async function createTemplate(template: Omit<EventTemplate, 'id' | 'created_at'>): Promise<EventTemplate> {
  const { data, error } = await supabase
    .from('event_templates')
    .insert(template)
    .select()
    .single();

  if (error) throw error;
  return data as EventTemplate;
}

// Clock-In
export async function clockIn(eventId: string, userId: string, selfieUrl: string): Promise<ClockIn> {
  const { data, error } = await supabase
    .from('clock_ins')
    .insert({ event_id: eventId, user_id: userId, selfie_url: selfieUrl })
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as ClockIn;
}

export async function getClockIns(eventId: string): Promise<ClockIn[]> {
  const { data, error } = await supabase
    .from('clock_ins')
    .select('*, user:profiles!user_id(*)')
    .eq('event_id', eventId)
    .order('clocked_in_at');

  if (error) throw error;
  return (data ?? []) as ClockIn[];
}

// Tasks
export async function getTasksForEvent(eventId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*, assigned_user:profiles!assigned_to(*)')
    .eq('event_id', eventId)
    .order('sort_order');

  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function createTask(task: TaskInsert): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert(task)
    .select('*, assigned_user:profiles!assigned_to(*)')
    .single();

  if (error) throw error;
  return data as Task;
}

export async function updateTask(id: string, updates: TaskUpdate): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select('*, assigned_user:profiles!assigned_to(*)')
    .single();

  if (error) throw error;
  return data as Task;
}

export async function completeTask(
  taskId: string,
  completedBy: string,
  onBehalf: boolean,
  proofPhotoUrl?: string
): Promise<Task> {
  return updateTask(taskId, {
    status: 'completed',
    completed_by: completedBy,
    completed_on_behalf: onBehalf,
    completed_at: new Date().toISOString(),
    proof_photo_url: proofPhotoUrl ?? null,
  });
}

export async function createTasksFromTemplate(eventId: string, tasks: TaskInsert[]): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .insert(tasks.map((t) => ({ ...t, event_id: eventId })))
    .select('*, assigned_user:profiles!assigned_to(*)');

  if (error) throw error;
  return (data ?? []) as Task[];
}

// Enhanced Event Creation
export async function createEnhancedEvent(
  event: EventInsert,
  eventTasks: Omit<EventTaskInsert, 'event_id'>[],
  eventEquipment: Omit<EventEquipmentInsert, 'event_id'>[]
): Promise<{ event: Event; tasks: EventTask[]; equipment: EventEquipment[] }> {
  const { data: createdEvent, error: eventError } = await supabase
    .from('events')
    .insert(event)
    .select()
    .single();
  if (eventError) throw eventError;

  let tasks: EventTask[] = [];
  let equipmentLinks: EventEquipment[] = [];

  if (eventTasks.length > 0) {
    const { data, error } = await supabase
      .from('event_tasks')
      .insert(eventTasks.map((t, i) => ({ ...t, event_id: createdEvent.id, sort_order: t.sort_order ?? i })))
      .select();
    if (error) throw error;
    tasks = (data ?? []) as EventTask[];
  }

  if (eventEquipment.length > 0) {
    const { data, error } = await supabase
      .from('event_equipment')
      .insert(eventEquipment.map((e) => ({ ...e, event_id: createdEvent.id })))
      .select('*, equipment:equipment!equipment_id(*)');
    if (error) throw error;
    equipmentLinks = (data ?? []) as EventEquipment[];
  }

  return { event: createdEvent as Event, tasks, equipment: equipmentLinks };
}

export async function getEventTasks(eventId: string): Promise<EventTask[]> {
  const { data, error } = await supabase
    .from('event_tasks')
    .select('*')
    .eq('event_id', eventId)
    .order('sort_order');
  if (error) throw error;
  return (data ?? []) as EventTask[];
}

export async function getEventEquipment(eventId: string): Promise<EventEquipment[]> {
  const { data, error } = await supabase
    .from('event_equipment')
    .select('*, equipment:equipment!equipment_id(*)')
    .eq('event_id', eventId);
  if (error) throw error;
  return (data ?? []) as EventEquipment[];
}

// Realtime subscription for clock-ins
export function subscribeToClockIns(eventId: string, callback: (clockIn: ClockIn) => void) {
  return supabase
    .channel(`clock-ins-${eventId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'clock_ins', filter: `event_id=eq.${eventId}` },
      (payload) => callback(payload.new as ClockIn)
    )
    .subscribe();
}

// Realtime subscription for task updates
export function subscribeToTasks(eventId: string, callback: (task: Task) => void) {
  return supabase
    .channel(`tasks-${eventId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'tasks', filter: `event_id=eq.${eventId}` },
      (payload) => callback(payload.new as Task)
    )
    .subscribe();
}
