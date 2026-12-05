import { describe, expect, it } from 'vitest';
import { formatNotificationPayload, getDueAnniversaryReminders } from '../index';

describe('@bnus/core notifications & anniversary reminders (8A+)', () => {
  it('hides sensitive location/caption details on lock screen when hideLockscreenDetails is true', () => {
    const masked = formatNotificationPayload(
      {
        kind: 'memory_shared',
        title: 'Kỷ niệm mới từ Minh Thư',
        body: 'Ảnh Đà Lạt lúc 6h sáng tại 10.7289,106.7186',
      },
      { hideLockscreenDetails: true, locale: 'vi' }
    );
    expect(masked.title).toBe('bnus.');
    expect(masked.body).toBe('Bạn có một khoảnh khắc mới trên bnus.');
    expect(masked.body).not.toContain('Đà Lạt');
    expect(masked.body).not.toContain('10.7289');

    const unmasked = formatNotificationPayload(
      {
        kind: 'memory_shared',
        title: 'Kỷ niệm mới từ Minh Thư',
        body: 'Ảnh Đà Lạt lúc 6h sáng',
      },
      { hideLockscreenDetails: false, locale: 'vi' }
    );
    expect(unmasked.body).toContain('Đà Lạt');
  });

  it('selects only milestones due in exactly 7 days, 1 day, or today (0 days)', () => {
    const due = getDueAnniversaryReminders(
      [
        { id: 'm1', title: 'Kỷ niệm 1.600 ngày', date: '2026-12-12', recurring: false }, // 7 days
        { id: 'm2', title: 'Date cuối tuần', date: '2026-12-06', recurring: false }, // 1 day
        { id: 'm3', title: 'Hôm nay', date: '2026-12-05', recurring: false }, // 0 days
        { id: 'm4', title: 'Xa hơn', date: '2026-12-25', recurring: false }, // 20 days
      ],
      '2026-12-05'
    );
    expect(due.map((d) => ({ id: d.id, daysLeft: d.daysLeft }))).toEqual([
      { id: 'm3', daysLeft: 0 },
      { id: 'm2', daysLeft: 1 },
      { id: 'm1', daysLeft: 7 },
    ]);
  });
});
