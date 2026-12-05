import { describe, expect, it } from 'vitest';
import {
  calculateDaysTogether,
  calculateRelationshipBreakdown,
  daysUntilNextOccurrence,
  getTodayIsoInTimezone,
  getUpcomingAutoMilestones,
  isValidStartDate,
  haversineMeters,
  formatDistance,
  obfuscateCoordinates,
  isLocationStale,
  parseGoogleMapsCoords,
  buildGoogleMapsDirectionsUrl,
} from '../index';

describe('@bnus/core date & geo utilities', () => {
  it('calculates exact days together from 2022-08-02 to 2026-12-05', () => {
    expect(calculateDaysTogether('2022-08-02', '2026-12-05')).toBe(1586);
  });

  it('never returns less than 1 for same-day or future start date', () => {
    expect(calculateDaysTogether('2026-12-05', '2026-12-05')).toBe(1);
    expect(calculateDaysTogether('2027-01-01', '2026-12-05')).toBe(1);
  });

  it('breaks down duration into years, months, weeks, days accurately', () => {
    const b = calculateRelationshipBreakdown('2022-08-02', '2026-12-05');
    expect(b).toEqual({
      totalDays: 1586,
      years: 4,
      months: 4,
      weeks: 0,
      days: 3,
    });
  });

  it('computes recurring annual and one-time milestone countdowns accurately', () => {
    // Recurring birthday already passed in 2026 -> rolls to 2027
    expect(daysUntilNextOccurrence('2000-02-04', true, '2026-12-05')).toBe(61);
    // Upcoming one-time milestone
    expect(daysUntilNextOccurrence('2026-12-19', false, '2026-12-05')).toBe(14);
  });

  it('auto-generates next 100-day and yearly anniversary milestones', () => {
    const auto = getUpcomingAutoMilestones('2022-08-02', '2026-12-05');
    expect(auto.some((m) => m.kind === 'hundred_days' && m.milestoneNumber === 1600 && m.daysLeft === 14)).toBe(true);
    expect(auto.some((m) => m.kind === 'anniversary' && m.milestoneNumber === 5)).toBe(true);
  });

  it('rejects future start dates and returns valid YYYY-MM-DD in Asia/Ho_Chi_Minh timezone', () => {
    expect(isValidStartDate('2022-08-02', '2026-12-05')).toBe(true);
    expect(isValidStartDate('2026-12-06', '2026-12-05')).toBe(false);
    expect(getTodayIsoInTimezone('Asia/Ho_Chi_Minh')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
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

  it('obfuscates approximate coordinates within ~250m-750m for 3A privacy', () => {
    const origin = { lat: 10.7295, lng: 106.7195 };
    const approx = obfuscateCoordinates(origin, 500);
    const offset = haversineMeters(origin, approx);
    expect(offset).toBeGreaterThanOrEqual(200);
    expect(offset).toBeLessThanOrEqual(800);
  });

  it('distinguishes live vs stale (>30m) location timestamps accurately', () => {
    const now = Date.parse('2026-12-05T10:00:00Z');
    expect(isLocationStale('2026-12-05T09:45:00Z', now, 30)).toBe(false);
    expect(isLocationStale('2026-12-05T09:20:00Z', now, 30)).toBe(true);
  });

  it('parses Google Maps coordinates and builds universal directions deeplink', () => {
    expect(parseGoogleMapsCoords('https://www.google.com/maps/place/Pizza/@10.7289,106.7186,17z')).toEqual({
      lat: 10.7289,
      lng: 106.7186,
    });
    expect(parseGoogleMapsCoords('https://maps.google.com/?q=10.7541,106.6634')).toEqual({
      lat: 10.7541,
      lng: 106.6634,
    });
    expect(buildGoogleMapsDirectionsUrl({ lat: 10.7289, lng: 106.7186 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=10.7289,106.7186'
    );
  });
});
