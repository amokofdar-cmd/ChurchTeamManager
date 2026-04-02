-- Phase 3: Events, clock-ins, tasks with RLS and realtime

CREATE TABLE event_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  default_tasks JSONB DEFAULT '[]',
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE events (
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

CREATE TABLE clock_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  selfie_url TEXT NOT NULL,
  clocked_in_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, user_id)
);

CREATE TABLE tasks (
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

-- Enable RLS
ALTER TABLE event_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE clock_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Templates: all read, admins create
CREATE POLICY "Authenticated read templates" ON event_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins create templates" ON event_templates FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

-- Events: all read, admins/leads create/update
CREATE POLICY "Authenticated read events" ON events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins/leads create events" ON events FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Admins/leads update events" ON events FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));

-- Clock-ins: all read, users create own
CREATE POLICY "Authenticated read clock_ins" ON clock_ins FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create own clock_in" ON clock_ins FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Tasks: all read, admins/leads/assigned update
CREATE POLICY "Authenticated read tasks" ON tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins/leads create tasks" ON tasks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead')));
CREATE POLICY "Task assignee or admin can update" ON tasks FOR UPDATE TO authenticated
  USING (
    assigned_to = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

-- Enable realtime for clock_ins and tasks
ALTER PUBLICATION supabase_realtime ADD TABLE clock_ins;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;

-- Clock-in selfie storage
INSERT INTO storage.buckets (id, name, public) VALUES ('clock-ins', 'clock-ins', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated upload clock-in selfies"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'clock-ins');

CREATE POLICY "Anyone view clock-in selfies"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'clock-ins');
