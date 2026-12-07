-- ============================================================================
-- BNUS Film Studio — Sync Partner's Favorite Film Preset per Couple Space
-- ============================================================================

alter table public.spaces
  add column if not exists film_favorites jsonb not null default '{}'::jsonb;
