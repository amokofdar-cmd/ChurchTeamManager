import { startTaskTiming, completeTaskTiming } from './taskAssignments';
import { updateTask } from './events';
import { supabase } from './supabase';
import type { Task, TaskAssignment } from '../types/database';

/**
 * Start a task: records started_at timestamp on both the task and task_assignment,
 * and sets task status to 'in_progress'.
 *
 * Throws if the task is already completed.
 */
export async function startTask(
  taskId: string,
  userId: string
): Promise<{ task: Task; assignment: TaskAssignment }> {
  // Fetch current task state to validate
  const { data: currentTask, error: fetchError } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (fetchError) throw fetchError;

  if (currentTask?.status === 'completed') {
    throw new Error('Cannot start a task that is already completed');
  }

  // Record timing on the assignment row
  const assignment = await startTaskTiming(taskId, userId);

  // Update the task itself
  const now = new Date().toISOString();
  const task = await updateTask(taskId, {
    status: 'in_progress',
    started_at: now,
  });

  return { task, assignment };
}

/**
 * Complete a task with timing data: records completed_at, calculates actual_minutes
 * from the difference between now and started_at, and sets task status to 'completed'.
 *
 * Throws if the task was never started (no started_at).
 */
export async function completeTaskWithTracking(
  taskId: string,
  userId: string,
  proofPhotoUrl?: string
): Promise<{ task: Task; assignment: TaskAssignment; actualMinutes: number }> {
  // Fetch current task to get started_at
  const { data: currentTask, error: fetchError } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (fetchError) throw fetchError;

  if (!currentTask?.started_at) {
    throw new Error('Cannot complete a task that was never started (no started_at)');
  }

  // Calculate actual minutes
  const startedAtMs = new Date(currentTask.started_at).getTime();
  const nowMs = Date.now();
  const actualMinutes = Math.round((nowMs - startedAtMs) / 60000);

  // Record timing on the assignment row
  const assignment = await completeTaskTiming(taskId, userId);

  // Update the task itself
  const now = new Date().toISOString();
  const task = await updateTask(taskId, {
    status: 'completed',
    completed_at: now,
    actual_minutes: actualMinutes,
    completed_by: userId,
    proof_photo_url: proofPhotoUrl ?? null,
  });

  return { task, assignment, actualMinutes };
}
