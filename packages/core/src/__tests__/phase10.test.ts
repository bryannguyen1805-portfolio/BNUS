import { describe, expect, it } from 'vitest';
import {
  BNUS_PLUS_PLANS,
  TASTE_CARD_FIELDS,
  computeSyncedCountdownSeconds,
} from '../phase10';

describe('Phase 10 Core (Together Booth, Taste Cards & BNUS Plus Couple-Pass)', () => {
  it('defines 3 Couple-Pass plans and 7 practical Taste Card fields with allergy warning flag', () => {
    expect(BNUS_PLUS_PLANS.map((p) => p.id)).toEqual(['monthly', 'yearly', 'founding']);
    expect(TASTE_CARD_FIELDS).toHaveLength(7);
    const allergyField = TASTE_CARD_FIELDS.find((f) => f.key === 'allergies');
    expect(allergyField?.highlightWarning).toBe(true);
  });

  it('computes synced Together Booth countdown cleanly down to 0', () => {
    const now = 1_700_000_000_000;
    expect(computeSyncedCountdownSeconds(now + 2800, now)).toBe(3);
    expect(computeSyncedCountdownSeconds(now + 1100, now)).toBe(2);
    expect(computeSyncedCountdownSeconds(now - 50, now)).toBe(0);
  });
});
