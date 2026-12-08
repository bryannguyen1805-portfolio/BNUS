-- ============================================================================
-- BNUS Daily Question Guess Mode — Lock Choice + Partner Guess ('a' | 'b')
-- ============================================================================

alter table public.daily_answers
  add column if not exists guessed_choice text check (guessed_choice in ('a', 'b'));

drop function if exists public.get_daily_prompt_state(uuid, date);

create or replace function public.get_daily_prompt_state(
  target_space_id uuid,
  target_date date
)
returns table (
  my_choice text,
  my_guess text,
  partner_answered boolean,
  partner_choice text,
  partner_guess text,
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
  v_my_guess text;
  v_partner_choice text;
  v_partner_guess text;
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

  select da.choice, da.guessed_choice into v_my_choice, v_my_guess
  from public.daily_answers da
  where da.space_id = target_space_id
    and da.prompt_date = target_date
    and da.user_id = caller_id
  limit 1;

  select da.choice, da.guessed_choice into v_partner_choice, v_partner_guess
  from public.daily_answers da
  where da.space_id = target_space_id
    and da.prompt_date = target_date
    and da.user_id <> caller_id
  limit 1;

  v_partner_answered := v_partner_choice is not null;
  v_both := v_my_choice is not null and v_partner_answered;

  return query select
    v_my_choice,
    v_my_guess,
    v_partner_answered,
    case when v_both then v_partner_choice else null end,
    case when v_both then v_partner_guess else null end,
    v_both,
    case when v_both then (v_my_choice = v_partner_choice) else null end;
end;
$$;

revoke execute on function public.get_daily_prompt_state(uuid, date) from anon;
