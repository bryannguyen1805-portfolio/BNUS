import { describe, expect, it } from 'vitest';
import {
  CURATED_FRAMES,
  computeWeeklyRhythm,
  findOnThisDayItems,
  getDailyPromptForDate,
} from '../rituals';

describe('Phase 08 Core Rituals (Daily Question, Curated Frames, Weekly Rhythm & On This Day)', () => {
  it('returns deterministic daily prompt for the same ISO date and rotates across days', () => {
    const p1 = getDailyPromptForDate('2026-12-06');
    const p2 = getDailyPromptForDate('2026-12-06');
    const pNext = getDailyPromptForDate('2026-12-07');

    expect(p1.id).toBe(p2.id);
    expect(p1.id).not.toBe(pNext.id);
    expect(CURATED_FRAMES.map((f) => f.id)).toEqual(['minimal', 'polaroid', 'film', 'pastel']);
  });

  it('computes 7-day Weekly Rhythm with 1 automatic Grace Day when >= 2 days completed', () => {
    const res = computeWeeklyRhythm(['2026-12-01', '2026-12-03', '2026-12-06'], '2026-12-06');
    expect(res.days).toHaveLength(7);
    expect(res.days[6].isToday).toBe(true);
    expect(res.days[6].status).toBe('completed');
    expect(res.graceUsed).toBe(true);
    // Latest past missed day (2026-12-05) gets automatic grace
    expect(res.days[5].status).toBe('grace');
    expect(res.activeCount).toBe(4);
  });

  it('finds On This Day matches strictly from earlier years matching MM-DD', () => {
    const matches = findOnThisDayItems(
      [
        { id: '1', kind: 'memory', title: 'Đà Lạt 2024', date: '2024-12-06' },
        { id: '2', kind: 'milestone', title: 'Hôm nay năm nay', date: '2026-12-06' },
        { id: '3', kind: 'memory', title: 'Khác ngày', date: '2024-12-05' },
        { id: '4', kind: 'milestone', title: 'Kỷ niệm 2022', date: '2022-12-06' },
      ],
      '2026-12-06'
    );
    expect(matches.map((m) => m.id)).toEqual(['1', '4']);
    expect(matches[0].yearsAgo).toBe(2);
    expect(matches[1].yearsAgo).toBe(4);
  });
});
