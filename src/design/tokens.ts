export interface SparziPalette {
  voidBg: string;
  baseBg: string;
  deepSurface: string;
  cardSurface: string;
  elevatedSurface: string;
  inputSurface: string;
  borderSubtle: string;
  borderStrong: string;
  emeraldDark: string;
  emerald: string;
  emeraldBright: string;
  emeraldSoft: string;
  emeraldBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnAccent: string;
  cobaltGlow: string;
  info: string;
  infoSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
}

export const basePalette: SparziPalette = {
  voidBg: '#030816',
  baseBg: '#050D24',
  deepSurface: '#0A1C46',
  cardSurface: '#0E2559',
  elevatedSurface: '#153478',
  inputSurface: '#06112C',
  borderSubtle: 'rgba(147, 197, 253, 0.20)',
  borderStrong: 'rgba(147, 197, 253, 0.42)',
  emeraldDark: '#0D7A3B',
  emerald: '#16A34A',
  emeraldBright: '#4ADE80',
  emeraldSoft: 'rgba(34, 197, 94, 0.16)',
  emeraldBorder: 'rgba(74, 222, 128, 0.45)',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textOnAccent: '#03150B',
  cobaltGlow: '#2563EB',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
};

export const highContrastPalette: SparziPalette = {
  ...basePalette,
  voidBg: '#01040D',
  baseBg: '#020715',
  deepSurface: '#081840',
  cardSurface: '#0B1F52',
  elevatedSurface: '#133075',
  borderSubtle: 'rgba(191, 219, 254, 0.48)',
  borderStrong: 'rgba(219, 234, 254, 0.85)',
  emerald: '#22C55E',
  emeraldBright: '#86EFAC',
  textSecondary: '#E2E8F0',
  textMuted: '#CBD5E1',
};

export function getPalette(highContrast: boolean): SparziPalette {
  return highContrast ? highContrastPalette : basePalette;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const touchTargetMin = 44;

export const typeScale = {
  hero: { fontSize: 34, fontWeight: '900' as const, lineHeight: 40, letterSpacing: -0.7 },
  title: { fontSize: 22, fontWeight: '800' as const, lineHeight: 28, letterSpacing: -0.3 },
  subtitle: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '700' as const, lineHeight: 21 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  micro: { fontSize: 11, fontWeight: '700' as const, lineHeight: 15, letterSpacing: 0.25 },
} as const;
