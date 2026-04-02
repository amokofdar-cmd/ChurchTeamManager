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
