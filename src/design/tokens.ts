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
  electricBlue: string;
  info: string;
  infoSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  verifiedBlue: string;
  heartPink: string;
  catGaming: string;
  catMusic: string;
  catTech: string;
  catCreators: string;
  catNature: string;
}

export const basePalette: SparziPalette = {
  voidBg: '#020714',
  baseBg: '#040C1E',
  deepSurface: '#07142E',
  cardSurface: '#091A3B',
  elevatedSurface: '#0F2756',
  inputSurface: '#051026',
  borderSubtle: 'rgba(56, 189, 248, 0.22)',
  borderStrong: 'rgba(46, 204, 113, 0.48)',
  emeraldDark: '#0C7A26',
  emerald: '#16A338',
  emeraldBright: '#3EE659',
  emeraldSoft: 'rgba(34, 211, 78, 0.16)',
  emeraldBorder: 'rgba(62, 230, 89, 0.55)',
  textPrimary: '#FFFFFF',
  textSecondary: '#D4E0F5',
  textMuted: '#94A8C7',
  textOnAccent: '#031509',
  cobaltGlow: '#1D6BFF',
  electricBlue: '#0088FF',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.16)',
  verifiedBlue: '#1EA7FF',
  heartPink: '#FF3B7F',
  catGaming: '#5B3DF5',
  catMusic: '#D91B9B',
  catTech: '#0E7AFE',
  catCreators: '#E84A27',
  catNature: '#0CA678',
};

export const highContrastPalette: SparziPalette = {
  ...basePalette,
  voidBg: '#01040B',
  baseBg: '#020714',
  deepSurface: '#061330',
  cardSurface: '#091C45',
  elevatedSurface: '#12306E',
  borderSubtle: 'rgba(147, 210, 255, 0.55)',
  borderStrong: 'rgba(110, 242, 136, 0.85)',
  emerald: '#22C55E',
  emeraldBright: '#7BFF96',
  textSecondary: '#E8F0FF',
  textMuted: '#CBD8EE',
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
  xl: 22,
  pill: 999,
} as const;

export const touchTargetMin = 44;

export const typeScale = {
  hero: { fontSize: 36, fontWeight: '900' as const, lineHeight: 40, letterSpacing: -1 },
  title: { fontSize: 22, fontWeight: '800' as const, lineHeight: 28, letterSpacing: -0.3 },
  subtitle: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '700' as const, lineHeight: 21 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  micro: { fontSize: 11, fontWeight: '700' as const, lineHeight: 15, letterSpacing: 0.2 },
} as const;
