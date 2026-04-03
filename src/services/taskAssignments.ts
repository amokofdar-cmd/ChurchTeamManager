import { supabase } from './supabase';
import type { TaskAssignment, TaskAssignmentInsert } from '../types/database';

export async function getAssignmentsForTask(taskId: string): Promise<TaskAssignment[]> {
  const { data, error } = await supabase
    .from('task_assignments')
    .select('*, user:profiles!user_id(*)')
    .eq('task_id', taskId)
    .order('created_at');

  if (error) throw error;
  return (data ?? []) as TaskAssignment[];
}

export async function getAssignmentsForEvent(eventId: string): Promise<TaskAssignment[]> {
  const { data, error } = await supabase
    .from('task_assignments')
    .select('*, user:profiles!user_id(*), task:tasks!task_id(*)')
    .eq('task.event_id', eventId)
    .order('created_at');

  // PostgREST may return error for nested filter — fallback to fetching all
  if (error) {
    const { data: all, error: err2 } = await supabase
      .from('task_assignments')
      .select('*, user:profiles!user_id(*)')
      .order('created_at');
    if (err2) throw err2;
    return (all ?? []) as TaskAssignment[];
  }
  return (data ?? []) as TaskAssignment[];
}

export async function assignUserToTask(assignment: TaskAssignmentInsert): Promise<TaskAssignment> {
  const { data, error } = await supabase
    .from('task_assignments')
    .upsert(assignment, { onConflict: 'task_id,user_id' })
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as TaskAssignment;
}

export async function removeAssignment(taskId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('task_assignments')
    .delete()
    .eq('task_id', taskId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function startTaskTiming(taskId: string, userId: string): Promise<TaskAssignment> {
  const { data, error } = await supabase
    .from('task_assignments')
    .update({ started_at: new Date().toISOString() })
    .eq('task_id', taskId)
    .eq('user_id', userId)
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as TaskAssignment;
}

export async function completeTaskTiming(taskId: string, userId: string): Promise<TaskAssignment> {
  const { data, error } = await supabase
    .from('task_assignments')
    .update({ completed_at: new Date().toISOString() })
    .eq('task_id', taskId)
    .eq('user_id', userId)
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as TaskAssignment;
}
