-- ============================================================
-- ChurchTeamManager v1.0 — All Migrations Combined
-- Execute in Supabase Dashboard SQL Editor (https://supabase.com/dashboard/project/ywjuvtwjkjzqrvtfvngw/sql)
-- ============================================================

-- ============================================================
-- Migration 001: Profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'lead', 'member')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active profiles"
  ON profiles FOR SELECT TO authenticated
  USING (is_active = true);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  );

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated users can update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Member'),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- Migration 002: Equipment
-- ============================================================
CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('Audio', 'Visual', 'Lighting', 'Furniture', 'Cables', 'Other')),
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance', 'retired')),
  current_holder_id UUID REFERENCES profiles(id),
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS equipment_handoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  from_user_id UUID REFERENCES profiles(id),
  to_user_id UUID REFERENCES profiles(id),
  notes TEXT,
  photo_url TEXT,
  handed_off_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_handoffs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read equipment"
  ON equipment FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins and leads can create equipment"
  ON equipment FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

CREATE POLICY "Admins and leads can update equipment"
  ON equipment FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

CREATE POLICY "Members can handoff equipment"
  ON equipment FOR UPDATE TO authenticated
  USING (current_holder_id = auth.uid());

CREATE POLICY "Authenticated users can read handoffs"
  ON equipment_handoffs FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create handoffs"
  ON equipment_handoffs FOR INSERT TO authenticated
  WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public) VALUES ('equipment', 'equipment', true)
  ON CONFLICT (id) DO NOTHING;

-- Note: These policies are created by 002 but replaced by 005 below
-- We skip the originals and only create the hardened versions from 005

-- ============================================================
-- Migration 003: Events, Clock-Ins, Tasks
-- ============================================================
CREATE TABLE IF NOT EXISTS event_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  default_tasks JSONB DEFAULT '[]',
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL DEFAULT 'service' CHECK (event_type IN ('service', 'rehearsal', 'special', 'meeting')),
  template_id UUID REFERENCES event_templates(id),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clock_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  selfie_url TEXT NOT NULL,
  clocked_in_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, user_id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES profiles(id),
  completed_by UUID REFERENCES profiles(id),
  completed_on_behalf BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  proof_photo_url TEXT,
  depends_on UUID[] DEFAULT '{}',
  sort_order INTEGER DEFAULT 0,
  required_skill TEXT,
  estimated_minutes INTEGER,
  actual_minutes INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE event_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE clock_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read templates" ON event_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins create templates" ON event_templates FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Authenticated read events" ON events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins/leads create events" ON events FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Admins/leads update events" ON events FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Authenticated read clock_ins" ON clock_ins FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create own clock_in" ON clock_ins FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated read tasks" ON tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins/leads create tasks" ON tasks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Task assignee or admin can update" ON tasks FOR UPDATE TO authenticated
  USING (
    assigned_to = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

ALTER PUBLICATION supabase_realtime ADD TABLE clock_ins;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;

INSERT INTO storage.buckets (id, name, public) VALUES ('clock-ins', 'clock-ins', true)
  ON CONFLICT (id) DO NOTHING;

-- Note: Clock-in upload policy created by 003 is replaced by 005 below

CREATE POLICY "Anyone view clock-in selfies"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'clock-ins');

-- ============================================================
-- Migration 004: Skills
-- ============================================================
CREATE TABLE IF NOT EXISTS skill_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('Audio', 'Visual', 'Lighting', 'Music', 'Setup', 'Technical')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) NOT NULL,
  skill_name TEXT NOT NULL,
  proficiency TEXT NOT NULL DEFAULT 'beginner' CHECK (proficiency IN ('beginner', 'intermediate', 'expert')),
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, skill_name)
);

ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read catalog" ON skill_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins create catalog" ON skill_catalog FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Authenticated read skills" ON skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own skills" ON skills FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own skills" ON skills FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Admins verify skills" ON skills FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Users delete own skills" ON skills FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

INSERT INTO skill_catalog (name, category, description) VALUES
  ('Sound Board', 'Audio', 'Operating the main audio mixer'),
  ('Stage Monitors', 'Audio', 'Setting up and managing stage monitors'),
  ('Microphones', 'Audio', 'Mic setup, placement, and troubleshooting'),
  ('Projector', 'Visual', 'Projector setup and operation'),
  ('Presentation Slides', 'Visual', 'Running worship slides and presentations'),
  ('Livestream', 'Visual', 'Managing live broadcast/streaming'),
  ('Stage Lights', 'Lighting', 'Stage lighting setup and operation'),
  ('House Lights', 'Lighting', 'Controlling auditorium lighting'),
  ('Piano', 'Music', 'Playing piano/keyboard'),
  ('Drums', 'Music', 'Playing drums'),
  ('Guitar', 'Music', 'Playing guitar'),
  ('Bass', 'Music', 'Playing bass guitar'),
  ('Chairs', 'Setup', 'Setting up and arranging chairs'),
  ('Stage Setup', 'Setup', 'Stage arrangement and decoration'),
  ('Decorations', 'Setup', 'Event decorations and setup'),
  ('Cables', 'Technical', 'Cable management and troubleshooting'),
  ('Troubleshooting', 'Technical', 'General technical problem solving')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- Migration 005: Storage Path Restrictions (CSO fixes)
-- ============================================================
CREATE POLICY "Authenticated upload clock-in selfies"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'clock-ins'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Admins and leads can upload equipment photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'equipment'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

CREATE POLICY "Admins and leads can update equipment photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'equipment'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

CREATE POLICY "Anyone can view equipment photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'equipment');

-- ============================================================
-- Migration 006: Atomic Handoff RPC
-- ============================================================
CREATE OR REPLACE FUNCTION handoff_equipment(
  p_equipment_id UUID,
  p_from_user_id UUID,
  p_to_user_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_photo_url TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_handoff_id UUID;
  v_new_status TEXT;
BEGIN
  INSERT INTO equipment_handoffs (equipment_id, from_user_id, to_user_id, notes, photo_url)
  VALUES (p_equipment_id, p_from_user_id, p_to_user_id, p_notes, p_photo_url)
  RETURNING id INTO v_handoff_id;

  v_new_status := CASE WHEN p_to_user_id IS NOT NULL THEN 'in_use' ELSE 'available' END;

  UPDATE equipment
  SET current_holder_id = p_to_user_id,
      status = v_new_status,
      updated_at = now()
  WHERE id = p_equipment_id;

  RETURN v_handoff_id;
END;
$$;

-- ============================================================
-- Migration 007: Push Token Column
-- ============================================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS push_token TEXT;

-- ============================================================
-- Migration 008: First User Admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.on_auth_user_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    CASE WHEN user_count = 0 THEN 'admin' ELSE 'member' END
  );
  RETURN NEW;
END;
$$;

-- ============================================================
-- Migration 009: RSVP and Task Assignments
-- ============================================================
CREATE TABLE IF NOT EXISTS event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'attending' CHECK (status IN ('attending', 'late', 'absent')),
  proposed_time TIMESTAMPTZ,
  admin_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, user_id)
);

ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read rsvps" ON event_rsvps
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create own rsvp" ON event_rsvps
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own rsvp" ON event_rsvps
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Admins update any rsvp" ON event_rsvps
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE TABLE IF NOT EXISTS task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(task_id, user_id)
);

ALTER TABLE task_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read task_assignments" ON task_assignments
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins create task_assignments" ON task_assignments
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Assignee or admin update task_assignments" ON task_assignments
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );
CREATE POLICY "Admins delete task_assignments" ON task_assignments
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

ALTER PUBLICATION supabase_realtime ADD TABLE event_rsvps;

-- ============================================================
-- Migration 010: Task system rework — extend skill_catalog
-- ============================================================
ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS estimated_duration INTEGER;
ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false;

-- Allow admins to update catalog items
CREATE POLICY "Admins update catalog" ON skill_catalog FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Allow admins to manage skills for any user (for R9.3)
CREATE POLICY "Admins manage member skills" ON skills FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins delete member skills" ON skills FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- Migration 010 (Phase 10): Enhanced Events Schema
-- Adds clock_in_time, event_tasks, event_equipment
-- ============================================================

-- Add clock_in_time column to events
ALTER TABLE events ADD COLUMN IF NOT EXISTS clock_in_time TIMESTAMPTZ;

-- Create event_tasks table (links events to master tasks with per-event overrides)
CREATE TABLE IF NOT EXISTS event_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  task_name TEXT NOT NULL,
  description TEXT,
  notes TEXT,
  estimated_minutes INTEGER,
  sort_order INTEGER DEFAULT 0,
  catalog_task_id UUID REFERENCES skill_catalog(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, task_name)
);

-- Create event_equipment table (links events to equipment items)
CREATE TABLE IF NOT EXISTS event_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, equipment_id)
);

-- RLS for event_tasks
ALTER TABLE event_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read event_tasks" ON event_tasks
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage event_tasks" ON event_tasks
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Admins update event_tasks" ON event_tasks
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Admins delete event_tasks" ON event_tasks
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

-- RLS for event_equipment
ALTER TABLE event_equipment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read event_equipment" ON event_equipment
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage event_equipment" ON event_equipment
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Admins delete event_equipment" ON event_equipment
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
