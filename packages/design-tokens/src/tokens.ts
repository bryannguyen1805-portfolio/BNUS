export type ThemeMode = 'light' | 'dark' | 'system';

export const brandTokens = {
  name: 'bnus.',
  descriptor: 'Couple',
  slogan: 'Just us, always.',
  colors: {
    bnCyan: '#08C9E8',
    bnBlue: '#075BEE',
    softRose: '#FF7FA3',
    inkNavy: '#152C49',
    cloud: '#F5F7FC',
    darkSurface: '#0B2E50',
  },
  fonts: {
    sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  radius: {
    sm: '10px',
    md: '16px',
    lg: '22px',
    xl: '28px',
    full: '9999px',
  },
} as const;

export const lightTheme = {
  bgApp: '#F5F7FC',
  bgSurface: '#FFFFFF',
  bgSubtle: '#EDF2FA',
  textPrimary: '#152C49',
  textSecondary: '#475E7B',
  textMuted: '#6B7F99',
  border: '#DCE5F2',
  accentPrimary: '#075BEE',
  accentCyan: '#08C9E8',
  accentRose: '#FF7FA3',
} as const;

export const darkTheme = {
  bgApp: '#071B30',
  bgSurface: '#0B2E50',
  bgSubtle: '#123A61',
  textPrimary: '#F5F7FC',
  textSecondary: '#C5D5E8',
  textMuted: '#8DA5C2',
  border: '#1B4670',
  accentPrimary: '#08C9E8',
  accentCyan: '#08C9E8',
  accentRose: '#FF7FA3',
} as const;
