/**
 * Design tokens — the single source of truth for colour, type, spacing and motion.
 *
 * Mirrors design/tokens.json. Screens and components read from `useTheme()`,
 * never from raw hex, so a brand change is one edit in this file.
 *
 * BRAND SWAP POINT
 * When the Stitch export lands, replace `brand`, `accent` and `occasion.*`
 * in both schemes below. Then re-verify contrast for every pair in
 * docs/08-design-system.md §3 before merging.
 */

export type SchemeName = 'light' | 'dark';

const light = {
  // surfaces
  canvas: '#FDFBF8',
  surface: '#FFFFFF',
  surfaceSunken: '#EFEAE5',
  overlay: 'rgba(20,17,15,0.48)',

  // text
  textPrimary: '#14110F',
  textSecondary: '#3A3532',
  textMuted: '#6B625C',
  textDisabled: '#A39A93',

  // lines
  borderSubtle: '#EFEAE5',
  borderDefault: '#D6CFC9',
  borderFocus: '#3A3596',

  // brand
  brand: '#4B45B8',
  brandStrong: '#3A3596',
  brandTint: '#E8E6FB',
  onBrand: '#FFFFFF',

  // accent — fills only, never small text
  accentFill: '#E9A13B',
  accentText: '#8A5200',

  // semantics
  success: '#1E7A46',
  warning: '#8A5200',
  danger: '#B3261E',
  info: '#1F5FA8',

  // occasion distinction
  publicLabel: '#0B5F59',
  publicTint: '#DDF1EF',
  personalLabel: '#5A2F92',
  personalTint: '#F0E8FA',

  // verified states
  verifiedBg: '#DDF1EF',
  verifiedFg: '#0B5F59',
  provisionalBg: '#FBEFD8',
  provisionalFg: '#8A5200',
};

const dark: typeof light = {
  canvas: '#12100E',
  surface: '#1B1815',
  surfaceSunken: '#0C0A09',
  overlay: 'rgba(0,0,0,0.6)',

  textPrimary: '#F5F1EC',
  textSecondary: '#D9D2CB',
  textMuted: '#A39A93',
  textDisabled: '#6B625C',

  borderSubtle: '#262220',
  borderDefault: '#332E2A',
  borderFocus: '#B8B3F0',

  brand: '#B8B3F0',
  brandStrong: '#D5D2FA',
  brandTint: '#2A2752',
  onBrand: '#14110F',

  accentFill: '#E9A13B',
  accentText: '#F3BE6A',

  success: '#6FCF97',
  warning: '#F3BE6A',
  danger: '#F2938C',
  info: '#8AB8EE',

  publicLabel: '#7FD8CF',
  publicTint: '#0E2E2C',
  personalLabel: '#C9A9EE',
  personalTint: '#241636',

  verifiedBg: '#0E2E2C',
  verifiedFg: '#7FD8CF',
  provisionalBg: '#2E2416',
  provisionalFg: '#F3BE6A',
};

export type ThemeColors = typeof light;

export const colorSchemes: Record<SchemeName, ThemeColors> = { light, dark };

export const spacing = {
  none: 0,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  giant: 64,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const type = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '600', letterSpacing: -0.4 },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.2 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.1 },
  h3: { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: 0 },
  bodyLg: { fontSize: 17, lineHeight: 26, fontWeight: '400', letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 25, fontWeight: '400', letterSpacing: 0 },
  callout: { fontSize: 15, lineHeight: 21, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0.1 },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.8 },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  micro: 120,
  transition: 180,
  sheet: 240,
  max: 320,
} as const;

export const sizing = {
  touchIOS: 44,
  touchAndroid: 48,
  rowComfortable: 56,
  rowCompact: 44,
  gutter: 16,
} as const;

export const easing = {
  standard: [0.2, 0, 0, 1] as const,
  enter: [0, 0, 0, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
};
