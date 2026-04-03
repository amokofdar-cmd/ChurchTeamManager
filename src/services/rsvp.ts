import { supabase } from './supabase';
import type { EventRsvp, EventRsvpInsert, RsvpStatus } from '../types/database';

export async function getRsvpsForEvent(eventId: string): Promise<EventRsvp[]> {
  const { data, error } = await supabase
    .from('event_rsvps')
    .select('*, user:profiles!user_id(*)')
    .eq('event_id', eventId)
    .order('created_at');

  if (error) throw error;
  return (data ?? []) as EventRsvp[];
}

export async function submitRsvp(rsvp: EventRsvpInsert): Promise<EventRsvp> {
  const { data, error } = await supabase
    .from('event_rsvps')
    .upsert(rsvp, { onConflict: 'event_id,user_id' })
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as EventRsvp;
}

export async function updateRsvpStatus(
  rsvpId: string,
  status: RsvpStatus,
  proposedTime?: string | null
): Promise<EventRsvp> {
  const updates: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (proposedTime !== undefined) updates.proposed_time = proposedTime;

  const { data, error } = await supabase
    .from('event_rsvps')
    .update(updates)
    .eq('id', rsvpId)
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as EventRsvp;
}

export async function approveLateness(rsvpId: string): Promise<EventRsvp> {
  const { data, error } = await supabase
    .from('event_rsvps')
    .update({ admin_approved: true, updated_at: new Date().toISOString() })
    .eq('id', rsvpId)
    .select('*, user:profiles!user_id(*)')
    .single();

  if (error) throw error;
  return data as EventRsvp;
}

export function subscribeToRsvps(eventId: string, callback: (rsvp: EventRsvp) => void) {
  return supabase
    .channel(`rsvps-${eventId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'event_rsvps', filter: `event_id=eq.${eventId}` },
      (payload) => callback(payload.new as EventRsvp)
    )
    .subscribe();
}
