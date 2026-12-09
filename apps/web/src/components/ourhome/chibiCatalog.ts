import type { ChibiGender } from '@/providers/OurhomeProvider';

export const CHIBI_SKIN_TONES = [
  { id: 'porcelain', labelVi: 'Trắng sứ', labelEn: 'Porcelain', hex: '#FFE7DB', shade: '#F5CBB8' },
  { id: 'warm', labelVi: 'Kem ấm', labelEn: 'Warm Ivory', hex: '#FCD8BF', shade: '#E8B799' },
  { id: 'peach', labelVi: 'Hồng đào', labelEn: 'Peach', hex: '#F6C6A5', shade: '#DFA480' },
  { id: 'tan', labelVi: 'Mật ong', labelEn: 'Honey Tan', hex: '#DDA982', shade: '#C0885F' },
] as const;

export const CHIBI_HAIR_STYLES: {
  id: string;
  labelVi: string;
  labelEn: string;
  genders: ChibiGender[];
}[] = [
  { id: 'short_soft', labelVi: 'Tóc ngắn gọn', labelEn: 'Soft Short', genders: ['male'] },
  { id: 'parted_waves', labelVi: 'Rẽ ngôi lãng tử', labelEn: 'Parted Waves', genders: ['male'] },
  { id: 'male_layer', labelVi: 'Layer Hàn Quốc', labelEn: 'Korean Layer', genders: ['male'] },
  { id: 'male_curly', labelVi: 'Xoăn nhẹ', labelEn: 'Soft Curls', genders: ['male'] },
  { id: 'long_silky', labelVi: 'Tóc dài suôn', labelEn: 'Long Silky', genders: ['female'] },
  { id: 'bob_bangs', labelVi: 'Tóc Bob mái thưa', labelEn: 'Bob & Bangs', genders: ['female'] },
  { id: 'messy_bun', labelVi: 'Búi củ tỏi', labelEn: 'Cozy Bun', genders: ['female'] },
  { id: 'curly_fluff', labelVi: 'Xoăn bồng bềnh', labelEn: 'Fluffy Curls', genders: ['female'] },
];

export const CHIBI_HAIR_COLORS = [
  { id: '#2B2220', labelVi: 'Đen hạt dẻ', labelEn: 'Espresso', hex: '#2B2220', highlight: '#4A3C38' },
  { id: '#5C4033', labelVi: 'Nâu socola', labelEn: 'Cocoa', hex: '#5C4033', highlight: '#7D5A4A' },
  { id: '#B67B50', labelVi: 'Trà sữa', labelEn: 'Milk Tea', hex: '#B67B50', highlight: '#D19A72' },
  { id: '#E6B87D', labelVi: 'Vàng mật ong', labelEn: 'Honey Blonde', hex: '#E6B87D', highlight: '#F4D4A7' },
  { id: '#FF8FA3', labelVi: 'Hồng Pastel', labelEn: 'Pastel Rose', hex: '#FF8FA3', highlight: '#FFB3C1' },
  { id: '#60A5FA', labelVi: 'Xanh khói', labelEn: 'Sky Slate', hex: '#60A5FA', highlight: '#93C5FD' },
] as const;

export const CHIBI_OUTFITS: {
  id: string;
  labelVi: string;
  labelEn: string;
  primary: string;
  secondary: string;
  genders: ChibiGender[];
}[] = [
  { id: 'pastel_tee', labelVi: 'Áo thun Pastel', labelEn: 'Pastel Tee', primary: '#93E2F4', secondary: '#4A7C9B', genders: ['male', 'female'] },
  { id: 'hoodie_cozy', labelVi: 'Hoodie Ấm áp', labelEn: 'Cozy Hoodie', primary: '#CBD5E1', secondary: '#64748B', genders: ['male', 'female'] },
  { id: 'pijama_stripe', labelVi: 'Pijama Kẻ', labelEn: 'Striped Pajamas', primary: '#BAE6FD', secondary: '#0284C7', genders: ['male'] },
  { id: 'shirt_casual', labelVi: 'Sơ mi ở nhà', labelEn: 'Casual Shirt', primary: '#E2E8F0', secondary: '#475569', genders: ['male'] },
  { id: 'apron_chef', labelVi: 'Tạp dề Bếp', labelEn: 'Home Chef', primary: '#FEF3C7', secondary: '#D97706', genders: ['male', 'female'] },
  { id: 'pijama_cloud', labelVi: 'Pijama Mây', labelEn: 'Cloud Pajamas', primary: '#FFD1DC', secondary: '#F497B6', genders: ['female'] },
  { id: 'cardigan_warm', labelVi: 'Len Cardigan', labelEn: 'Warm Cardigan', primary: '#D8B4FE', secondary: '#7E22CE', genders: ['female'] },
  { id: 'dress_linen', labelVi: 'Váy Linen kem', labelEn: 'Linen Dress', primary: '#FDE68A', secondary: '#B45309', genders: ['female'] },
];

export const CHIBI_ACCESSORIES: {
  id: string;
  labelVi: string;
  labelEn: string;
  genders: ChibiGender[];
}[] = [
  { id: 'none', labelVi: 'Không có', labelEn: 'None', genders: ['male', 'female'] },
  { id: 'glasses_round', labelVi: 'Kính tròn', labelEn: 'Round Glasses', genders: ['male', 'female'] },
  { id: 'headphones', labelVi: 'Tai nghe cổ', labelEn: 'Headphones', genders: ['male'] },
  { id: 'beanie', labelVi: 'Mũ len Beanie', labelEn: 'Beanie', genders: ['male'] },
  { id: 'blush_bandaid', labelVi: 'Băng cá nhân', labelEn: 'Cute Bandage', genders: ['male', 'female'] },
  { id: 'hairpin_star', labelVi: 'Kẹp sao', labelEn: 'Star Hairpin', genders: ['female'] },
  { id: 'headband_cat', labelVi: 'Bờm tai mèo', labelEn: 'Cat Ears', genders: ['female'] },
  { id: 'ribbon_bow', labelVi: 'Nơ cài tóc', labelEn: 'Hair Ribbon', genders: ['female'] },
];
