export type DailyChoice = 'a' | 'b';
export type CuratedFrameStyle = 'minimal' | 'polaroid' | 'film' | 'pastel';
export type MicroBurstKind = 'heart' | 'sparkle' | 'coffee' | 'moon' | 'star';

export interface DailyPromptItem {
  id: string;
  category: 'food' | 'travel' | 'lifestyle' | 'weekend' | 'home';
  questionVi: string;
  questionEn: string;
  optionAVi: string;
  optionAEn: string;
  optionBVi: string;
  optionBEn: string;
}

export interface CuratedFrameOption {
  id: CuratedFrameStyle;
  labelVi: string;
  labelEn: string;
  descriptionVi: string;
  descriptionEn: string;
}

export const CURATED_FRAMES: CuratedFrameOption[] = [
  {
    id: 'minimal',
    labelVi: 'Minimal Clean',
    labelEn: 'Minimal Clean',
    descriptionVi: 'Viền mảnh tinh tế kiểu tạp chí',
    descriptionEn: 'Crisp editorial border',
  },
  {
    id: 'polaroid',
    labelVi: 'Classic Polaroid',
    labelEn: 'Classic Polaroid',
    descriptionVi: 'Khung trắng Polaroid kèm ngày chụp',
    descriptionEn: 'Classic white instant frame',
  },
  {
    id: 'film',
    labelVi: '35mm Film',
    labelEn: '35mm Film',
    descriptionVi: 'Viền tối điện ảnh kèm mã phim',
    descriptionEn: 'Dark cinema film strip',
  },
  {
    id: 'pastel',
    labelVi: 'Soft Pastel',
    labelEn: 'Soft Pastel',
    descriptionVi: 'Ánh chuyển màu Cyan–Rose nhẹ nhàng',
    descriptionEn: 'Gentle Cyan–Rose gradient mat',
  },
];

export const DAILY_PROMPTS: DailyPromptItem[] = [
  {
    id: 'p-01',
    category: 'food',
    questionVi: 'Tối cuối tuần này bạn nghiêng về bữa ăn nào hơn?',
    questionEn: 'Which weekend dinner sounds better tonight?',
    optionAVi: 'Lẩu nóng hổi ngoài quán',
    optionAEn: 'Hotpot out in town',
    optionBVi: 'Tự nấu món tủ ở nhà',
    optionBEn: 'Cook our favorite at home',
  },
  {
    id: 'p-02',
    category: 'travel',
    questionVi: 'Chuyến đi 3 ngày tiếp theo của hai đứa nên là?',
    questionEn: 'Our next 3-day getaway should be?',
    optionAVi: 'Đà Lạt sương sớm & cà phê',
    optionAEn: 'Misty highland coffee trip',
    optionBVi: 'Biển nắng & hải sản tươi',
    optionBEn: 'Sunny beach & seafood',
  },
  {
    id: 'p-03',
    category: 'lifestyle',
    questionVi: 'Buổi sáng lý tưởng của bạn bắt đầu bằng?',
    questionEn: 'Your ideal morning starts with?',
    optionAVi: 'Cà phê sữa đá đậm đà',
    optionAEn: 'Strong iced coffee',
    optionBVi: 'Trà nóng hoặc Matcha nhẹ',
    optionBEn: 'Warm tea or smooth matcha',
  },
  {
    id: 'p-04',
    category: 'weekend',
    questionVi: 'Chiều Chủ Nhật mưa nhẹ, mình làm gì cho chill?',
    questionEn: 'Rainy Sunday afternoon — what is the vibe?',
    optionAVi: 'Xem phim dài tập & ăn vặt',
    optionAEn: 'Binge a series with snacks',
    optionBVi: 'Ngồi quán cà phê ngắm mưa',
    optionBEn: 'Cozy café watching the rain',
  },
  {
    id: 'p-05',
    category: 'food',
    questionVi: 'Đi ăn sáng cuối tuần, chọn ngay 1 món:',
    questionEn: 'Weekend breakfast — pick one right now:',
    optionAVi: 'Phở / Bún bò nóng hổi',
    optionAEn: 'Steaming noodle soup',
    optionBVi: 'Dimsum / Bánh mì ốp la',
    optionBEn: 'Dimsum or crispy bánh mì',
  },
  {
    id: 'p-06',
    category: 'home',
    questionVi: 'Không gian phòng ngủ lý tưởng của hai đứa?',
    questionEn: 'Our ideal bedroom lighting vibe?',
    optionAVi: 'Đèn vàng ấm & nến thơm',
    optionAEn: 'Warm amber lamp & candle',
    optionBVi: 'Ánh sáng tự nhiên tối giản',
    optionBEn: 'Clean natural daylight',
  },
  {
    id: 'p-07',
    category: 'travel',
    questionVi: 'Đi du lịch cùng nhau, bạn thuộc team nào?',
    questionEn: 'When we travel together, which style wins?',
    optionAVi: 'Lịch trình rõ ràng từng quán',
    optionAEn: 'Planned itinerary & food list',
    optionBVi: 'Đi tùy hứng tới đâu vui tới đó',
    optionBEn: 'Spontaneous slow wandering',
  },
  {
    id: 'p-08',
    category: 'lifestyle',
    questionVi: 'Khi cả hai đều bận rộn cả ngày, điều bạn cần nhất tối nay là?',
    questionEn: 'After a busy day apart, what matters most tonight?',
    optionAVi: 'Gọi điện kể chuyện 15 phút',
    optionAEn: 'A 15-minute catch-up call',
    optionBVi: 'Ôm nhau im lặng nạp năng lượng',
    optionBEn: 'Quiet hug to recharge together',
  },
  {
    id: 'p-09',
    category: 'food',
    questionVi: 'Món tráng miệng chốt đơn tối nay?',
    questionEn: 'Tonight’s dessert pick?',
    optionAVi: 'Kem / Gelato mát lạnh',
    optionAEn: 'Chilled gelato',
    optionBVi: 'Chè / Bánh ngọt ít đường',
    optionBEn: 'Sweet soup or light pastry',
  },
  {
    id: 'p-10',
    category: 'weekend',
    questionVi: 'Buổi hẹn hò bất ngờ trong tuần?',
    questionEn: 'Surprise mid-week date idea?',
    optionAVi: 'Đi dạo công viên / bờ sông',
    optionAEn: 'Evening riverside walk',
    optionBVi: 'Ăn tối quán mới chưa từng thử',
    optionBEn: 'Try a brand-new restaurant',
  },
  {
    id: 'p-11',
    category: 'home',
    questionVi: 'Âm thanh nền khi hai đứa ở nhà cuối tuần?',
    questionEn: 'Background sound for a lazy weekend home?',
    optionAVi: 'Nhạc Lo-fi / Acoustic nhẹ',
    optionAEn: 'Soft lo-fi or acoustic playlist',
    optionBVi: 'Yên tĩnh hoàn toàn nghe gió',
    optionBEn: 'Peaceful quiet & breeze',
  },
  {
    id: 'p-12',
    category: 'travel',
    questionVi: 'Mùa đẹp nhất để hai đứa đi du lịch xa năm nay?',
    questionEn: 'Best season for our big trip this year?',
    optionAVi: 'Mùa thu mát mẻ lá vàng',
    optionAEn: 'Crisp autumn foliage',
    optionBVi: 'Mùa xuân hoa nở se lạnh',
    optionBEn: 'Cool spring blossoms',
  },
];

export function getDailyPromptForDate(isoDate: string): DailyPromptItem {
  const parts = isoDate.split('-').map((n) => Number(n));
  const seed =
    parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? parts[0] * 372 + parts[1] * 31 + parts[2]
      : 0;
  const idx = Math.abs(seed) % DAILY_PROMPTS.length;
  return DAILY_PROMPTS[idx];
}

export interface RhythmDaySlot {
  date: string;
  weekdayShortVi: string;
  weekdayShortEn: string;
  status: 'completed' | 'grace' | 'empty';
  isToday: boolean;
}

const WEEKDAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAYS_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Computes a gentle 7-day Weekly Rhythm (last 7 days ending todayIso).
 * Automatically awards 1 Grace Day to the most recent missed day (excluding today)
 * if the couple has at least 2 completed days in the 7-day window.
 */
export function computeWeeklyRhythm(
  completedDates: string[],
  todayIso: string
): {
  days: RhythmDaySlot[];
  activeCount: number;
  graceUsed: boolean;
} {
  const completedSet = new Set(completedDates);
  const slots: RhythmDaySlot[] = [];

  for (let offset = -6; offset <= 0; offset++) {
    const iso = shiftIsoDate(todayIso, offset);
    const [y, m, d] = iso.split('-').map(Number);
    const dow = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    slots.push({
      date: iso,
      weekdayShortVi: WEEKDAYS_VI[dow],
      weekdayShortEn: WEEKDAYS_EN[dow],
      status: completedSet.has(iso) ? 'completed' : 'empty',
      isToday: offset === 0,
    });
  }

  const completedCount = slots.filter((s) => s.status === 'completed').length;
  let graceUsed = false;

  if (completedCount >= 2) {
    // Award 1 automatic Grace Day to the latest past missed day
    for (let i = slots.length - 2; i >= 0; i--) {
      if (slots[i].status === 'empty') {
        slots[i].status = 'grace';
        graceUsed = true;
        break;
      }
    }
  }

  return {
    days: slots,
    activeCount: completedCount + (graceUsed ? 1 : 0),
    graceUsed,
  };
}

export interface OnThisDayCandidate {
  id: string;
  kind: 'memory' | 'milestone';
  title: string;
  date: string; // YYYY-MM-DD
  subtitle?: string;
}

export interface OnThisDayMatch extends OnThisDayCandidate {
  yearsAgo: number;
}

/**
 * Finds memories & milestones from earlier years that occurred on the same Month-Day as todayIso.
 */
export function findOnThisDayItems(
  items: OnThisDayCandidate[],
  todayIso: string
): OnThisDayMatch[] {
  const todayYear = Number(todayIso.slice(0, 4));
  const todayMonthDay = todayIso.slice(5, 10);

  return items
    .filter((item) => {
      if (!item.date || item.date.length < 10) return false;
      const itemYear = Number(item.date.slice(0, 4));
      return item.date.slice(5, 10) === todayMonthDay && itemYear < todayYear;
    })
    .map((item) => ({
      ...item,
      yearsAgo: todayYear - Number(item.date.slice(0, 4)),
    }))
    .sort((a, b) => a.yearsAgo - b.yearsAgo);
}

export type StreakTier = 'idle' | 'amber' | 'orange' | 'rose' | 'cyan';
export type StreakTodayStatus = 'lit' | 'waiting_partner' | 'waiting_me' | 'idle';

export interface CoupleStreakSummary {
  currentStreak: number;
  bestStreak: number;
  tier: StreakTier;
  todayStatus: StreakTodayStatus;
  meActiveToday: boolean;
  partnerActiveToday: boolean;
  gracePerWeek: number;
  graceUsedThisWeek: number;
  graceRemainingThisWeek: number;
  nextMilestone: number;
}

function getStreakTier(streak: number): StreakTier {
  if (streak >= 30) return 'cyan';
  if (streak >= 10) return 'rose';
  if (streak >= 3) return 'orange';
  if (streak >= 1) return 'amber';
  return 'idle';
}

function getNextStreakMilestone(streak: number): number {
  const milestones = [3, 10, 30, 50, 100, 365];
  for (const m of milestones) {
    if (streak < m) return m;
  }
  return Math.ceil((streak + 1) / 100) * 100;
}

/**
 * Computes TikTok-style couple streak:
 * - Both partners must interact on a day for that day to ignite (+1 streak).
 * - Automatic Grace Shield: up to `gracePerWeek` (default 3) missed days per 7-day window
 *   can be bridged without breaking the streak.
 */
export function computeCoupleStreak(params: {
  bothCompletedDates: string[];
  todayIso: string;
  meActiveToday: boolean;
  partnerActiveToday: boolean;
  gracePerWeek?: number;
}): CoupleStreakSummary {
  const {
    bothCompletedDates,
    todayIso,
    meActiveToday,
    partnerActiveToday,
    gracePerWeek = 3,
  } = params;

  const bothSet = new Set(bothCompletedDates);
  const bothActiveToday = (meActiveToday && partnerActiveToday) || bothSet.has(todayIso);

  const todayStatus: StreakTodayStatus = bothActiveToday
    ? 'lit'
    : meActiveToday && !partnerActiveToday
      ? 'waiting_partner'
      : !meActiveToday && partnerActiveToday
        ? 'waiting_me'
        : 'idle';

  // Walk backwards from yesterday (-1) up to 365 days using pending grace bridges
  let pastStreak = 0;
  let committedGraceThisWeek = 0;
  const pendingGraceByBucket: Record<number, number> = {};
  const usedGraceByBucket: Record<number, number> = {};

  for (let daysAgo = 1; daysAgo <= 365; daysAgo++) {
    const iso = shiftIsoDate(todayIso, -daysAgo);
    const bucket = Math.floor((daysAgo - 1) / 7);

    if (bothSet.has(iso)) {
      // Commit any pending grace shields that bridged to this lit day
      for (const [bKey, count] of Object.entries(pendingGraceByBucket)) {
        const bNum = Number(bKey);
        usedGraceByBucket[bNum] = (usedGraceByBucket[bNum] ?? 0) + count;
        if (bNum === 0) {
          committedGraceThisWeek += count;
        }
        delete pendingGraceByBucket[bNum];
      }
      pastStreak += 1;
    } else {
      const alreadyUsed = (usedGraceByBucket[bucket] ?? 0) + (pendingGraceByBucket[bucket] ?? 0);
      if (alreadyUsed >= gracePerWeek) {
        break;
      }
      pendingGraceByBucket[bucket] = (pendingGraceByBucket[bucket] ?? 0) + 1;
    }
  }

  const currentStreak = pastStreak + (bothActiveToday ? 1 : 0);

  // Compute historical best streak across all recorded dates
  let bestStreak = currentStreak;
  if (bothCompletedDates.length > 0) {
    const sortedAsc = Array.from(bothSet).sort();
    let running = 0;
    const windowMisses: number[] = [];

    for (let i = 0; i < sortedAsc.length; i++) {
      if (i === 0) {
        running = 1;
      } else {
        const prev = sortedAsc[i - 1];
        const curr = sortedAsc[i];
        const prevMs = Date.parse(`${prev}T00:00:00Z`);
        const currMs = Date.parse(`${curr}T00:00:00Z`);
        const gapDays = Math.max(0, Math.round((currMs - prevMs) / 86_400_000) - 1);

        if (gapDays === 0) {
          running += 1;
        } else if (gapDays <= gracePerWeek) {
          // Check 7-day rolling miss count
          const currDayIdx = Math.round(currMs / 86_400_000);
          for (let g = 1; g <= gapDays; g++) {
            windowMisses.push(currDayIdx - g);
          }
          const recentMisses = windowMisses.filter((d) => currDayIdx - d < 7);
          if (recentMisses.length <= gracePerWeek) {
            running += 1;
          } else {
            running = 1;
            windowMisses.length = 0;
          }
        } else {
          running = 1;
          windowMisses.length = 0;
        }
      }
      if (running > bestStreak) bestStreak = running;
    }
  }

  return {
    currentStreak,
    bestStreak,
    tier: getStreakTier(currentStreak),
    todayStatus,
    meActiveToday,
    partnerActiveToday,
    gracePerWeek,
    graceUsedThisWeek: committedGraceThisWeek,
    graceRemainingThisWeek: Math.max(0, gracePerWeek - committedGraceThisWeek),
    nextMilestone: getNextStreakMilestone(currentStreak),
  };
}

export interface GlimCategoryPreset {
  id: string;
  labelVi: string;
  labelEn: string;
  emoji: string;
}

export const GLIM_DEFAULT_CATEGORIES: GlimCategoryPreset[] = [
  { id: 'Đời thường', labelVi: 'Đời thường', labelEn: 'Daily Life', emoji: '☀️' },
  { id: 'Cà phê & Ăn ngon', labelVi: 'Cà phê & Ăn ngon', labelEn: 'Cafe & Food', emoji: '☕' },
  { id: 'Hẹn hò', labelVi: 'Hẹn hò', labelEn: 'Date Night', emoji: '💛' },
  { id: 'Du lịch', labelVi: 'Du lịch', labelEn: 'Travel', emoji: '✈️' },
  { id: 'Mèo Mochi', labelVi: 'Mèo Mochi', labelEn: 'Mochi', emoji: '🐾' },
];
