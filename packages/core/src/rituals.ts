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
