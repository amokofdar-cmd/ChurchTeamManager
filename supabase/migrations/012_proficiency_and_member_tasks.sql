-- Migration 012: Update proficiency model to can_do/can_help/cant_do
-- and allow members to insert into skill_catalog

-- 1. Migrate existing proficiency values BEFORE changing constraint
UPDATE skills SET proficiency = 'can_do' WHERE proficiency = 'expert';
UPDATE skills SET proficiency = 'can_help' WHERE proficiency = 'intermediate';
UPDATE skills SET proficiency = 'cant_do' WHERE proficiency = 'beginner';

-- 2. Update the DEFAULT to new value
ALTER TABLE skills ALTER COLUMN proficiency SET DEFAULT 'can_help';

-- 3. Drop old CHECK constraint and add new one
ALTER TABLE skills DROP CONSTRAINT IF EXISTS skills_proficiency_check;
ALTER TABLE skills ADD CONSTRAINT skills_proficiency_check
  CHECK (proficiency IN ('can_do', 'can_help', 'cant_do'));

-- 4. Allow members to INSERT into skill_catalog (previously admin-only)
DROP POLICY IF EXISTS "Admins create catalog" ON skill_catalog;
CREATE POLICY "Members create catalog" ON skill_catalog FOR INSERT TO authenticated
  WITH CHECK (true);
