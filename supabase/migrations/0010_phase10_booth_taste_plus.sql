-- ============================================================================
-- BNUS Phase 10 — Together Booth, Us Taste Cards & BNUS Plus (Couple-Pass)
-- Security: 100% RLS enabled; 1 buyer unlocks BNUS Plus for BOTH partners
-- ============================================================================

-- 1. COUPLE-PASS PLAN TIER ON SPACES (1 buyer = both partners get Plus)
alter table public.spaces
  add column if not exists plan_tier text not null default 'free' check (plan_tier in ('free', 'plus')),
  add column if not exists plan_upgraded_by uuid references public.profiles(id) on delete set null,
  add column if not exists plan_expires_at timestamptz;

create or replace function public.activate_couple_pass(
  target_space_id uuid,
  billing_cycle text default 'yearly'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  expiry timestamptz;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  if billing_cycle not in ('monthly', 'yearly', 'founding') then
    raise exception 'Invalid billing cycle';
  end if;

  if not exists (
    select 1 from public.space_members sm
    join public.spaces s on s.id = sm.space_id
    where sm.space_id = target_space_id
      and sm.user_id = caller_id
      and sm.status = 'active'
      and s.status in ('active', 'solo_draft')
  ) then
    raise exception 'Not an active member of this Couple Space';
  end if;

  expiry := case
    when billing_cycle = 'monthly' then now() + interval '30 days'
    when billing_cycle = 'yearly' then now() + interval '365 days'
    else null -- founding lifetime pass
  end;

  update public.spaces
  set
    plan_tier = 'plus',
    plan_upgraded_by = caller_id,
    plan_expires_at = expiry,
    updated_at = now()
  where id = target_space_id;
end;
$$;

revoke execute on function public.activate_couple_pass(uuid, text) from anon;

-- 2. TASTE_PROFILES (Us Profile & Taste Cards — practical couple preferences)
create table if not exists public.taste_profiles (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  coffee_order text not null default '' check (char_length(coffee_order) <= 120),
  favorite_foods text not null default '' check (char_length(favorite_foods) <= 200),
  allergies text not null default '' check (char_length(allergies) <= 160),
  clothing_size text not null default '' check (char_length(clothing_size) <= 60),
  shoe_size text not null default '' check (char_length(shoe_size) <= 40),
  travel_vibe text not null default '' check (char_length(travel_vibe) <= 160),
  gift_wishlist text not null default '' check (char_length(gift_wishlist) <= 200),
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

alter table public.taste_profiles enable row level security;

create policy "taste_profiles_member_select"
  on public.taste_profiles for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = taste_profiles.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );

create policy "taste_profiles_own_write"
  on public.taste_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. BOOTH_SESSIONS (Together Booth — Synced Dual Remote Photobooth)
create table if not exists public.booth_sessions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  frame_style text not null default 'polaroid' check (frame_style in ('minimal', 'polaroid', 'film', 'pastel')),
  status text not null default 'waiting' check (status in ('waiting', 'countdown', 'captured', 'merged')),
  capture_at timestamptz,
  photo_a_url text,
  photo_b_url text,
  merged_url text,
  created_at timestamptz not null default now()
);

alter table public.booth_sessions enable row level security;

create policy "booth_sessions_member_all"
  on public.booth_sessions for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = booth_sessions.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status in ('active', 'solo_draft')
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = booth_sessions.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status in ('active', 'solo_draft')
    )
  );
