-- ============================================================================
-- BNUS Phase 04 — Milestones, 2A Two-Way Start Date Proposals & Couple Moods
-- Security: Row-Level Security (RLS) enabled on ALL tables
-- Policy 2A: Max 1 pending proposal per Couple Space; cannot self-approve
-- ============================================================================

-- 1. MILESTONES (Custom birthdays, special dates; recurring or one-time)
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  milestone_date date not null,
  recurring boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.milestones enable row level security;

create policy "milestones_member_all"
  on public.milestones for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = milestones.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = milestones.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- 2. START_DATE_PROPOSALS (Policy 2A — Two-way confirmation)
create table if not exists public.start_date_proposals (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  proposed_by uuid not null references public.profiles(id) on delete cascade,
  proposed_date date not null check (proposed_date <= current_date),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

-- Enforce max 1 pending proposal per Couple Space at any time
create unique index if not exists idx_one_pending_proposal_per_space
  on public.start_date_proposals (space_id)
  where status = 'pending';

alter table public.start_date_proposals enable row level security;

create policy "proposals_member_select"
  on public.start_date_proposals for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = start_date_proposals.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );

-- 3. COUPLE_MOODS (1-tap current mood per partner)
create table if not exists public.couple_moods (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mood text not null check (mood in ('happy', 'missing_you', 'relaxed', 'focused', 'excited', 'need_hug')),
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

alter table public.couple_moods enable row level security;

create policy "moods_member_select"
  on public.couple_moods for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = couple_moods.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );

create policy "moods_own_upsert"
  on public.couple_moods for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- RPCs for Policy 2A Two-Way Start Date Confirmation
-- ============================================================================

create or replace function public.propose_start_date(target_space_id uuid, new_date date)
returns public.start_date_proposals
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  prop public.start_date_proposals;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;
  if new_date > current_date then
    raise exception 'Start date cannot be in the future';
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

  -- Cancel any previous pending proposal in this space
  update public.start_date_proposals
  set status = 'cancelled', responded_at = now()
  where space_id = target_space_id and status = 'pending';

  insert into public.start_date_proposals (space_id, proposed_by, proposed_date, status)
  values (target_space_id, caller_id, new_date, 'pending')
  returning * into prop;

  return prop;
end;
$$;

create or replace function public.respond_start_date_proposal(proposal_id uuid, decision text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  prop public.start_date_proposals;
begin
  if decision not in ('accepted', 'declined', 'cancelled') then
    raise exception 'Invalid decision';
  end if;

  select * into prop
  from public.start_date_proposals
  where id = proposal_id and status = 'pending'
  for update;

  if not found then
    raise exception 'Pending proposal not found';
  end if;

  if decision = 'cancelled' then
    if prop.proposed_by <> caller_id then
      raise exception 'Only proposer can cancel';
    end if;
  else
    -- Partner must be a different active member in the same space
    if prop.proposed_by = caller_id then
      raise exception 'Cannot self-approve your own start date proposal';
    end if;
    if not exists (
      select 1 from public.space_members
      where space_id = prop.space_id and user_id = caller_id and status = 'active'
    ) then
      raise exception 'Not an active member';
    end if;
  end if;

  update public.start_date_proposals
  set status = decision, responded_at = now()
  where id = prop.id;

  if decision = 'accepted' then
    update public.spaces
    set relationship_start_date = prop.proposed_date, updated_at = now()
    where id = prop.space_id;
  end if;
end;
$$;
