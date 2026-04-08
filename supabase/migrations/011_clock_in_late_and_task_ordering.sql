-- Phase 11: Clock-In Late Detection + Task Ordering
-- Add clock_in_time to events (may already exist from phase 10, use IF NOT EXISTS)
ALTER TABLE events ADD COLUMN IF NOT EXISTS clock_in_time TIMESTAMPTZ;

-- Add late_status to clock_ins for tracking on-time vs late arrivals
ALTER TABLE clock_ins ADD COLUMN IF NOT EXISTS late_status TEXT DEFAULT 'on_time' CHECK (late_status IN ('on_time', 'approved_late', 'unapproved_late'));

-- Add execution_mode to tasks for parallel/sequential ordering
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS execution_mode TEXT DEFAULT 'parallel' CHECK (execution_mode IN ('parallel', 'sequential'));
