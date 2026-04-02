-- Phase 2: Equipment inventory tables with RLS

CREATE TABLE equipment (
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

CREATE TABLE equipment_handoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  from_user_id UUID REFERENCES profiles(id),
  to_user_id UUID REFERENCES profiles(id),
  notes TEXT,
  photo_url TEXT,
  handed_off_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_handoffs ENABLE ROW LEVEL SECURITY;

-- Equipment: all authenticated can read
CREATE POLICY "Authenticated users can read equipment"
  ON equipment FOR SELECT TO authenticated
  USING (true);

-- Equipment: admins and leads can create
CREATE POLICY "Admins and leads can create equipment"
  ON equipment FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

-- Equipment: admins and leads can update
CREATE POLICY "Admins and leads can update equipment"
  ON equipment FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

-- Equipment: members can update current_holder_id during handoff
CREATE POLICY "Members can handoff equipment"
  ON equipment FOR UPDATE TO authenticated
  USING (current_holder_id = auth.uid());

-- Handoffs: all authenticated can read
CREATE POLICY "Authenticated users can read handoffs"
  ON equipment_handoffs FOR SELECT TO authenticated
  USING (true);

-- Handoffs: authenticated users can create
CREATE POLICY "Authenticated users can create handoffs"
  ON equipment_handoffs FOR INSERT TO authenticated
  WITH CHECK (true);

-- Equipment storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('equipment', 'equipment', true);

CREATE POLICY "Authenticated users can upload equipment photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'equipment');

CREATE POLICY "Authenticated users can update equipment photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'equipment');

CREATE POLICY "Anyone can view equipment photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'equipment');
