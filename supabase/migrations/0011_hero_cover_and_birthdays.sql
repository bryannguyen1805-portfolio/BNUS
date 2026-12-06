-- ============================================================================
-- BNUS V2.1 — Sync Couple Cover Wallpaper, Ring Position & Birthdays across devices
-- ============================================================================

alter table public.spaces
  add column if not exists cover_photo_url text,
  add column if not exists ring_position text not null default 'top' check (ring_position in ('top', 'center', 'bottom'));

alter table public.profiles
  add column if not exists birthday date;

-- Allow active Couple Space members to update their space's cover_photo_url & ring_position
drop policy if exists "spaces_update_member_cover" on public.spaces;
create policy "spaces_update_member_cover"
  on public.spaces for update
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = spaces.id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = spaces.id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );
