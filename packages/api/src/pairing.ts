const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface PublicProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

export function maskPublicProfile(input: PublicProfile & Record<string, unknown>): PublicProfile {
  return {
    id: input.id,
    username: input.username,
    displayName: input.displayName,
    avatarUrl: input.avatarUrl,
  };
}

export interface InvitationGuardInput {
  callerId: string;
  callerHasActiveSpace: boolean;
  invitation: {
    inviterId: string;
    inviteeId?: string | null;
    status: 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';
    expiresAt: string;
  };
}

export function canAcceptInvitation(
  input: InvitationGuardInput
): { ok: true } | { ok: false; reason: 'self_invite' | 'not_pending' | 'expired' | 'wrong_recipient' | 'already_paired' } {
  const { callerId, callerHasActiveSpace, invitation } = input;
  if (invitation.inviterId === callerId) return { ok: false, reason: 'self_invite' };
  if (invitation.status !== 'pending') return { ok: false, reason: 'not_pending' };
  if (new Date(invitation.expiresAt).getTime() <= Date.now()) return { ok: false, reason: 'expired' };
  if (invitation.inviteeId && invitation.inviteeId !== callerId) return { ok: false, reason: 'wrong_recipient' };
  if (callerHasActiveSpace) return { ok: false, reason: 'already_paired' };
  return { ok: true };
}

export function generateInviteCode(): string {
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `BNUS-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function buildInviteUrl(origin: string, code: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/pair?code=${encodeURIComponent(code)}`;
}
