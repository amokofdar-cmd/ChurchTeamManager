-- Migration 010: Enhanced Events Schema
-- Adds clock_in_time to events, event_tasks and event_equipment join tables

-- 1. Add clock_in_time column to events
ALTER TABLE events ADD COLUMN IF NOT EXISTS clock_in_time TIMESTAMPTZ;

-- 2. Create event_tasks table (links events to master tasks with per-event overrides)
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

-- 3. Create event_equipment table (links events to equipment items)
CREATE TABLE IF NOT EXISTS event_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, equipment_id)
);

-- 4. Enable RLS on event_tasks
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

-- 5. Enable RLS on event_equipment
ALTER TABLE event_equipment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read event_equipment" ON event_equipment
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage event_equipment" ON event_equipment
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

CREATE POLICY "Admins delete event_equipment" ON event_equipment
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
