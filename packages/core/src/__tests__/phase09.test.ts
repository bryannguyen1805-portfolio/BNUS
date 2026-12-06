import { describe, expect, it } from 'vitest';
import {
  OPEN_WHEN_PRESETS,
  PET_ACCESSORIES,
  canUnlockLetter,
  computePetLevel,
} from '../phase09';

describe('Phase 09 Core (Time Capsule Letters & BNUS Companion Pet)', () => {
  it('computes Companion Pet level, progress percentage, and growth stage cleanly', () => {
    const lv1 = computePetLevel(45);
    expect(lv1.level).toBe(1);
    expect(lv1.progressPct).toBe(45);

    const lv3 = computePetLevel(250);
    expect(lv3.level).toBe(3);
    expect(lv3.currentLevelXp).toBe(50);
    expect(lv3.stageEn).toBe('Cozy Companion');
    expect(PET_ACCESSORIES).toHaveLength(6);
    expect(OPEN_WHEN_PRESETS.length).toBeGreaterThanOrEqual(6);
  });

  it('enforces Time Capsule lock strictly before unlockAt for recipient while allowing sender preview', () => {
    const now = Date.parse('2026-12-06T10:00:00Z');
    expect(
      canUnlockLetter(
        { mode: 'time_capsule', unlockAt: '2026-12-25T00:00:00Z', isSender: false },
        now
      )
    ).toBe(false);

    expect(
      canUnlockLetter(
        { mode: 'time_capsule', unlockAt: '2026-12-25T00:00:00Z', isSender: true },
        now
      )
    ).toBe(true);

    expect(
      canUnlockLetter(
        { mode: 'time_capsule', unlockAt: '2026-12-01T00:00:00Z', isSender: false },
        now
      )
    ).toBe(true);

    expect(
      canUnlockLetter({ mode: 'open_when', isSender: false }, now)
    ).toBe(true);
  });
});
