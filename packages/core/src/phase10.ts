export type BillingCycle = 'monthly' | 'yearly' | 'founding';

export interface BnusPlusPlanOption {
  id: BillingCycle;
  nameVi: string;
  nameEn: string;
  priceVnd: number;
  priceLabelVi: string;
  priceLabelEn: string;
  badgeVi?: string;
  badgeEn?: string;
}

export const BNUS_PLUS_PLANS: BnusPlusPlanOption[] = [
  {
    id: 'monthly',
    nameVi: 'Gói Tháng (Couple-Pass)',
    nameEn: 'Monthly Couple-Pass',
    priceVnd: 49_000,
    priceLabelVi: '49.000₫ / tháng',
    priceLabelEn: '49,000₫ / mo',
  },
  {
    id: 'yearly',
    nameVi: 'Gói Năm (Tiết kiệm 32%)',
    nameEn: 'Yearly Couple-Pass (Save 32%)',
    priceVnd: 399_000,
    priceLabelVi: '399.000₫ / năm',
    priceLabelEn: '399,000₫ / yr',
    badgeVi: 'Phổ biến nhất',
    badgeEn: 'Most Popular',
  },
  {
    id: 'founding',
    nameVi: 'Founding Couple (Trọn đời)',
    nameEn: 'Founding Couple (Lifetime)',
    priceVnd: 799_000,
    priceLabelVi: '799.000₫ trọn đời',
    priceLabelEn: '799,000₫ lifetime',
    badgeVi: '1 lần duy nhất',
    badgeEn: 'One-time',
  },
];

export interface TasteCardData {
  coffeeOrder: string;
  favoriteFoods: string;
  allergies: string;
  clothingSize: string;
  shoeSize: string;
  travelVibe: string;
  giftWishlist: string;
}

export const EMPTY_TASTE_CARD: TasteCardData = {
  coffeeOrder: '',
  favoriteFoods: '',
  allergies: '',
  clothingSize: '',
  shoeSize: '',
  travelVibe: '',
  giftWishlist: '',
};

export interface TasteFieldMeta {
  key: keyof TasteCardData;
  labelVi: string;
  labelEn: string;
  placeholderVi: string;
  placeholderEn: string;
  highlightWarning?: boolean;
}

export const TASTE_CARD_FIELDS: TasteFieldMeta[] = [
  {
    key: 'coffeeOrder',
    labelVi: 'Đồ uống tủ',
    labelEn: 'Go-to Drink',
    placeholderVi: 'VD: Matcha Latte ít ngọt, 50% đá',
    placeholderEn: 'e.g. Iced Matcha Latte, less sweet',
  },
  {
    key: 'favoriteFoods',
    labelVi: 'Món ăn yêu thích',
    labelEn: 'Favorite Foods',
    placeholderVi: 'VD: Pizza 4P’s, Dimsum, Lẩu bò',
    placeholderEn: 'e.g. Neapolitan Pizza, Dimsum, Hotpot',
  },
  {
    key: 'allergies',
    labelVi: 'Dị ứng / Không ăn được',
    labelEn: 'Allergies / Dislikes',
    placeholderVi: 'VD: Không ăn hành ngò, dị ứng hải sản vỏ cứng',
    placeholderEn: 'e.g. No cilantro, shellfish allergy',
    highlightWarning: true,
  },
  {
    key: 'clothingSize',
    labelVi: 'Size quần áo',
    labelEn: 'Clothing Size',
    placeholderVi: 'VD: Áo M / Quần 30',
    placeholderEn: 'e.g. Top M / Bottom 30',
  },
  {
    key: 'shoeSize',
    labelVi: 'Size giày',
    labelEn: 'Shoe Size',
    placeholderVi: 'VD: EU 41 (26cm)',
    placeholderEn: 'e.g. EU 41 (US 8)',
  },
  {
    key: 'travelVibe',
    labelVi: 'Gu du lịch',
    labelEn: 'Travel Vibe',
    placeholderVi: 'VD: Đà Lạt chill, cafe sáng, không chạy lịch dày',
    placeholderEn: 'e.g. Slow highland mornings, boutique cafés',
  },
  {
    key: 'giftWishlist',
    labelVi: 'Gợi ý quà tặng',
    labelEn: 'Gift Wishlist',
    placeholderVi: 'VD: Nước hoa mùi gỗ nhẹ, sách thiết kế',
    placeholderEn: 'e.g. Woody perfume, design hardcover books',
  },
];

/**
 * Computes remaining countdown seconds for Together Booth synced shutter.
 */
export function computeSyncedCountdownSeconds(captureAtMs: number, nowMs: number = Date.now()): number {
  const diff = captureAtMs - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / 1000);
}
