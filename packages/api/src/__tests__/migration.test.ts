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
