-- ============================================================================
-- BNUS Phase 06 — Voluntary Location Shares (3A/4A/5A) & Saved Food Pins (6A)
-- Security: Row-Level Security (RLS) enabled on ALL tables
-- Privacy 5A: NO location history table; single last_known_location row per user
--             Turning OFF immediately wipes lat/lng to NULL
-- ============================================================================

-- 1. LOCATION_SHARES (1 row per active member — overwrites in place, zero history)
create table if not exists public.location_shares (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  precision_mode text not null default 'off' check (precision_mode in ('off', 'approximate', 'exact')),
  lat double precision,
  lng double precision,
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id),
  check (
    (precision_mode = 'off' and lat is null and lng is null)
    or (precision_mode in ('approximate', 'exact'))
  )
);

alter table public.location_shares enable row level security;

-- Only active members of the same active Couple Space can read shared locations
create policy "location_shares_member_select"
  on public.location_shares for select
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = location_shares.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- Each user strictly controls ONLY their own row
create policy "location_shares_own_write"
  on public.location_shares for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. SAVED_PLACES (6A — Shared food spots & meaningful locations)
create table if not exists public.saved_places (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  district text not null default '',
  lat double precision not null,
  lng double precision not null,
  status text not null default 'want' check (status in ('want', 'tried')),
  note text not null default '' check (char_length(note) <= 500),
  google_maps_url text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.saved_places enable row level security;

create policy "saved_places_member_all"
  on public.saved_places for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = saved_places.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = saved_places.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- RPC: Unilateral location sharing update (wipes coordinates immediately when 'off')
create or replace function public.set_location_sharing(
  target_space_id uuid,
  new_precision text,
  new_lat double precision default null,
  new_lng double precision default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;
  if new_precision not in ('off', 'approximate', 'exact') then
    raise exception 'Invalid precision mode';
  end if;

  if new_precision = 'off' then
    insert into public.location_shares (space_id, user_id, precision_mode, lat, lng, updated_at)
    values (target_space_id, caller_id, 'off', null, null, now())
    on conflict (space_id, user_id)
    do update set precision_mode = 'off', lat = null, lng = null, updated_at = now();
  else
    insert into public.location_shares (space_id, user_id, precision_mode, lat, lng, updated_at)
    values (target_space_id, caller_id, new_precision, new_lat, new_lng, now())
    on conflict (space_id, user_id)
    do update set precision_mode = new_precision, lat = new_lat, lng = new_lng, updated_at = now();
  end if;
end;
$$;

-- Strengthen Phase 03 leave_couple_space to immediately wipe location_shares (Policy 9A + 5A)
create or replace function public.leave_couple_space(target_space_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.space_members
    where space_id = target_space_id
      and user_id = auth.uid()
      and status = 'active'
  ) then
    raise exception 'Not an active member of this Couple Space';
  end if;

  delete from public.location_shares
  where space_id = target_space_id
    and user_id = auth.uid();

  update public.space_members
  set status = 'left', left_at = now()
  where space_id = target_space_id
    and user_id = auth.uid();

  update public.spaces
  set status = 'archived', archived_at = now(), updated_at = now()
  where id = target_space_id;
end;
$$;
