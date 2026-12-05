-- ============================================================================
-- BNUS Phase 05 — Memories, Memory Media (BYO Google Drive 7C-BYO) & Storage Config
-- Security: Row-Level Security (RLS) enabled on ALL tables
-- Visibility: 'shared' (active Couple Space members) | 'private' (author only)
-- Delete Policy: Author-only delete (specs.md 5.3)
-- ============================================================================

-- 1. SPACE_STORAGE_CONFIGS (BYO Google Drive folder metadata per Couple Space)
create table if not exists public.space_storage_configs (
  space_id uuid primary key references public.spaces(id) on delete cascade,
  provider text not null default 'byo-google-drive' check (provider in ('byo-google-drive', 'cloudflare-r2', 'supabase-storage')),
  drive_folder_id text,
  drive_folder_name text not null default 'BNUS Memories',
  preserve_original boolean not null default true,
  connected_by uuid not null references public.profiles(id) on delete cascade,
  connected_at timestamptz not null default now()
);

alter table public.space_storage_configs enable row level security;

create policy "storage_config_member_select"
  on public.space_storage_configs for select
  using (
    exists (
      select 1 from public.space_members sm
      where sm.space_id = space_storage_configs.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
    )
  );

create policy "storage_config_member_upsert"
  on public.space_storage_configs for all
  using (
    exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = space_storage_configs.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  )
  with check (connected_by = auth.uid());

-- 2. MEMORIES (Metadata only — separated from actual photo files)
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  caption text not null default '' check (char_length(caption) <= 1000),
  taken_at date not null default current_date,
  visibility text not null default 'shared' check (visibility in ('shared', 'private')),
  album_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.memories enable row level security;

-- Shared memories visible to active space members; Private memories visible ONLY to author
create policy "memories_select_visibility"
  on public.memories for select
  using (
    (
      visibility = 'private'
      and author_id = auth.uid()
    )
    or (
      visibility = 'shared'
      and exists (
        select 1 from public.space_members sm
        where sm.space_id = memories.space_id
          and sm.user_id = auth.uid()
      )
    )
  );

create policy "memories_insert_member"
  on public.memories for insert
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.space_members sm
      join public.spaces s on s.id = sm.space_id
      where sm.space_id = memories.space_id
        and sm.user_id = auth.uid()
        and sm.status = 'active'
        and s.status = 'active'
    )
  );

-- Author-only update & delete (specs.md 5.3)
create policy "memories_update_author_only"
  on public.memories for update
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

create policy "memories_delete_author_only"
  on public.memories for delete
  using (author_id = auth.uid());

-- 3. MEMORY_MEDIA (References to original files stored in BYO Google Drive)
create table if not exists public.memory_media (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  storage_provider text not null default 'byo-google-drive',
  drive_file_id text not null,
  original_filename text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  preserved_original boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.memory_media enable row level security;

create policy "memory_media_select_via_memory"
  on public.memory_media for select
  using (
    exists (
      select 1 from public.memories m
      where m.id = memory_media.memory_id
    )
  );

create policy "memory_media_write_author_only"
  on public.memory_media for all
  using (
    exists (
      select 1 from public.memories m
      where m.id = memory_media.memory_id
        and m.author_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.memories m
      where m.id = memory_media.memory_id
        and m.author_id = auth.uid()
    )
  );
