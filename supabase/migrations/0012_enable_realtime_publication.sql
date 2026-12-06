-- Migration 0012: Enable Supabase Realtime publication for couple-sync tables
-- Covers Hero (spaces, profiles), Together/Days (milestones, couple_moods, start_date_proposals, companion_pets, love_letters, taste_profiles),
-- Today's Rituals (daily_frames, daily_answers, space_rhythms), Map (saved_places, location_shares), Memories (memories, memory_media), and Notifications.

DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'spaces',
    'profiles',
    'milestones',
    'couple_moods',
    'start_date_proposals',
    'companion_pets',
    'love_letters',
    'taste_profiles',
    'daily_frames',
    'daily_answers',
    'space_rhythms',
    'memories',
    'memory_media',
    'saved_places',
    'location_shares',
    'notifications'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
