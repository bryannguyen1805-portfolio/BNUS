-- ============================================================================
-- BNUS Map — Categorize Saved Places into Food ('food') vs Drink ('drink')
-- ============================================================================

alter table public.saved_places
  add column if not exists category text not null default 'food'
  check (category in ('food', 'drink'));
