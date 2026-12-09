-- Phase 1 (Milestone 1.1): Ourhome shared wallet (love_hearts), room unlocks, and 2-partner Chibi profiles

create table if not exists public.ourhome_spaces (
  space_id uuid primary key references public.spaces(id) on delete cascade,
  love_hearts int not null default 120 check (love_hearts >= 0),
  unlocked_rooms text[] not null default array['lounge'],
  owned_items text[] not null default '{}',
  placed_items jsonb not null default '[]'::jsonb,
  chapter_step int not null default 0,
  daily_heart_ledger jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.ourhome_spaces enable row level security;

create policy "ourhome_spaces_member_all"
  on public.ourhome_spaces for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = ourhome_spaces.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = ourhome_spaces.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

create table if not exists public.ourhome_chibis (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  skin_tone text not null default 'warm',
  hair_style text not null default 'short_soft',
  hair_color text not null default '#2B2220',
  outfit text not null default 'pastel_tee',
  accessory text not null default 'none',
  updated_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

alter table public.ourhome_chibis enable row level security;

create policy "ourhome_chibis_member_all"
  on public.ourhome_chibis for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = ourhome_chibis.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = ourhome_chibis.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

create or replace function public.grant_ourhome_hearts(
  target_space_id uuid,
  source_kind text,
  target_date date,
  amount int,
  daily_cap int default null
)
returns table (
  love_hearts int,
  granted int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  v_ledger jsonb;
  v_ledger_key text;
  v_prev_used int := 0;
  v_allowed int := greatest(0, least(amount, 200));
  v_next_hearts int;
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

  insert into public.ourhome_spaces (space_id)
  values (target_space_id)
  on conflict (space_id) do nothing;

  select os.daily_heart_ledger
  into v_ledger
  from public.ourhome_spaces os
  where os.space_id = target_space_id
  for update;

  v_ledger_key := to_char(target_date, 'YYYY-MM-DD') || ':' || coalesce(source_kind, 'other');
  v_prev_used := coalesce((v_ledger ->> v_ledger_key)::int, 0);

  if daily_cap is not null and daily_cap >= 0 then
    v_allowed := greatest(0, least(v_allowed, daily_cap - v_prev_used));
  end if;

  update public.ourhome_spaces os
  set
    love_hearts = os.love_hearts + v_allowed,
    daily_heart_ledger = jsonb_set(
      coalesce(os.daily_heart_ledger, '{}'::jsonb),
      array[v_ledger_key],
      to_jsonb(v_prev_used + v_allowed),
      true
    ),
    updated_at = now()
  where os.space_id = target_space_id
  returning os.love_hearts into v_next_hearts;

  return query select v_next_hearts, v_allowed;
end;
$$;

revoke execute on function public.grant_ourhome_hearts(uuid, text, date, int, int) from anon;
