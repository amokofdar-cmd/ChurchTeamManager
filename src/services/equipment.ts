import { supabase } from './supabase';
import { compressImage } from '../utils/imageCompression';
import type {
  Equipment,
  EquipmentInsert,
  EquipmentUpdate,
  EquipmentHandoff,
  HandoffInsert,
  EquipmentStatus,
  EquipmentCategory,
} from '../types/database';

export async function getEquipment(): Promise<Equipment[]> {
  const { data, error } = await supabase
    .from('equipment')
    .select('*, current_holder:profiles!current_holder_id(*)')
    .neq('status', 'retired')
    .order('name');

  if (error) throw error;
  return (data ?? []) as Equipment[];
}

export async function getEquipmentById(id: string): Promise<Equipment> {
  const { data, error } = await supabase
    .from('equipment')
    .select('*, current_holder:profiles!current_holder_id(*)')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Equipment;
}

export async function createEquipment(item: EquipmentInsert): Promise<Equipment> {
  const { data, error } = await supabase
    .from('equipment')
    .insert(item)
    .select()
    .single();

  if (error) throw error;
  return data as Equipment;
}

export async function updateEquipment(id: string, updates: EquipmentUpdate): Promise<Equipment> {
  const { data, error } = await supabase
    .from('equipment')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*, current_holder:profiles!current_holder_id(*)')
    .single();

  if (error) throw error;
  return data as Equipment;
}

export async function retireEquipment(id: string): Promise<void> {
  const { error } = await supabase
    .from('equipment')
    .update({ status: 'retired' as EquipmentStatus, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

export async function handoffEquipment(handoff: HandoffInsert): Promise<EquipmentHandoff> {
  // Atomic handoff via database RPC (single transaction)
  const { data: handoffId, error: rpcError } = await supabase.rpc('handoff_equipment', {
    p_equipment_id: handoff.equipment_id,
    p_from_user_id: handoff.from_user_id,
    p_to_user_id: handoff.to_user_id,
    p_notes: handoff.notes ?? null,
    p_photo_url: handoff.photo_url ?? null,
  });

  if (rpcError) throw rpcError;

  // Fetch the created handoff record for return
  const { data, error } = await supabase
    .from('equipment_handoffs')
    .select()
    .eq('id', handoffId)
    .single();

  if (error) throw error;
  return data as EquipmentHandoff;
}

export async function getHandoffHistory(equipmentId: string): Promise<EquipmentHandoff[]> {
  const { data, error } = await supabase
    .from('equipment_handoffs')
    .select('*, from_user:profiles!from_user_id(*), to_user:profiles!to_user_id(*)')
    .eq('equipment_id', equipmentId)
    .order('handed_off_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as EquipmentHandoff[];
}

export async function uploadEquipmentPhoto(equipmentId: string, uri: string): Promise<string> {
  const compressed = await compressImage(uri);
  const fileName = `${equipmentId}/photo.jpg`;
  const bytes = Uint8Array.from(atob(compressed.base64), (c) => c.charCodeAt(0));

  const { error: uploadError } = await supabase.storage
    .from('equipment')
    .upload(fileName, bytes, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('equipment').getPublicUrl(fileName);
  return data.publicUrl;
}

export type FilterOptions = {
  category?: EquipmentCategory;
  status?: EquipmentStatus;
  holderId?: string;
  search?: string;
};

export function filterEquipment(items: Equipment[], filters: FilterOptions): Equipment[] {
  return items.filter((item) => {
    if (filters.category && item.category !== filters.category) return false;
    if (filters.status && item.status !== filters.status) return false;
    if (filters.holderId && item.current_holder_id !== filters.holderId) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      return item.name.toLowerCase().includes(q) || (item.description?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });
}
