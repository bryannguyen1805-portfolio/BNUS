import { describe, expect, it } from 'vitest';
import { dictionaries, formatDateByLocale, getDictionary } from '../index';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const next = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return collectKeys(value as Record<string, unknown>, next);
      }
      return [next];
    })
    .sort();
}

describe('@bnus/i18n parity & formatting', () => {
  it('maintains 100% key parity between vi and en dictionaries', () => {
    const viKeys = collectKeys(dictionaries.vi);
    const enKeys = collectKeys(dictionaries.en);
    expect(viKeys.length).toBeGreaterThan(30);
    expect(viKeys).toEqual(enKeys);
  });

  it('returns the requested locale dictionary', () => {
    expect(getDictionary('vi').nav.settings).toBe('Cài đặt');
    expect(getDictionary('en').nav.settings).toBe('Settings');
  });

  it('formats ISO dates according to locale', () => {
    expect(formatDateByLocale('2022-08-02', 'vi')).toBe('02/08/2022');
    expect(formatDateByLocale('2022-08-02', 'en')).toBe('Aug 02, 2022');
  });
});
