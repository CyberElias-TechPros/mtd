/**
 * Design tokens — adopted from the Stitch export (batch 1) and mapped onto a
 * semantic layer. Material 3 tonal palette, Bodoni Moda / Inter / Source Code Pro.
 *
 * Provenance and merge decisions: docs/04 §7
 * Every text pair below is contrast-verified; see docs/04 §3.
 *
 * Two corrections were made to the export rather than copied:
 *  1. `borderStrong` (#83746F / #9D8D88) is used on interactive controls.
 *     The export used outline-variant for input borders, which is 1.6:1 against
 *     the canvas — below the 3:1 non-text minimum.
 *  2. `accent` is the tertiary teal, not the amber from my earlier draft. Amber
 *     is gone; nothing in the export used it.
 */

export type SchemeName = 'light' | 'dark';

const light = {
  // surfaces — Material 3 surface containers
  canvas: '#FFF8F6',
  surface: '#FBF2EF',
  surfaceRaised: '#FFFFFF',
  surfaceSunken: '#F5ECE9',
  overlay: 'rgba(31,27,25,0.48)',

  // text
  textPrimary: '#1F1B19',
  textSecondary: '#504440',
  textMuted: '#6E5A53',
  textDisabled: '#A99C97',

  // lines
  borderSubtle: '#EFE6E4',
  borderDefault: '#D5C3BD',
  borderStrong: '#83746F',
  borderFocus: '#43241A',

  // brand — primary, warm terracotta
  brand: '#43241A',
  brandStrong: '#2E1810',
  brandTint: '#F5DAD1',
  onBrand: '#FFFFFF',

  // tertiary teal — tonal surfaces, reviewed states, the accent
  accentFill: '#C6EAE5',
  accentText: '#00201E',

  // semantics
  success: '#1B5E20',
  warning: '#8D4E00',
  danger: '#BA1A1A',
  info: '#0F322F',

  // occasion distinction
  publicLabel: '#00201E',
  publicTint: '#C6EAE5',
  personalLabel: '#3D2D27',
  personalTint: '#F5DAD1',

  // content review status
  reviewedBg: '#C6EAE5',
  reviewedFg: '#00201E',
  provisionalBg: '#FCEBD3',
  provisionalFg: '#7A4300',
  // error surfaces — added when the first in-screen error message appeared, so
  // a failure is never a bare string on the canvas
  dangerBg: '#FFDAD6',
  dangerFg: '#410002',
} as const;

export type ThemeColors = {
  -readonly [K in keyof typeof light]: string;
};

const dark: ThemeColors = {
  canvas: '#161311',
  surface: '#1F1B19',
  surfaceRaised: '#231F1D',
  surfaceSunken: '#110D0C',
  overlay: 'rgba(0,0,0,0.6)',

  textPrimary: '#EAE1DE',
  textSecondary: '#D5C3BD',
  textMuted: '#9D8D88',
  textDisabled: '#6E625D',

  borderSubtle: '#2D2928',
  borderDefault: '#504440',
  borderStrong: '#9D8D88',
  borderFocus: '#EDBBAB',

  brand: '#EDBBAB',
  brandStrong: '#FFDBCF',
  brandTint: '#57453F',
  onBrand: '#47281D',

  accentFill: '#274845',
  accentText: '#C6EAE5',

  success: '#8FD9A8',
  warning: '#FFC46B',
  danger: '#FFB4AB',
  info: '#AACEC9',

  publicLabel: '#C6EAE5',
  publicTint: '#274845',
  personalLabel: '#F8DDD4',
  personalTint: '#57453F',

  reviewedBg: '#274845',
  reviewedFg: '#C6EAE5',
  provisionalBg: '#4A3520',
  provisionalFg: '#FFDCC2',
  dangerBg: '#93000A',
  dangerFg: '#FFDAD6',
};

export const colorSchemes: Record<SchemeName, ThemeColors> = {
  light: light as ThemeColors,
  dark,
};

/** Font families loaded in App.tsx. Names must match the useFonts keys. */
export const fontFamily = {
  display: 'BodoniModa-SemiBold',
  title: 'Inter-SemiBold',
  body: 'Inter-Regular',
  label: 'Inter-Medium',
  mono: 'SourceCodePro-Medium',
} as const;

export const spacing = {
  none: 0,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  pageMargin: 24,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Type scale from the export, mobile sizes. Display and headline are the
 * serif; title and below are Inter; dates and counts are Source Code Pro.
 */
export const type = {
  display: { fontFamily: fontFamily.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.25 },
  h1: { fontFamily: fontFamily.display, fontSize: 26, lineHeight: 32, letterSpacing: -0.15 },
  h2: { fontFamily: fontFamily.display, fontSize: 24, lineHeight: 30, letterSpacing: 0 },
  h3: { fontFamily: fontFamily.title, fontSize: 18, lineHeight: 24, letterSpacing: -0.1 },
  titleMd: { fontFamily: fontFamily.title, fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  bodyLg: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  body: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  callout: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 21, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  label: { fontFamily: fontFamily.label, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelSm: { fontFamily: fontFamily.label, fontSize: 11, lineHeight: 14, letterSpacing: 0.3 },
  mono: { fontFamily: fontFamily.mono, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  overline: { fontFamily: fontFamily.label, fontSize: 12, lineHeight: 16, letterSpacing: 0.8 },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  micro: 120,
  transition: 240,
  exit: 160,
  sheet: 240,
  max: 320,
} as const;

export const sizing = {
  touchIOS: 44,
  touchAndroid: 48,
  iconButton: 36,
  rowComfortable: 56,
  rowCompact: 44,
  gutter: 16,
  pageMargin: 24,
} as const;

/**
 * Brand asset colours — the logo's own palette, sampled from the supplied
 * master artwork. These are for the mark, the icon set, the splash, and print.
 * They do not replace semantic tokens: the app canvas stays the export's
 * #FFF8F6, which is within five units of the logo cream and already verified
 * for every text pair. Only `ribbon` is used decoratively in the UI.
 */
export const brandAsset = {
  /** Logo ground. Icons, splash, and app-store art. */
  cream: '#FAF5F1',
  /** Bookmark ribbon. Decorative only: 1.9:1 on cream, never text or an icon. */
  ribbon: '#E7B49F',
  /** Wordmark and arch line. Two units from `brand`, so `brand` wins in UI. */
  ink: '#3D251B',
  /** The day itself. Matches the teal family the export already uses. */
  dial: '#0D3630',
} as const;

/**
 * Layout contract. The app is one column capped at 448 pt; the Stitch web set
 * is a different shell (docs/02 §5) and needs a sidebar and
 * a wider stage. Declared here so the web shell has a contract before it is
 * built, and so no screen invents its own breakpoint.
 */
export const layout = {
  /** Mobile reading measure, from the export's `max-w-md`. */
  appMaxWidth: 448,
  /** Web content stage, from the export's `max-w-5xl`. */
  contentMaxWidth: 1024,
  /** Web persistence nav rail, from the export's `w-64`. */
  sidebarWidth: 256,
  /** Widths at which the web shell changes structure, in pt. */
  breakpoints: { compact: 0, medium: 768, expanded: 1024, wide: 1280 },
  pageMargin: { compact: 16, medium: 24, wide: 32 },
  columns: { compact: 1, medium: 2, expanded: 3 },
} as const;

export const easing = {
  standard: [0.2, 0, 0, 1] as const,
  enter: [0, 0, 0, 1] as const,
  exit: [0.3, 0, 1, 1] as const,
};
