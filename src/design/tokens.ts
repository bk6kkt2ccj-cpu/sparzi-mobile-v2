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
  voidBg: '#020612',
  baseBg: '#04091A',
  deepSurface: '#09122B',
  cardSurface: '#0C1735',
  elevatedSurface: '#13234D',
  inputSurface: '#071026',
  borderSubtle: 'rgba(130, 175, 255, 0.16)',
  borderStrong: 'rgba(62, 230, 89, 0.45)',
  emeraldDark: '#0C7A26',
  emerald: '#18D857',
  emeraldBright: '#4EFF85',
  emeraldSoft: 'rgba(24, 216, 87, 0.14)',
  emeraldBorder: 'rgba(78, 255, 133, 0.42)',
  textPrimary: '#FFFFFF',
  textSecondary: '#D8E3F8',
  textMuted: '#98ACC9',
  textOnAccent: '#031509',
  cobaltGlow: '#2D6BFF',
  electricBlue: '#009CFF',
  info: '#4CC9FF',
  infoSoft: 'rgba(76, 201, 255, 0.14)',
  warning: '#FCD34D',
  warningSoft: 'rgba(252, 211, 77, 0.14)',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.15)',
  verifiedBlue: '#29B6FF',
  heartPink: '#FF4785',
  catGaming: '#7C4DFF',
  catMusic: '#F43F9E',
  catTech: '#2998FF',
  catCreators: '#FF6B4A',
  catNature: '#12D69A',
};

export const highContrastPalette: SparziPalette = {
  ...basePalette,
  voidBg: '#01040B',
  baseBg: '#020714',
  deepSurface: '#061330',
  cardSurface: '#0A1C46',
  elevatedSurface: '#133172',
  borderSubtle: 'rgba(147, 210, 255, 0.58)',
  borderStrong: 'rgba(110, 242, 136, 0.88)',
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
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const touchTargetMin = 44;

export const typeScale = {
  hero: { fontSize: 38, fontWeight: '900' as const, lineHeight: 42, letterSpacing: -1.3 },
  title: { fontSize: 23, fontWeight: '800' as const, lineHeight: 28, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, fontWeight: '800' as const, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '700' as const, lineHeight: 21, letterSpacing: -0.15 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  micro: { fontSize: 11, fontWeight: '700' as const, lineHeight: 14, letterSpacing: 0.25 },
} as const;
