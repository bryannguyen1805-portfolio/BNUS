-- Migration 0013: Server-side Google Drive BYO Storage secrets & metadata
-- Allows 1 partner to connect Google Drive once and both partners in the Couple Space
-- to upload/view images seamlessly via Next.js server proxy without storing image blobs on Supabase.

ALTER TABLE public.space_storage_configs
  ADD COLUMN IF NOT EXISTS connected_email text;

CREATE TABLE IF NOT EXISTS public.space_drive_secrets (
  space_id uuid PRIMARY KEY REFERENCES public.spaces(id) ON DELETE CASCADE,
  encrypted_refresh_token text NOT NULL,
  drive_folder_id text NOT NULL,
  connected_email text,
  connected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.space_drive_secrets ENABLE ROW LEVEL SECURITY;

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
    'google_drive',
    p_drive_folder_id,
    'BNUS Memories',
    true,
    auth.uid(),
    now(),
    p_connected_email
  )
  ON CONFLICT (space_id) DO UPDATE SET
    provider = 'google_drive',
    drive_folder_id = EXCLUDED.drive_folder_id,
    connected_by = auth.uid(),
    connected_at = now(),
    connected_email = EXCLUDED.connected_email;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_space_drive_secret(target_space_id uuid)
RETURNS TABLE (
  encrypted_refresh_token text,
  drive_folder_id text,
  connected_email text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_space_member(target_space_id) THEN
    RAISE EXCEPTION 'Not a member of this couple space';
  END IF;

  RETURN QUERY
  SELECT s.encrypted_refresh_token, s.drive_folder_id, s.connected_email
  FROM public.space_drive_secrets s
  WHERE s.space_id = target_space_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_space_drive_secret(target_space_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_space_member(target_space_id) THEN
    RAISE EXCEPTION 'Not a member of this couple space';
  END IF;

  DELETE FROM public.space_drive_secrets WHERE space_id = target_space_id;

  UPDATE public.space_storage_configs
  SET drive_folder_id = NULL,
      connected_email = NULL
  WHERE space_id = target_space_id;
END;
$$;
