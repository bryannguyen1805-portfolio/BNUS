import { describe, expect, it } from 'vitest';
import {
  normalizeUsername,
  validateUsername,
  validatePassword,
  normalizeInviteCode,
  isValidInviteCode,
} from '../index';

describe('@bnus/api validators', () => {
  it('normalizes and validates usernames (3-24 lowercase alphanumeric, dot, underscore)', () => {
    expect(normalizeUsername('  @Krystal.Thu  ')).toBe('krystal.thu');
    expect(validateUsername('bryan_99')).toEqual({ valid: true });
    expect(validateUsername('ab')).toEqual({ valid: false, reason: 'too_short' });
    expect(validateUsername('bad name!')).toEqual({ valid: false, reason: 'invalid_chars' });
  });

  it('enforces minimum password strength (8+ chars, letter + number)', () => {
    expect(validatePassword('bnus2026')).toEqual({ valid: true });
    expect(validatePassword('short1')).toEqual({ valid: false, reason: 'too_short' });
    expect(validatePassword('onlyletters')).toEqual({ valid: false, reason: 'missing_number' });
  });

  it('normalizes and validates 8-char BNUS-XXXX-XXXX invite codes', () => {
    expect(normalizeInviteCode('  bnus-7429-k8mp ')).toBe('BNUS-7429-K8MP');
    expect(isValidInviteCode('BNUS-7429-K8MP')).toBe(true);
    expect(isValidInviteCode('BNUS-1234')).toBe(false);
    expect(isValidInviteCode('BNUS-0O1I-ABCD')).toBe(false);
  });
});
