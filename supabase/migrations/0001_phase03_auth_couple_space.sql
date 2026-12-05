-- ============================================================================
-- BNUS Phase 03 — Auth Profiles, Couple Space, Mutual Pairing & 9A Lifecycle
-- Single Source of Truth (Web PWA + future iOS/Android)
-- Security: Row-Level Security (RLS) enabled on ALL tables; Anti-Enumeration
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. PROFILES (1B Email Auth + Account-synced locale/theme + 9A 14-day soft delete)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9._]{3,24}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  avatar_url text,
  locale text not null default 'vi' check (locale in ('vi', 'en')),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  plan_tier text not null default 'free' check (plan_tier in ('free', 'plus')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can read their own profile (even if pending deletion to allow cancel within 14d)
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

-- Users can update only their own active profile
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id and deleted_at is null)
  with check (auth.uid() = id);

-- 2. SPACES (Couple-first MVP; extensible to friends/groups later via space_type)
create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  space_type text not null default 'couple' check (space_type in ('couple', 'friends')),
  status text not null default 'active' check (status in ('active', 'archived')),
  relationship_start_date date,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.spaces enable row level security;

-- 3. SPACE_MEMBERS (Active membership gate for all Couple Space data)
create table if not exists public.space_members (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'partner' check (role in ('partner', 'member')),
  status text not null default 'active' check (status in ('active', 'left')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (space_id, user_id)
);

alter table public.space_members enable row level security;

-- Members can read spaces they belong to (active or archived within 30d export window)
create policy "spaces_select_member"
  on public.spaces for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = spaces.id
        and sm.user_id = auth.uid()
    )
  );

create policy "space_members_select_same_space"
  on public.space_members for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = space_members.space_id
        and sm.user_id = auth.uid()
    )
  );

-- Active partners can read each other's public profile inside the same Couple Space
create policy "profiles_select_partner"
  on public.profiles for select
  using (
    deleted_at is null
    and exists (
      select 1
      from public.space_members me
      join public.space_members partner on partner.space_id = me.space_id
      where me.user_id = auth.uid()
        and partner.user_id = profiles.id
    )
  );

-- 4. INVITATIONS (Method A: Username Request & Method B: 8-char 24h Invite Code)
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('username_request', 'invite_code')),
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid references public.profiles(id) on delete cascade,
  code text unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'revoked', 'expired')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (invitee_id is null or invitee_id <> inviter_id)
);

alter table public.invitations enable row level security;

create policy "invitations_select_involved"
  on public.invitations for select
  using (auth.uid() = inviter_id or auth.uid() = invitee_id);

-- ============================================================================
-- RPCs (SECURITY DEFINER with strict auth.uid() checks & Anti-Enumeration)
-- ============================================================================

-- Exact-match username lookup (NO wildcard enumeration, NO email/PII leaked)
create or replace function public.search_profile_by_username(q text)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized text := lower(regexp_replace(trim(coalesce(q, '')), '^@', ''));
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if char_length(normalized) < 3 then
    return;
  end if;

  return query
  select p.id, p.username, p.display_name, p.avatar_url
  from public.profiles p
  where p.username = normalized
    and p.deleted_at is null
    and p.id <> auth.uid()
  limit 1;
end;
$$;

-- Create Method A username request (blocks self-invite and already-paired users)
create or replace function public.create_username_request(target_user_id uuid)
returns public.invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  inv public.invitations;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;
  if target_user_id = caller_id then
    raise exception 'Cannot invite yourself';
  end if;

  if exists (
    select 1 from public.space_members sm
    join public.spaces s on s.id = sm.space_id
    where sm.user_id in (caller_id, target_user_id)
      and sm.status = 'active'
      and s.status = 'active'
      and s.space_type = 'couple'
  ) then
    raise exception 'One of the users is already in an active Couple Space';
  end if;

  insert into public.invitations (kind, inviter_id, invitee_id, status, expires_at)
  values ('username_request', caller_id, target_user_id, 'pending', now() + interval '7 days')
  returning * into inv;

  return inv;
end;
$$;

-- Create Method B 8-char invite code (BNUS-XXXX-XXXX, 24h expiry, auto-revokes previous active code)
create or replace function public.create_invite_code()
returns public.invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw_code text := '';
  i int;
  formatted_code text;
  inv public.invitations;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  -- Revoke any previous pending invite code for this user (max 1 active code)
  update public.invitations
  set status = 'revoked', responded_at = now()
  where inviter_id = caller_id
    and kind = 'invite_code'
    and status = 'pending';

  for i in 1..8 loop
    raw_code := raw_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  formatted_code := 'BNUS-' || substr(raw_code, 1, 4) || '-' || substr(raw_code, 5, 4);

  insert into public.invitations (kind, inviter_id, code, status, expires_at)
  values ('invite_code', caller_id, formatted_code, 'pending', now() + interval '24 hours')
  returning * into inv;

  return inv;
end;
$$;

-- Revoke pending invitation (only inviter)
create or replace function public.revoke_invitation(inv_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.invitations
  set status = 'revoked', responded_at = now()
  where id = inv_id
    and inviter_id = auth.uid()
    and status = 'pending';
end;
$$;

-- Decline pending username request (only invitee)
create or replace function public.decline_invitation(inv_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.invitations
  set status = 'declined', responded_at = now()
  where id = inv_id
    and invitee_id = auth.uid()
    and status = 'pending';
end;
$$;

-- Mutual 2-way acceptance: creates Couple Space inside atomic transaction
create or replace function public.accept_invitation(inv_id_or_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  inv public.invitations;
  new_space_id uuid;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  select * into inv
  from public.invitations
  where status = 'pending'
    and expires_at > now()
    and (
      id::text = trim(inv_id_or_code)
      or upper(code) = upper(trim(inv_id_or_code))
    )
  for update;

  if not found then
    raise exception 'Invitation is invalid, expired, or already used';
  end if;
  if inv.inviter_id = caller_id then
    raise exception 'Cannot accept your own invitation';
  end if;
  if inv.invitee_id is not null and inv.invitee_id <> caller_id then
    raise exception 'Invitation is addressed to another user';
  end if;

  if exists (
    select 1 from public.space_members sm
    join public.spaces s on s.id = sm.space_id
    where sm.user_id in (inv.inviter_id, caller_id)
      and sm.status = 'active'
      and s.status = 'active'
      and s.space_type = 'couple'
  ) then
    raise exception 'Already paired in an active Couple Space';
  end if;

  insert into public.spaces (space_type, status)
  values ('couple', 'active')
  returning id into new_space_id;

  insert into public.space_members (space_id, user_id, role, status)
  values
    (new_space_id, inv.inviter_id, 'partner', 'active'),
    (new_space_id, caller_id, 'partner', 'active');

  update public.invitations
  set status = 'accepted', invitee_id = caller_id, responded_at = now()
  where id = inv.id;

  return new_space_id;
end;
$$;

-- Policy 9A: Leave Couple Space (immediate archive read-only 30d)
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

  update public.space_members
  set status = 'left', left_at = now()
  where space_id = target_space_id
    and user_id = auth.uid();

  update public.spaces
  set status = 'archived', archived_at = now(), updated_at = now()
  where id = target_space_id;
end;
$$;

-- Policy 9A: Request Account Deletion (hidden immediately, 14-day recovery window)
create or replace function public.request_account_deletion()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  active_space_id uuid;
begin
  select sm.space_id into active_space_id
  from public.space_members sm
  join public.spaces s on s.id = sm.space_id
  where sm.user_id = auth.uid()
    and sm.status = 'active'
    and s.status = 'active'
  limit 1;

  if active_space_id is not null then
    perform public.leave_couple_space(active_space_id);
  end if;

  update public.profiles
  set deleted_at = now(), updated_at = now()
  where id = auth.uid();
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set deleted_at = null, updated_at = now()
  where id = auth.uid()
    and deleted_at is not null
    and deleted_at > now() - interval '14 days';
end;
$$;
