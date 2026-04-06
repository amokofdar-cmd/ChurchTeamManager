import { supabase } from './supabase';
import { compressImage } from '../utils/imageCompression';
import * as FileSystem from 'expo-file-system';
import type { Profile, ProfileUpdate } from '../types/database';

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function updateProfile(userId: string, updates: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function getActiveProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('is_active', true)
    .order('full_name');

  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function deactivateProfile(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) throw error;
}

export async function updateRole(userId: string, role: Profile['role']): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function inviteMember(email: string): Promise<void> {
  // Admin invite requires service-role key — must be done via Edge Function
  const { error } = await supabase.functions.invoke('invite-member', {
    body: { email },
  });
  if (error) throw error;
}

export async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const compressed = await compressImage(uri);
  const fileName = `${userId}/avatar.jpg`;

  let base64Data = compressed.base64;
  if (!base64Data) {
    const fileData = await FileSystem.readAsStringAsync(compressed.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    base64Data = fileData;
  }

  const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, bytes, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
  return data.publicUrl;
}
