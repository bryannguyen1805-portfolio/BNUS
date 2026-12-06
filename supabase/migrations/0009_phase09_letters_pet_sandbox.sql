-- ============================================================================
-- BNUS Phase 09 — Time Capsule Letters, BNUS Companion Pet & Pre-pair Sandbox
-- Security: 100% RLS enabled; Time Capsule body_text strictly locked server-side
-- ============================================================================

-- 1. PRE-PAIR SANDBOX: Allow 'solo_draft' spaces that seamlessly upgrade to 'active' on pairing
alter table public.spaces drop constraint if exists spaces_status_check;
alter table public.spaces add constraint spaces_status_check
  check (status in ('solo_draft', 'active', 'archived'));

create or replace function public.start_solo_sandbox()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  existing_space_id uuid;
  new_space_id uuid;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  -- Return existing active or solo_draft space if already present
  select sm.space_id into existing_space_id
  from public.space_members sm
  join public.spaces s on s.id = sm.space_id
  where sm.user_id = caller_id
    and sm.status = 'active'
    and s.status in ('active', 'solo_draft')
  order by (s.status = 'active') desc, s.created_at desc
  limit 1;

  if existing_space_id is not null then
    return existing_space_id;
  end if;

  insert into public.spaces (space_type, status, relationship_start_date)
  values ('couple', 'solo_draft', current_date)
  returning id into new_space_id;

  insert into public.space_members (space_id, user_id, role, status)
  values (new_space_id, caller_id, 'partner', 'active');

  return new_space_id;
end;
$$;

revoke execute on function public.start_solo_sandbox() from anon;

-- Upgrade accept_invitation so inviter's solo_draft space seamlessly becomes the shared active Couple Space!
create or replace function public.accept_invitation(inv_id_or_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  inv public.invitations;
  draft_space_id uuid;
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

  -- Check if inviter prepared a Pre-pair Sandbox (solo_draft) space
  select sm.space_id into draft_space_id
  from public.space_members sm
  join public.spaces s on s.id = sm.space_id
  where sm.user_id = inv.inviter_id
    and sm.status = 'active'
    and s.status = 'solo_draft'
  limit 1;

  if draft_space_id is not null then
    new_space_id := draft_space_id;
    update public.spaces
    set status = 'active', updated_at = now()
    where id = new_space_id;

    insert into public.space_members (space_id, user_id, role, status)
    values (new_space_id, caller_id, 'partner', 'active')
    on conflict (space_id, user_id) do update set status = 'active', left_at = null;
  else
    insert into public.spaces (space_type, status)
    values ('couple', 'active')
    returning id into new_space_id;

    insert into public.space_members (space_id, user_id, role, status)
    values
      (new_space_id, inv.inviter_id, 'partner', 'active'),
      (new_space_id, caller_id, 'partner', 'active');
  end if;

  update public.invitations
  set status = 'accepted', invitee_id = caller_id, responded_at = now()
  where id = inv.id;

  return new_space_id;
end;
$$;

revoke execute on function public.accept_invitation(text) from anon;

-- 2. LOVE_LETTERS (Instant / Time Capsule / Open When — Server-enforced Lock)
create table if not exists public.love_letters (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 100),
  body_text text not null check (char_length(trim(body_text)) between 1 and 2000),
  mode text not null default 'instant' check (mode in ('instant', 'time_capsule', 'open_when')),
  unlock_at timestamptz,
  open_when_prompt text,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.love_letters enable row level security;

-- Direct SELECT strictly limited to sender (recipient MUST go through RPC so locked body_text is never exposed!)
create policy "love_letters_select_sender_only"
  on public.love_letters for select
  using (auth.uid() = sender_id);

create policy "love_letters_insert_member"
  on public.love_letters for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = love_letters.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status in ('active', 'solo_draft')
    )
  );

-- List letters in space with server-enforced body masking for sealed Time Capsule / Open When letters
create or replace function public.list_love_letters(target_space_id uuid)
returns table (
  id uuid,
  space_id uuid,
  sender_id uuid,
  title text,
  body_text text,
  mode text,
  unlock_at timestamptz,
  open_when_prompt text,
  opened_at timestamptz,
  is_locked boolean,
  created_at timestamptz
)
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

  if not exists (
    select 1 from public.space_members sm
    where sm.space_id = target_space_id
      and sm.user_id = caller_id
      and sm.status = 'active'
  ) then
    raise exception 'Not an active member';
  end if;

  return query
  select
    l.id,
    l.space_id,
    l.sender_id,
    l.title,
    case
      when l.sender_id = caller_id then l.body_text
      when l.mode = 'instant' then l.body_text
      when l.mode = 'time_capsule' and l.unlock_at is not null and now() >= l.unlock_at then l.body_text
      when l.mode = 'open_when' and l.opened_at is not null then l.body_text
      else null
    end as body_text,
    l.mode,
    l.unlock_at,
    l.open_when_prompt,
    l.opened_at,
    case
      when l.sender_id = caller_id then false
      when l.mode = 'instant' then false
      when l.mode = 'time_capsule' and (l.unlock_at is null or now() < l.unlock_at) then true
      when l.mode = 'open_when' and l.opened_at is null then true
      else false
    end as is_locked,
    l.created_at
  from public.love_letters l
  where l.space_id = target_space_id
  order by l.created_at desc;
end;
$$;

revoke execute on function public.list_love_letters(uuid) from anon;

-- Unseal and read a letter (strictly checks server clock now() >= unlock_at for time_capsule)
create or replace function public.open_love_letter(target_letter_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  ltr public.love_letters;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  select * into ltr
  from public.love_letters
  where id = target_letter_id;

  if not found then
    raise exception 'Letter not found';
  end if;

  if not exists (
    select 1 from public.space_members sm
    where sm.space_id = ltr.space_id
      and sm.user_id = caller_id
      and sm.status = 'active'
  ) then
    raise exception 'Not an active member';
  end if;

  if ltr.sender_id <> caller_id and ltr.mode = 'time_capsule' then
    if ltr.unlock_at is null or now() < ltr.unlock_at then
      raise exception 'Time capsule letter is still sealed until %', ltr.unlock_at;
    end if;
  end if;

  if ltr.sender_id <> caller_id and ltr.opened_at is null then
    update public.love_letters
    set opened_at = now()
    where id = ltr.id;
  end if;

  return ltr.body_text;
end;
$$;

revoke execute on function public.open_love_letter(uuid) from anon;

-- 3. COMPANION_PETS (BNUS Minimalist Couple Cat — Real-time synced)
create table if not exists public.companion_pets (
  space_id uuid primary key references public.spaces(id) on delete cascade,
  name text not null default 'Mochi' check (char_length(trim(name)) between 1 and 24),
  species text not null default 'cat' check (species in ('cat')),
  xp int not null default 0 check (xp >= 0),
  hunger int not null default 80 check (hunger between 0 and 100),
  accessory text not null default 'none' check (accessory in ('none', 'scarf_cyan', 'scarf_rose', 'glasses_navy', 'beret_cream', 'collar_bell')),
  last_fed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.companion_pets enable row level security;

create policy "companion_pets_member_all"
  on public.companion_pets for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = companion_pets.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status in ('active', 'solo_draft')
    )
  )
  with check (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = companion_pets.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status in ('active', 'solo_draft')
    )
  );
