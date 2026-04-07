-- Migration 010: Task system rework — add estimated_duration and is_archived to skill_catalog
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
