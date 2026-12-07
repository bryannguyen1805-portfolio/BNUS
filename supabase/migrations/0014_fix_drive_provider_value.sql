-- Migration 0014: Fix provider check value in upsert_space_drive_secret ('byo-google-drive')

CREATE OR REPLACE FUNCTION public.upsert_space_drive_secret(
  target_space_id uuid,
  p_encrypted_refresh_token text,
  p_drive_folder_id text,
  p_connected_email text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_space_member(target_space_id) THEN
    RAISE EXCEPTION 'Not a member of this couple space';
  END IF;

  INSERT INTO public.space_drive_secrets (
    space_id,
    encrypted_refresh_token,
    drive_folder_id,
    connected_email,
    connected_by,
    updated_at
  )
  VALUES (
    target_space_id,
    p_encrypted_refresh_token,
    p_drive_folder_id,
    p_connected_email,
    auth.uid(),
    now()
  )
  ON CONFLICT (space_id) DO UPDATE SET
    encrypted_refresh_token = EXCLUDED.encrypted_refresh_token,
    drive_folder_id = EXCLUDED.drive_folder_id,
    connected_email = EXCLUDED.connected_email,
    connected_by = auth.uid(),
    updated_at = now();

  INSERT INTO public.space_storage_configs (
    space_id,
    provider,
    drive_folder_id,
    drive_folder_name,
    preserve_original,
    connected_by,
    connected_at,
    connected_email
  )
  VALUES (
    target_space_id,
    'byo-google-drive',
    p_drive_folder_id,
    'BNUS Memories',
    true,
    auth.uid(),
    now(),
    p_connected_email
  )
  ON CONFLICT (space_id) DO UPDATE SET
    provider = 'byo-google-drive',
    drive_folder_id = EXCLUDED.drive_folder_id,
    connected_by = auth.uid(),
    connected_at = now(),
    connected_email = EXCLUDED.connected_email;
END;
$$;
