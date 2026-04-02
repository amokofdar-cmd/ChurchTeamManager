-- Phase 4: Skills database with RLS

CREATE TABLE skill_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('Audio', 'Visual', 'Lighting', 'Music', 'Setup', 'Technical')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) NOT NULL,
  skill_name TEXT NOT NULL,
  proficiency TEXT NOT NULL DEFAULT 'beginner' CHECK (proficiency IN ('beginner', 'intermediate', 'expert')),
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, skill_name)
);

-- Enable RLS
ALTER TABLE skill_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

-- Catalog: all read, admins create
CREATE POLICY "Authenticated read catalog" ON skill_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins create catalog" ON skill_catalog FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Skills: all read, users manage own, admins verify any
CREATE POLICY "Authenticated read skills" ON skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own skills" ON skills FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own skills" ON skills FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Admins verify skills" ON skills FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Users delete own skills" ON skills FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Seed predefined skills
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
  ('Troubleshooting', 'Technical', 'General technical problem solving');
