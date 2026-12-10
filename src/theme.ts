// 夜幕 · 白纸、墨字。颜色留给需要主持人辨认的现场状态。

export const colors = {
  bg: '#F5F7FC',
  bgSoft: '#FBFCFE',
  surface: '#FFFFFF',
  surfaceAlt: '#E9EDF8',
  surfaceHigh: '#DDE3F0',
  line: '#DBE1F0',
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
  overlay: 'rgba(20,24,38,0.32)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;
export const radius = { sm: 6, md: 6, lg: 8, xl: 16, full: 999 } as const;
export const motionTokens = { press: 110, release: 150, fast: 140, base: 190, slow: 240, exit: 160 } as const;

export const type = {
  display: { fontSize: 36, lineHeight: 46, fontWeight: '700' as const, letterSpacing: -0.8, color: colors.text },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.4, color: colors.text },
  title2: { fontSize: 22, lineHeight: 30, fontWeight: '600' as const, letterSpacing: -0.1, color: colors.text },
  headline: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' as const, color: colors.text },
  callout: { fontSize: 15, lineHeight: 21, fontWeight: '500' as const, color: colors.text },
  footnote: { fontSize: 13, lineHeight: 19, fontWeight: '400' as const, color: colors.textSecondary },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: '500' as const, letterSpacing: 0.15, color: colors.textTertiary },
  numeric: { fontSize: 20, lineHeight: 24, fontWeight: '700' as const, fontVariant: ['tabular-nums'] as const, color: colors.text },
} as const;

export const hitSlop = { top: 10, bottom: 10, left: 10, right: 10 } as const;
