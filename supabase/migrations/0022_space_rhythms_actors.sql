-- Track which partners interacted on each rhythm_date so TikTok-style couple streak
-- requires both partners to interact to ignite the full flame.
alter table public.space_rhythms
  add column if not exists actor_ids uuid[] not null default '{}';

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

  insert into public.space_rhythms (space_id, rhythm_date, completed_rituals, touch_count, actor_ids, updated_at)
  values (target_space_id, target_date, 1, greatest(1, least(delta, 10)), array[caller_id], now())
  on conflict (space_id, rhythm_date)
  do update set
    touch_count = space_rhythms.touch_count + greatest(1, least(delta, 10)),
    completed_rituals = greatest(space_rhythms.completed_rituals, 1),
    actor_ids = case
      when caller_id = any(space_rhythms.actor_ids) then space_rhythms.actor_ids
      else array_append(space_rhythms.actor_ids, caller_id)
    end,
    updated_at = now()
  returning touch_count into next_count;

  return next_count;
end;
$$;

revoke execute on function public.increment_space_touch(uuid, date, int) from anon;
