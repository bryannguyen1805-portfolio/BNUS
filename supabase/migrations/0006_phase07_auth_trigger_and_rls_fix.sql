-- ============================================================================
-- BNUS Phase 07 Live — Auto-create Profile on Signup + Non-Recursive RLS Fix
-- ============================================================================

-- 1. Helper function to check space membership without RLS self-recursion
create or replace function public.is_space_member(target_space_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.space_members sm
    where sm.space_id = target_space_id
      and sm.user_id = auth.uid()
  );
$$;

-- Replace recursive policy on space_members
drop policy if exists "space_members_select_same_space" on public.space_members;
create policy "space_members_select_same_space"
  on public.space_members for select
  using (public.is_space_member(space_id));

-- Replace profiles_select_partner to use non-recursive helper
drop policy if exists "profiles_select_partner" on public.profiles;
create policy "profiles_select_partner"
  on public.profiles for select
  using (
    deleted_at is null
    and exists (
      select 1
      from public.space_members partner
      where partner.user_id = profiles.id
        and public.is_space_member(partner.space_id)
    )
  );

-- Allow authenticated users to insert their own profile row if trigger missed
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 2. Trigger: automatically create public.profiles when a new auth.users signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  clean_username text;
  candidate_username text;
  raw_display text;
  suffix text;
begin
  raw_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'user'), '@', 1)
  );
  clean_username := lower(regexp_replace(raw_username, '[^a-z0-9._]', '', 'g'));
  if char_length(clean_username) < 3 then
    clean_username := 'bnus_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  clean_username := substr(clean_username, 1, 20);

  candidate_username := clean_username;
  if exists (select 1 from public.profiles where username = candidate_username) then
    suffix := substr(replace(new.id::text, '-', ''), 1, 4);
    candidate_username := substr(clean_username, 1, 19) || '_' || suffix;
  end if;

  raw_display := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if char_length(raw_display) = 0 then
    raw_display := candidate_username;
  end if;
  raw_display := substr(raw_display, 1, 60);

  insert into public.profiles (id, username, display_name)
  values (new.id, candidate_username, raw_display)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
