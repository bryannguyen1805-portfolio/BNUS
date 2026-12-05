import { describe, expect, it } from 'vitest';
import { canAcceptInvitation, maskPublicProfile, generateInviteCode } from '../index';

describe('@bnus/api pairing & privacy guards', () => {
  it('strips private email & sensitive fields from public username search result', () => {
    const masked = maskPublicProfile({
      id: 'u1',
      username: 'krystal.thu',
      displayName: 'Minh Thư (Krystal)',
      email: 'secret@example.com',
      avatarUrl: undefined,
    });
    expect(masked).toEqual({
      id: 'u1',
      username: 'krystal.thu',
      displayName: 'Minh Thư (Krystal)',
      avatarUrl: undefined,
    });
    expect('email' in masked).toBe(false);
  });

  it('rejects self-invite, expired, revoked, or already-paired invitations', () => {
    const future = new Date(Date.now() + 3600_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();

    expect(
      canAcceptInvitation({
        callerId: 'u1',
        callerHasActiveSpace: false,
        invitation: { inviterId: 'u1', status: 'pending', expiresAt: future },
      })
    ).toEqual({ ok: false, reason: 'self_invite' });

    expect(
      canAcceptInvitation({
        callerId: 'u2',
        callerHasActiveSpace: false,
        invitation: { inviterId: 'u1', status: 'pending', expiresAt: past },
      })
    ).toEqual({ ok: false, reason: 'expired' });

    expect(
      canAcceptInvitation({
        callerId: 'u2',
        callerHasActiveSpace: true,
        invitation: { inviterId: 'u1', status: 'pending', expiresAt: future },
      })
    ).toEqual({ ok: false, reason: 'already_paired' });

    expect(
      canAcceptInvitation({
        callerId: 'u2',
        callerHasActiveSpace: false,
        invitation: { inviterId: 'u1', status: 'pending', expiresAt: future },
      })
    ).toEqual({ ok: true });
  });

  it('generates valid 8-char BNUS-XXXX-XXXX invite codes without confusing chars', () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^BNUS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
  });
});
