import { describe, expect, it } from 'vitest';
import { calculateDaysTogether, haversineMeters, formatDistance } from '../index';

describe('@bnus/core date & geo utilities', () => {
  it('calculates exact days together from 2022-08-02 to 2026-12-05', () => {
    expect(calculateDaysTogether('2022-08-02', '2026-12-05')).toBe(1586);
  });

  it('never returns less than 1 for same-day or future start date', () => {
    expect(calculateDaysTogether('2026-12-05', '2026-12-05')).toBe(1);
    expect(calculateDaysTogether('2027-01-01', '2026-12-05')).toBe(1);
  });

  it('computes Haversine distance in meters between District 7 and District 5', () => {
    const dist = haversineMeters(
      { lat: 10.7295, lng: 106.7195 },
      { lat: 10.7536, lng: 106.6642 }
    );
    expect(dist).toBeGreaterThan(6000);
    expect(dist).toBeLessThan(7000);
  });

  it('formats distance cleanly in m or km', () => {
    expect(formatDistance(420)).toBe('420m');
    expect(formatDistance(1450)).toBe('1.5 km');
  });
});
