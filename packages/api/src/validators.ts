const USERNAME_REGEX = /^[a-z0-9._]{3,24}$/;
const INVITE_CODE_REGEX = /^BNUS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(raw: string): { valid: true } | { valid: false; reason: 'too_short' | 'too_long' | 'invalid_chars' } {
  const normalized = normalizeUsername(raw);
  if (normalized.length < 3) return { valid: false, reason: 'too_short' };
  if (normalized.length > 24) return { valid: false, reason: 'too_long' };
  if (!USERNAME_REGEX.test(normalized)) return { valid: false, reason: 'invalid_chars' };
  return { valid: true };
}

export function validatePassword(raw: string): { valid: true } | { valid: false; reason: 'too_short' | 'missing_letter' | 'missing_number' } {
  if (raw.length < 8) return { valid: false, reason: 'too_short' };
  if (!/[a-zA-Z]/.test(raw)) return { valid: false, reason: 'missing_letter' };
  if (!/[0-9]/.test(raw)) return { valid: false, reason: 'missing_number' };
  return { valid: true };
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidInviteCode(raw: string): boolean {
  return INVITE_CODE_REGEX.test(normalizeInviteCode(raw));
}
