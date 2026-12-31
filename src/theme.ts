// 夜幕 · 白纸、墨字。颜色留给需要主持人辨认的现场状态。

export const colors = {
  bg: '#F5F7FC',
  bgSoft: '#FBFCFE',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF1F9',
  surfaceHigh: '#DFE5F2',
  line: '#DCE2F0',
  lineSoft: '#EDF0F8',
  text: '#181D2A',
  textSecondary: '#4F5668',
  textTertiary: '#60687C',
  accent: '#3D4C8F',
  accentStrong: '#2C3970',
  accentDim: '#E4E8F5',
  onAccent: '#FFFFFF',
  danger: '#A63E36',
  dangerDim: '#F9EAE7',
  success: '#2C6A4F',
  successDim: '#E7F1EA',
  wolf: '#7C5A16',
  wolfDim: '#F6EFD9',
  gold: '#805E18',
  clay: '#9A5B45',
  clayDim: '#F6EAE4',
  privateBg: '#222D5F',
  privateText: '#F4F5FF',
  privateTextSoft: 'rgba(244,245,255,0.74)',
  overlay: 'rgba(20,24,38,0.32)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 6, md: 10, lg: 14, xl: 20, full: 999 } as const;
export const motionTokens = { instant: 80, fast: 140, base: 200, slow: 280, exit: 160 } as const;

type Palette = Record<keyof typeof colors, string>;
export const enamel = { ink: '#222D5F', rim: '#918CC0', foil: '#F4CE8A', pearl: '#F4F5FF' } as const;
export const midnight: Palette = {
  bg: '#10131E', bgSoft: '#141929', surface: '#191E2E', surfaceAlt: '#232B40', surfaceHigh: '#333D57',
  line: '#404C68', lineSoft: '#2C354C', text: '#E8EBF5', textSecondary: '#C0C9DF', textTertiary: '#A2AEC9',
  accent: '#A5B4FC', accentStrong: '#CED6FF', accentDim: '#303B61', onAccent: '#101633',
  danger: '#FFA59F', dangerDim: '#41252F', success: '#8DD8B9', successDim: '#193B38',
  wolf: '#F1C581', wolfDim: '#3B3026', gold: '#E8BB79', clay: '#F1BE99', clayDim: '#372B2C',
  privateBg: '#0B0F1C', privateText: '#E8EBF5', privateTextSoft: 'rgba(232,235,245,0.66)',
  overlay: 'rgba(2,5,14,0.72)',
};

function typography(colors: Palette) { return {
  display: { fontSize: 36, lineHeight: 46, fontWeight: '700' as const, letterSpacing: -0.8, color: colors.text },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.4, color: colors.text },
  title2: { fontSize: 22, lineHeight: 30, fontWeight: '600' as const, letterSpacing: -0.1, color: colors.text },
  headline: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' as const, color: colors.text },
  callout: { fontSize: 15, lineHeight: 21, fontWeight: '500' as const, color: colors.text },
  footnote: { fontSize: 13, lineHeight: 19, fontWeight: '400' as const, color: colors.textSecondary },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: '500' as const, letterSpacing: 0.15, color: colors.textTertiary },
  numeric: { fontSize: 20, lineHeight: 24, fontWeight: '700' as const, fontVariant: ['tabular-nums'] as const, color: colors.text },
} as const; }

export const type = typography(colors);
export type Theme = { colors: Palette; type: typeof type; dark: boolean };
export const dayTheme: Theme = { colors, type, dark: false };
export const nightTheme: Theme = { colors: midnight, type: typography(midnight), dark: true };
export const hitSlop = { top: 10, bottom: 10, left: 10, right: 10 } as const;
