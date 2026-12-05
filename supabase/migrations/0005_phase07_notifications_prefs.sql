-- ============================================================================
-- BNUS Phase 07 — Notifications (8A+ Web Push & Anniversary Email) & Privacy Prefs
-- Security: Row-Level Security (RLS) enabled on ALL tables
-- Privacy: hide_lockscreen_details defaults to TRUE (specs.md 9)
-- ============================================================================

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  web_push_enabled boolean not null default true,
  email_anniversary_enabled boolean not null default true,
  hide_lockscreen_details boolean not null default true,
  push_subscription jsonb,
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

create policy "notif_prefs_own_all"
  on public.notification_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (
    kind in (
      'connection_request',
      'invite_accepted',
      'date_proposal',
      'memory_shared',
      'anniversary_reminder',
      'location_status'
    )
  ),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "notifications_own_select_update"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications_own_mark_read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
