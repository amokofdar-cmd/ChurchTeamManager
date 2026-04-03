-- Fix storage policies: restrict uploads to user's own path
-- Addresses CSO findings #1 and #2 from 2026-04-02 audit

-- Fix clock-in selfie uploads: users can only upload to their own user folder
-- Path format: events/{eventId}/{userId}.jpg — restrict on userId segment
DROP POLICY IF EXISTS "Authenticated upload clock-in selfies" ON storage.objects;
CREATE POLICY "Authenticated upload clock-in selfies"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'clock-ins'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

-- Fix equipment photo uploads: restrict to admin/lead roles matching table policy
DROP POLICY IF EXISTS "Authenticated users can upload equipment photos" ON storage.objects;
CREATE POLICY "Admins and leads can upload equipment photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'equipment'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );

-- Fix equipment photo updates: restrict to admin/lead roles
DROP POLICY IF EXISTS "Authenticated users can update equipment photos" ON storage.objects;
CREATE POLICY "Admins and leads can update equipment photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'equipment'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'lead'))
  );
