-- ============================================================================
-- BNUS Phase 08 — Daily Rituals & Micro-Presence
-- 08.1 Daily Question (Server-enforced Blind Mutual Reveal)
-- 08.2 Today's Frame (Dual Daily Photo + 4 Curated Frames)
-- 08.3 Weekly Rhythm & Daily Touch Counter
-- Security: 100% RLS enabled; partner choice NEVER exposed before both answer
-- ============================================================================

-- 1. DAILY_ANSWERS (This or That — blind mutual reveal)
create table if not exists public.daily_answers (
  space_id uuid not null references public.spaces(id) on delete cascade,
  prompt_date date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  choice text not null check (choice in ('a', 'b')),
  created_at timestamptz not null default now(),
  primary key (space_id, prompt_date, user_id)
);

alter table public.daily_answers enable row level security;

-- Users can ONLY read their own row directly (prevents snooping partner's answer before both pick!)
create policy "daily_answers_select_own_only"
  on public.daily_answers for select
  using (auth.uid() = user_id);

create policy "daily_answers_upsert_own_active_member"
  on public.daily_answers for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = daily_answers.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = daily_answers.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- Server-enforced Mutual Reveal RPC: partner_choice is strictly NULL until BOTH answered
create or replace function public.get_daily_prompt_state(
  target_space_id uuid,
  target_date date
)
returns table (
  my_choice text,
  partner_answered boolean,
  partner_choice text,
  both_answered boolean,
  matched boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  v_my_choice text;
  v_partner_choice text;
  v_partner_answered boolean := false;
  v_both boolean := false;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.space_members sm
    join public.spaces s on s.id = sm.space_id
    where sm.space_id = target_space_id
      and sm.user_id = caller_id
      and sm.status = 'active'
      and s.status = 'active'
  ) then
    raise exception 'Not an active member of this Couple Space';
  end if;

  select da.choice into v_my_choice
  from public.daily_answers da
  where da.space_id = target_space_id
    and da.prompt_date = target_date
    and da.user_id = caller_id
  limit 1;

  select da.choice into v_partner_choice
  from public.daily_answers da
  where da.space_id = target_space_id
    and da.prompt_date = target_date
    and da.user_id <> caller_id
  limit 1;

  v_partner_answered := v_partner_choice is not null;
  v_both := (v_my_choice is not null) and v_partner_answered;

  return query select
    v_my_choice,
    v_partner_answered,
    case when v_both then v_partner_choice else null end,
    v_both,
    case when v_both then (v_my_choice = v_partner_choice) else null end;
end;
$$;

revoke execute on function public.get_daily_prompt_state(uuid, date) from anon;

-- 2. DAILY_FRAMES (Today's Frame — 1 photo per partner per day + Curated Frame style)
create table if not exists public.daily_frames (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  frame_date date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  image_url text not null,
  drive_file_id text,
  frame_style text not null default 'minimal' check (frame_style in ('minimal', 'polaroid', 'film', 'pastel')),
  caption text not null default '' check (char_length(caption) <= 200),
  reaction text,
  saved_to_memory boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (space_id, frame_date, user_id)
);

alter table public.daily_frames enable row level security;

create policy "daily_frames_member_select"
  on public.daily_frames for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = daily_frames.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );

create policy "daily_frames_own_write"
  on public.daily_frames for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = daily_frames.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

create policy "daily_frames_member_update"
  on public.daily_frames for update
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = daily_frames.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = daily_frames.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- 3. SPACE_RHYTHMS (Weekly Rhythm + Daily Pulse/Micro-Burst Energy Counter)
create table if not exists public.space_rhythms (
  space_id uuid not null references public.spaces(id) on delete cascade,
  rhythm_date date not null,
  completed_rituals int not null default 0,
  touch_count int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (space_id, rhythm_date)
);

alter table public.space_rhythms enable row level security;

create policy "space_rhythms_member_all"
  on public.space_rhythms for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = space_rhythms.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = space_rhythms.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

create or replace function public.increment_space_touch(
  target_space_id uuid,
  target_date date,
  delta int default 1
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  next_count int;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.space_members sm
    join public.spaces s on s.id = sm.space_id
    where sm.space_id = target_space_id
      and sm.user_id = caller_id
      and sm.status = 'active'
      and s.status = 'active'
  ) then
    raise exception 'Not an active member';
  end if;

  insert into public.space_rhythms (space_id, rhythm_date, completed_rituals, touch_count, updated_at)
  values (target_space_id, target_date, 1, greatest(1, least(delta, 10)), now())
  on conflict (space_id, rhythm_date)
  do update set
    touch_count = space_rhythms.touch_count + greatest(1, least(delta, 10)),
    completed_rituals = greatest(space_rhythms.completed_rituals, 1),
    updated_at = now()
  returning touch_count into next_count;

  return next_count;
end;
$$;

revoke execute on function public.increment_space_touch(uuid, date, int) from anon;
