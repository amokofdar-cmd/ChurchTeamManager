import { supabase } from './supabase';

/**
 * Uploads a selfie photo for clock-in to Supabase Storage.
 * Path: events/{eventId}/{userId}.jpg
 */
export async function uploadClockInSelfie(
  eventId: string,
  userId: string,
  base64: string
): Promise<string> {
  const fileName = `events/${eventId}/${userId}.jpg`;
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

  const { error: uploadError } = await supabase.storage
    .from('clock-ins')
    .upload(fileName, bytes, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('clock-ins').getPublicUrl(fileName);
  return data.publicUrl;
}
