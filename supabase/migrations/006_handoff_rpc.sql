-- Atomic equipment handoff: insert handoff record + update equipment in one transaction
CREATE OR REPLACE FUNCTION handoff_equipment(
  p_equipment_id UUID,
  p_from_user_id UUID,
  p_to_user_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_photo_url TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_handoff_id UUID;
  v_new_status TEXT;
BEGIN
  -- Insert handoff record
  INSERT INTO equipment_handoffs (equipment_id, from_user_id, to_user_id, notes, photo_url)
  VALUES (p_equipment_id, p_from_user_id, p_to_user_id, p_notes, p_photo_url)
  RETURNING id INTO v_handoff_id;

  -- Determine new status
  v_new_status := CASE WHEN p_to_user_id IS NOT NULL THEN 'in_use' ELSE 'available' END;

  -- Update equipment holder atomically
  UPDATE equipment
  SET current_holder_id = p_to_user_id,
      status = v_new_status,
      updated_at = now()
  WHERE id = p_equipment_id;

  RETURN v_handoff_id;
END;
$$;
