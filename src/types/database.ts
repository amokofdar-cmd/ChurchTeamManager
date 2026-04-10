export type Role = 'admin' | 'lead' | 'member';
export type LateStatus = 'on_time' | 'approved_late' | 'unapproved_late';
export type ExecutionMode = 'parallel' | 'sequential';

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  role: Role;
  is_active: boolean;
  push_token: string | null;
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
  push_token?: string | null;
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

// Events
export type EventType = 'service' | 'rehearsal' | 'special' | 'meeting';
export type EventStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

export interface Event {
  id: string;
  title: string;
  description: string | null;
  event_type: EventType;
  template_id: string | null;
  starts_at: string;
  ends_at: string | null;
  clock_in_time: string | null;
  status: EventStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface EventInsert {
  title: string;
  description?: string | null;
  event_type: EventType;
  template_id?: string | null;
  starts_at: string;
  ends_at?: string | null;
  clock_in_time?: string | null;
  created_by: string;
}

export interface EventTemplate {
  id: string;
  name: string;
  description: string | null;
  default_tasks: TaskTemplateItem[];
  created_by: string;
  created_at: string;
}

export interface TaskTemplateItem {
  title: string;
  description?: string;
  required_skill?: string;
  estimated_minutes?: number;
  sort_order: number;
}

// Clock-In
export interface ClockIn {
  id: string;
  event_id: string;
  user_id: string;
  selfie_url: string;
  late_status: LateStatus;
  clocked_in_at: string;
  user?: Profile;
}

// Tasks
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface Task {
  id: string;
  event_id: string;
  title: string;
  description: string | null;
  assigned_to: string | null;
  assigned_user?: Profile;
  completed_by: string | null;
  completed_on_behalf: boolean;
  status: TaskStatus;
  proof_photo_url: string | null;
  depends_on: string[];
  sort_order: number;
  required_skill: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  execution_mode: ExecutionMode;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface TaskInsert {
  event_id: string;
  title: string;
  description?: string | null;
  assigned_to?: string | null;
  required_skill?: string | null;
  estimated_minutes?: number | null;
  sort_order?: number;
  depends_on?: string[];
  execution_mode?: ExecutionMode;
}

export interface TaskUpdate {
  status?: TaskStatus;
  assigned_to?: string | null;
  completed_by?: string | null;
  completed_on_behalf?: boolean;
  proof_photo_url?: string | null;
  depends_on?: string[];
  execution_mode?: ExecutionMode;
  started_at?: string | null;
  completed_at?: string | null;
  actual_minutes?: number | null;
}

// Skills
export type Proficiency = 'can_do' | 'can_help' | 'cant_do';
export type SkillCategory = 'Audio' | 'Visual' | 'Lighting' | 'Music' | 'Setup' | 'Technical';

export interface Skill {
  id: string;
  user_id: string;
  skill_name: string;
  proficiency: Proficiency;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  user?: Profile;
}

export interface SkillCatalogItem {
  id: string;
  name: string;
  category: SkillCategory;
  description: string | null;
  estimated_duration: number | null;
  is_archived: boolean;
  created_at: string;
}

export interface SkillCatalogInsert {
  name: string;
  category: SkillCategory;
  description?: string | null;
  estimated_duration?: number | null;
}

export interface SkillCatalogUpdate {
  name?: string;
  category?: SkillCategory;
  description?: string | null;
  estimated_duration?: number | null;
  is_archived?: boolean;
}

// RSVPs
export type RsvpStatus = 'attending' | 'late' | 'absent';

export interface EventRsvp {
  id: string;
  event_id: string;
  user_id: string;
  status: RsvpStatus;
  proposed_time: string | null;
  admin_approved: boolean;
  created_at: string;
  updated_at: string;
  user?: Profile;
}

export interface EventRsvpInsert {
  event_id: string;
  user_id: string;
  status: RsvpStatus;
  proposed_time?: string | null;
}

// Task Assignments (multi-person)
export interface TaskAssignment {
  id: string;
  task_id: string;
  user_id: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  user?: Profile;
}

export interface TaskAssignmentInsert {
  task_id: string;
  user_id: string;
}

// Event Tasks (links events to master tasks with per-event overrides)
export interface EventTask {
  id: string;
  event_id: string;
  task_name: string;
  description: string | null;
  notes: string | null;
  estimated_minutes: number | null;
  sort_order: number;
  catalog_task_id: string | null;
  created_at: string;
}

export interface EventTaskInsert {
  event_id: string;
  task_name: string;
  description?: string | null;
  notes?: string | null;
  estimated_minutes?: number | null;
  sort_order?: number;
  catalog_task_id?: string | null;
}

// Event Equipment (links events to equipment items)
export interface EventEquipment {
  id: string;
  event_id: string;
  equipment_id: string;
  notes: string | null;
  created_at: string;
  equipment?: Equipment;
}

export interface EventEquipmentInsert {
  event_id: string;
  equipment_id: string;
  notes?: string | null;
}

// Team Invites
export type InviteStatus = 'pending' | 'accepted';

export interface TeamInvite {
  id: string;
  email: string;
  invited_by: string;
  status: InviteStatus;
  created_at: string;
  accepted_at: string | null;
}

export interface FailoverSuggestion {
  task: Task;
  missingUser: Profile;
  candidates: Array<{
    profile: Profile;
    skill: Skill;
  }>;
}

export interface SinglePointOfFailure {
  skillName: string;
  category: SkillCategory;
  soleHolder: Profile;
  relatedSkillHolders: Profile[];
}
