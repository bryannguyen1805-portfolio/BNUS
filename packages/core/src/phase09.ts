export type LetterMode = 'instant' | 'time_capsule' | 'open_when';
export type LetterKind = 'instant' | 'postcard' | 'time_capsule' | 'open_when';
export type LetterPaperStyle = 'cream' | 'rose' | 'midnight' | 'kraft';
export type LetterSealStyle = 'wax_rose' | 'wax_gold' | 'wax_navy' | 'wax_mint';
export type LetterStampCode = 'heart_mail' | 'star_night' | 'cat_paw' | 'coffee_date';

export interface LetterPaperPreset {
  id: LetterPaperStyle;
  labelVi: string;
  labelEn: string;
  swatch: string;
}

export interface LetterSealPreset {
  id: LetterSealStyle;
  labelVi: string;
  labelEn: string;
  color: string;
  accent: string;
}

export interface LetterStampPreset {
  id: LetterStampCode;
  labelVi: string;
  labelEn: string;
  emoji: string;
}

export const LETTER_PAPER_PRESETS: LetterPaperPreset[] = [
  { id: 'cream', labelVi: 'Kem cổ điển', labelEn: 'Warm Cream', swatch: '#FFF9F0' },
  { id: 'rose', labelVi: 'Hồng phấn', labelEn: 'Soft Rose', swatch: '#FFF1F5' },
  { id: 'midnight', labelVi: 'Đêm sao', labelEn: 'Midnight Ink', swatch: '#0F1B33' },
  { id: 'kraft', labelVi: 'Giấy Kraft', labelEn: 'Vintage Kraft', swatch: '#F3E5D0' },
];

export const LETTER_SEAL_PRESETS: LetterSealPreset[] = [
  { id: 'wax_rose', labelVi: 'Sáp Hồng', labelEn: 'Rose Wax', color: '#E11D48', accent: '#FDA4AF' },
  { id: 'wax_gold', labelVi: 'Sáp Vàng', labelEn: 'Gold Wax', color: '#D97706', accent: '#FDE68A' },
  { id: 'wax_navy', labelVi: 'Sáp Navy', labelEn: 'Navy Wax', color: '#1E3A8A', accent: '#93C5FD' },
  { id: 'wax_mint', labelVi: 'Sáp Bạc Hà', labelEn: 'Mint Wax', color: '#059669', accent: '#A7F3D0' },
];

export const LETTER_STAMP_PRESETS: LetterStampPreset[] = [
  { id: 'heart_mail', labelVi: 'Tem Tim', labelEn: 'Love Post', emoji: '💌' },
  { id: 'star_night', labelVi: 'Tem Đêm Sao', labelEn: 'Starry Night', emoji: '🌙' },
  { id: 'cat_paw', labelVi: 'Tem Mochi', labelEn: 'Mochi Paw', emoji: '🐾' },
  { id: 'coffee_date', labelVi: 'Tem Cà phê', labelEn: 'Coffee Date', emoji: '☕' },
];
export type PetAccessoryId =
  | 'none'
  | 'scarf_cyan'
  | 'scarf_rose'
  | 'glasses_navy'
  | 'beret_cream'
  | 'collar_bell';

export interface PetAccessoryOption {
  id: PetAccessoryId;
  labelVi: string;
  labelEn: string;
  minLevel: number;
}

export const PET_ACCESSORIES: PetAccessoryOption[] = [
  { id: 'none', labelVi: 'Tự nhiên', labelEn: 'Natural', minLevel: 1 },
  { id: 'scarf_cyan', labelVi: 'Khăn Cyan', labelEn: 'Cyan Scarf', minLevel: 1 },
  { id: 'scarf_rose', labelVi: 'Khăn Soft Rose', labelEn: 'Rose Scarf', minLevel: 1 },
  { id: 'collar_bell', labelVi: 'Vòng chuông', labelEn: 'Bell Collar', minLevel: 2 },
  { id: 'glasses_navy', labelVi: 'Kính Ink Navy', labelEn: 'Navy Glasses', minLevel: 3 },
  { id: 'beret_cream', labelVi: 'Mũ Beret kem', labelEn: 'Cream Beret', minLevel: 4 },
];

export interface PetLevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  stageVi: string;
  stageEn: string;
}

/**
 * Computes BNUS Companion Pet level & growth stage from total XP.
 * Every 100 XP = +1 level (capped visually at Lv 20, keeps counting XP).
 */
export function computePetLevel(xp: number): PetLevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 100) + 1;
  const currentLevelXp = safeXp % 100;
  const nextLevelXp = 100;
  const progressPct = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  const stage =
    level >= 5
      ? { vi: 'Bạn đồng hành Tri kỷ', en: 'Soulmate Companion' }
      : level >= 3
        ? { vi: 'Mèo Trưởng thành', en: 'Cozy Companion' }
        : level >= 2
          ? { vi: 'Mèo Tinh nghịch', en: 'Playful Kitty' }
          : { vi: 'Mèo Con mới lớn', en: 'Little Kitten' };

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    progressPct,
    stageVi: stage.vi,
    stageEn: stage.en,
  };
}

export interface OpenWhenPreset {
  id: string;
  labelVi: string;
  labelEn: string;
}

export const OPEN_WHEN_PRESETS: OpenWhenPreset[] = [
  { id: 'miss', labelVi: 'Mở khi bạn nhớ mình', labelEn: 'Open when you miss me' },
  { id: 'tired', labelVi: 'Mở sau một ngày làm việc mệt mỏi', labelEn: 'Open after a long tiring day' },
  { id: 'rain', labelVi: 'Mở vào một buổi chiều mưa', labelEn: 'Open on a rainy afternoon' },
  { id: 'argument', labelVi: 'Mở khi hai đứa đang giận nhau', labelEn: 'Open when we disagree' },
  { id: 'hug', labelVi: 'Mở khi bạn cần một cái ôm', labelEn: 'Open when you need a hug' },
  { id: 'celebrate', labelVi: 'Mở khi bạn đạt được cột mốc mới', labelEn: 'Open when you celebrate a win' },
];

export interface LetterUnlockInput {
  mode: LetterMode;
  unlockAt?: string | null;
  openedAt?: string | null;
  isSender: boolean;
}

/**
 * Pure domain guard for Love Letters (Time Capsule & Open When).
 * Senders can always preview their own sent letters.
 * Recipients cannot unlock a Time Capsule before unlockAt.
 */
export function canUnlockLetter(input: LetterUnlockInput, nowMs: number = Date.now()): boolean {
  if (input.isSender) return true;
  if (input.mode === 'instant') return true;
  if (input.mode === 'open_when') return true; // Recipient decides when the moment is right
  if (input.mode === 'time_capsule') {
    if (!input.unlockAt) return false;
    const unlockMs = Date.parse(input.unlockAt);
    return Number.isFinite(unlockMs) && nowMs >= unlockMs;
  }
  return false;
}
