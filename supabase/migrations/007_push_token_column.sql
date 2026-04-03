-- Add push_token column to profiles for push notification delivery
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS push_token TEXT;
