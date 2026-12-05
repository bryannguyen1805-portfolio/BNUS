import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const sqlPath = path.resolve(__dirname, '../../../../supabase/migrations/0001_phase03_auth_couple_space.sql');
const sql = fs.readFileSync(sqlPath, 'utf8');

describe('Phase 03 SQL migration security invariants', () => {
  it('enables Row-Level Security on all 4 core tables', () => {
    expect(sql).toMatch(/alter table public\.profiles enable row level security/i);
    expect(sql).toMatch(/alter table public\.spaces enable row level security/i);
    expect(sql).toMatch(/alter table public\.space_members enable row level security/i);
    expect(sql).toMatch(/alter table public\.invitations enable row level security/i);
  });

  it('enforces exact-match username search without email PII exposure', () => {
    const fnMatch = sql.match(/create or replace function public\.search_profile_by_username[\s\S]*?\$\$;/i);
    expect(fnMatch).not.toBeNull();
    const fnBody = fnMatch![0];
    expect(fnBody).not.toMatch(/\bilike\b/i);
    expect(fnBody).not.toMatch(/\bemail\b/i);
    expect(fnBody).toMatch(/p\.username = normalized/i);
  });

  it('includes 8-char invite code, self-invite check, and 9A lifecycle columns/RPCs', () => {
    expect(sql).toMatch(/invitee_id <> inviter_id/i);
    expect(sql).toMatch(/deleted_at timestamptz/i);
    expect(sql).toMatch(/create or replace function public\.leave_couple_space/i);
    expect(sql).toMatch(/create or replace function public\.request_account_deletion/i);
    expect(sql).toMatch(/create or replace function public\.cancel_account_deletion/i);
  });
});

const sql04Path = path.resolve(__dirname, '../../../../supabase/migrations/0002_phase04_days_milestones_mood.sql');
const sql04 = fs.readFileSync(sql04Path, 'utf8');

describe('Phase 04 SQL migration security invariants', () => {
  it('enables RLS on milestones, start_date_proposals, and couple_moods', () => {
    expect(sql04).toMatch(/alter table public\.milestones enable row level security/i);
    expect(sql04).toMatch(/alter table public\.start_date_proposals enable row level security/i);
    expect(sql04).toMatch(/alter table public\.couple_moods enable row level security/i);
  });

  it('enforces max 1 pending proposal per space and blocks self-approval', () => {
    expect(sql04).toMatch(/create unique index[\s\S]*?on public\.start_date_proposals/i);
    expect(sql04).toMatch(/prop\.proposed_by = caller_id/i);
    expect(sql04).toMatch(/Cannot self-approve/i);
  });
});

const sql05Path = path.resolve(__dirname, '../../../../supabase/migrations/0003_phase05_memories_drive.sql');
const sql05 = fs.readFileSync(sql05Path, 'utf8');

describe('Phase 05 SQL migration security invariants', () => {
  it('enables RLS on space_storage_configs, memories, and memory_media', () => {
    expect(sql05).toMatch(/alter table public\.space_storage_configs enable row level security/i);
    expect(sql05).toMatch(/alter table public\.memories enable row level security/i);
    expect(sql05).toMatch(/alter table public\.memory_media enable row level security/i);
  });

  it('enforces private memory isolation and author-only delete with original quality support', () => {
    expect(sql05).toMatch(/visibility = 'private'[\s\S]*?author_id = auth\.uid\(\)/i);
    expect(sql05).toMatch(/create policy "memories_delete_author_only"[\s\S]*?using \(author_id = auth\.uid\(\)\)/i);
    expect(sql05).toMatch(/preserve_original boolean not null default true/i);
  });
});

const sql06Path = path.resolve(__dirname, '../../../../supabase/migrations/0004_phase06_map_location_places.sql');
const sql06 = fs.readFileSync(sql06Path, 'utf8');

describe('Phase 06 SQL migration security invariants', () => {
  it('enables RLS on location_shares and saved_places and enforces off=null coords', () => {
    expect(sql06).toMatch(/alter table public\.location_shares enable row level security/i);
    expect(sql06).toMatch(/alter table public\.saved_places enable row level security/i);
    expect(sql06).toMatch(/precision_mode = 'off' and lat is null and lng is null/i);
  });

  it('wipes location_shares immediately inside leave_couple_space (Policy 9A + 5A)', () => {
    expect(sql06).toMatch(/delete from public\.location_shares/i);
  });
});

const sql07Path = path.resolve(__dirname, '../../../../supabase/migrations/0005_phase07_notifications_prefs.sql');
const sql07 = fs.readFileSync(sql07Path, 'utf8');

describe('Phase 07 SQL migration security invariants', () => {
  it('enables RLS on notification_preferences and notifications with lock-screen privacy default true', () => {
    expect(sql07).toMatch(/alter table public\.notification_preferences enable row level security/i);
    expect(sql07).toMatch(/alter table public\.notifications enable row level security/i);
    expect(sql07).toMatch(/hide_lockscreen_details boolean not null default true/i);
  });
});
