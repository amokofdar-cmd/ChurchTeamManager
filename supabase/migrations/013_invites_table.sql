-- Phase 14-04: Team invite tracking
-- Tracks pending/accepted invites for the Team directory UI.

CREATE TABLE team_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  invited_by UUID REFERENCES profiles(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ DEFAULT now(),
  accepted_at TIMESTAMPTZ
);

CREATE INDEX team_invites_status_idx ON team_invites(status);
CREATE INDEX team_invites_email_idx ON team_invites(email);

ALTER TABLE team_invites ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read invites (admins see pending; members
-- see accepted invites as audit trail; there is no PII beyond email).
CREATE POLICY "Authenticated read team_invites"
  ON team_invites FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can create invites.
CREATE POLICY "Admins create team_invites"
  ON team_invites FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can update invite state (e.g., mark accepted manually).
-- Accept-on-signup is handled by a trigger on auth.users below.
CREATE POLICY "Admins update team_invites"
  ON team_invites FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- When a new user signs up with an email that has a pending invite,
-- automatically mark the invite as accepted.
CREATE OR REPLACE FUNCTION public.accept_team_invite_on_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.team_invites
  SET status = 'accepted', accepted_at = now()
  WHERE LOWER(email) = LOWER(NEW.email) AND status = 'pending';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_accept_invite ON auth.users;
CREATE TRIGGER on_auth_user_created_accept_invite
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.accept_team_invite_on_signup();
