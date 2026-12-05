import { vi } from './locales/vi';
import { en } from './locales/en';

export type Locale = 'vi' | 'en';
export type Dictionary = typeof vi | typeof en;

export const dictionaries = {
  vi,
  en,
} as const;

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.vi;
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateByLocale(isoDate: string, locale: Locale): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, monthStr, dayStr] = parts;
  if (locale === 'vi') {
    return `${dayStr}/${monthStr}/${year}`;
  }
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  return `${EN_MONTHS[monthIdx]} ${dayStr}, ${year}`;
}
