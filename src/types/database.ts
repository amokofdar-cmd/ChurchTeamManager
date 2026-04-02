export type Role = 'admin' | 'lead' | 'member';

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileInsert {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  phone?: string | null;
  role?: Role;
}

export interface ProfileUpdate {
  full_name?: string;
  avatar_url?: string | null;
  phone?: string | null;
  role?: Role;
  is_active?: boolean;
}

// Equipment
export type EquipmentStatus = 'available' | 'in_use' | 'maintenance' | 'retired';
export type EquipmentCategory = 'Audio' | 'Visual' | 'Lighting' | 'Furniture' | 'Cables' | 'Other';

export interface Equipment {
  id: string;
  name: string;
  description: string | null;
  category: EquipmentCategory;
  photo_url: string | null;
  status: EquipmentStatus;
  current_holder_id: string | null;
  current_holder?: Profile;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface EquipmentInsert {
  name: string;
  description?: string | null;
  category: EquipmentCategory;
  photo_url?: string | null;
  created_by: string;
}

export interface EquipmentUpdate {
  name?: string;
  description?: string | null;
  category?: EquipmentCategory;
  photo_url?: string | null;
  status?: EquipmentStatus;
  current_holder_id?: string | null;
}

export interface EquipmentHandoff {
  id: string;
  equipment_id: string;
  from_user_id: string | null;
  to_user_id: string | null;
  from_user?: Profile;
  to_user?: Profile;
  notes: string | null;
  photo_url: string | null;
  handed_off_at: string;
}

export interface HandoffInsert {
  equipment_id: string;
  from_user_id: string | null;
  to_user_id: string | null;
  notes?: string | null;
  photo_url?: string | null;
}
