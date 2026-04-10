import { supabase } from './supabase';
import { getEventById } from './events';
import { getRsvpsForEvent } from './rsvp';
import { notifyClockIn } from './notifications';
import type { ClockIn, EventRsvp, LateStatus } from '../types/database';

/**
 * Pure function: determines late status based on clock-in time vs expected arrival.
 * No DB calls — all data passed as arguments.
 */
export function determineLateStatus(
  clockedInAt: string,
  clockInTime: string | null,
  rsvps: EventRsvp[],
  userId: string,
): LateStatus {
  // No expected time set → on time
  if (clockInTime === null) return 'on_time';

  // Arrived on time or early
  if (new Date(clockedInAt) <= new Date(clockInTime)) return 'on_time';

  // Late: check for approved RSVP
  const userRsvp = rsvps.find(
    (r) => r.user_id === userId && r.status === 'late' && r.admin_approved === true,
  );

  return userRsvp ? 'approved_late' : 'unapproved_late';
}

/**
 * Enhanced clock-in: detects lateness and broadcasts notification.
 * Replaces direct clock_ins insert with late-aware version.
 */
export async function enhancedClockIn(
  eventId: string,
  userId: string,
  selfieUrl: string,
  userName: string,
): Promise<ClockIn> {
  // Runtime guard: selfie is mandatory for every clock-in. Belt-and-suspenders
  // alongside the clock_ins.selfie_url NOT NULL constraint (migration 003).
  if (!selfieUrl || selfieUrl.trim() === '') {
    throw new Error('Selfie is required to clock in');
  }

  const [event, rsvps] = await Promise.all([
    getEventById(eventId),
    getRsvpsForEvent(eventId),
  ]);

  const lateStatus = determineLateStatus(
    new Date().toISOString(),
    event.clock_in_time,
    rsvps,
    userId,
  );

  const { data, error } = await supabase
    .from('clock_ins')
    .insert({
      event_id: eventId,
      user_id: userId,
      selfie_url: selfieUrl,
      late_status: lateStatus,
    })
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;

  // Fire-and-forget notification
  notifyClockIn(eventId, userName, lateStatus).catch(() => {});

  return data as ClockIn;
}
