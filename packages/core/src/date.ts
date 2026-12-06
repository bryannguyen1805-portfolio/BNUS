const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseIsoUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoInTimezone(timeZone = 'Asia/Ho_Chi_Minh'): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function isValidStartDate(startIsoDate: string, referenceIsoDate?: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIsoDate)) return false;
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  return parseIsoUtc(startIsoDate).getTime() <= parseIsoUtc(refIso).getTime();
}

export function calculateDaysTogether(startIsoDate: string, referenceIsoDate?: string): number {
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  const start = parseIsoUtc(startIsoDate);
  const ref = parseIsoUtc(refIso);
  const diffDays = Math.floor((ref.getTime() - start.getTime()) / MS_PER_DAY);
  return Math.max(1, diffDays);
}

export interface RelationshipBreakdown {
  totalDays: number;
  years: number;
  months: number;
  weeks: number;
  days: number;
}

export function calculateRelationshipBreakdown(
  startIsoDate: string,
  referenceIsoDate?: string
): RelationshipBreakdown {
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  const totalDays = calculateDaysTogether(startIsoDate, refIso);
  const start = parseIsoUtc(startIsoDate);
  const ref = parseIsoUtc(refIso);

  if (ref.getTime() <= start.getTime()) {
    return { totalDays: 1, years: 0, months: 0, weeks: 0, days: 1 };
  }

  let years = ref.getUTCFullYear() - start.getUTCFullYear();
  let months = ref.getUTCMonth() - start.getUTCMonth();
  let remDays = ref.getUTCDate() - start.getUTCDate();

  if (remDays < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 0)).getUTCDate();
    remDays += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const weeks = Math.floor(remDays / 7);
  const days = remDays % 7;

  return { totalDays, years, months, weeks, days };
}

export function daysUntilNextOccurrence(
  isoDate: string,
  recurring: boolean,
  referenceIsoDate?: string
): number {
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  const ref = parseIsoUtc(refIso);
  const target = parseIsoUtc(isoDate);

  if (!recurring) {
    return Math.max(0, Math.round((target.getTime() - ref.getTime()) / MS_PER_DAY));
  }

  const month = target.getUTCMonth();
  const day = target.getUTCDate();
  let candidate = new Date(Date.UTC(ref.getUTCFullYear(), month, day));
  if (candidate.getTime() < ref.getTime()) {
    candidate = new Date(Date.UTC(ref.getUTCFullYear() + 1, month, day));
  }
  return Math.round((candidate.getTime() - ref.getTime()) / MS_PER_DAY);
}

export interface AutoMilestone {
  id: string;
  kind: 'hundred_days' | 'anniversary';
  milestoneNumber: number;
  targetDate: string;
  daysLeft: number;
}

export function getUpcomingAutoMilestones(
  startIsoDate: string,
  referenceIsoDate?: string
): AutoMilestone[] {
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  const start = parseIsoUtc(startIsoDate);
  const ref = parseIsoUtc(refIso);
  const currentDays = calculateDaysTogether(startIsoDate, refIso);

  const nextHundred = Math.ceil((currentDays + 1) / 100) * 100;
  const hundredTarget = new Date(start.getTime() + nextHundred * MS_PER_DAY);
  const hundredDaysLeft = Math.max(0, Math.round((hundredTarget.getTime() - ref.getTime()) / MS_PER_DAY));

  const nextYearNum = Math.max(1, ref.getUTCFullYear() - start.getUTCFullYear() + (
    Date.UTC(ref.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()) >= ref.getTime() ? 0 : 1
  ));
  const annivTarget = new Date(Date.UTC(start.getUTCFullYear() + nextYearNum, start.getUTCMonth(), start.getUTCDate()));
  const annivDaysLeft = Math.max(0, Math.round((annivTarget.getTime() - ref.getTime()) / MS_PER_DAY));

  const list: AutoMilestone[] = [
    {
      id: `auto-days-${nextHundred}`,
      kind: 'hundred_days',
      milestoneNumber: nextHundred,
      targetDate: toIsoUtc(hundredTarget),
      daysLeft: hundredDaysLeft,
    },
    {
      id: `auto-year-${nextYearNum}`,
      kind: 'anniversary',
      milestoneNumber: nextYearNum,
      targetDate: toIsoUtc(annivTarget),
      daysLeft: annivDaysLeft,
    },
  ];
  return list.sort((a, b) => a.daysLeft - b.daysLeft);
}

export interface AgeAndZodiac {
  age: number;
  zodiacVi: string;
  zodiacEn: string;
  symbol: string;
}

const ZODIAC_TABLE: { m: number; d: number; vi: string; en: string; symbol: string }[] = [
  { m: 1, d: 20, vi: 'Ma Kết', en: 'Capricorn', symbol: '♑' },
  { m: 2, d: 19, vi: 'Bảo Bình', en: 'Aquarius', symbol: '♒' },
  { m: 3, d: 21, vi: 'Song Ngư', en: 'Pisces', symbol: '♓' },
  { m: 4, d: 20, vi: 'Bạch Dương', en: 'Aries', symbol: '♈' },
  { m: 5, d: 21, vi: 'Kim Ngưu', en: 'Taurus', symbol: '♉' },
  { m: 6, d: 21, vi: 'Song Tử', en: 'Gemini', symbol: '♊' },
  { m: 7, d: 23, vi: 'Cự Giải', en: 'Cancer', symbol: '♋' },
  { m: 8, d: 23, vi: 'Sư Tử', en: 'Leo', symbol: '♌' },
  { m: 9, d: 23, vi: 'Xử Nữ', en: 'Virgo', symbol: '♍' },
  { m: 10, d: 23, vi: 'Thiên Bình', en: 'Libra', symbol: '♎' },
  { m: 11, d: 22, vi: 'Bọ Cạp', en: 'Scorpio', symbol: '♏' },
  { m: 12, d: 22, vi: 'Nhân Mã', en: 'Sagittarius', symbol: '♐' },
];

export function getAgeAndZodiac(birthIsoDate: string, referenceIsoDate?: string): AgeAndZodiac | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthIsoDate)) return null;
  const refIso = referenceIsoDate ?? getTodayIsoInTimezone();
  const [by, bm, bd] = birthIsoDate.split('-').map(Number);
  const [ry, rm, rd] = refIso.split('-').map(Number);
  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) age -= 1;
  age = Math.max(0, age);

  const found =
    ZODIAC_TABLE.find((z) => (bm === z.m && bd < z.d) || (bm === (z.m === 1 ? 12 : z.m - 1) && bd >= (ZODIAC_TABLE[(z.m + 10) % 12]?.d ?? 22))) ??
    ZODIAC_TABLE[0];

  // Deterministic month/day zodiac lookup
  let z = ZODIAC_TABLE[0];
  for (let i = 0; i < ZODIAC_TABLE.length; i++) {
    const entry = ZODIAC_TABLE[i];
    if (bm === entry.m) {
      z = bd < entry.d ? entry : ZODIAC_TABLE[(i + 1) % 12];
      break;
    }
  }
  void found;

  return { age, zodiacVi: z.vi, zodiacEn: z.en, symbol: z.symbol };
}
