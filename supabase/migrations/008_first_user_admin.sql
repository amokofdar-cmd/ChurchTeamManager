-- First registered user automatically becomes admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  user_count INTEGER;
  new_role TEXT;
BEGIN
  SELECT count(*) INTO user_count FROM public.profiles;
  new_role := CASE WHEN user_count = 0 THEN 'admin' ELSE 'member' END;

  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New Member'),
    NEW.raw_user_meta_data->>'avatar_url',
    new_role
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
