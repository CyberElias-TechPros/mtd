/**
 * Design tokens — v0.4.0, "almanac".
 *
 * A printed-almanac language for a phone: warm paper, ink, one ember accent,
 * gold hairlines, and a deep espresso hero that behaves like a cover. The
 * previous version was correct and quiet to the point of disappearing — every
 * surface was the same cream, every card the same 1 pt grey outline, nothing
 * was allowed to be the loudest thing on screen.
 *
 * What changed and why:
 *  1. A real accent ramp (ember / gold / rose / teal) so colour can carry
 *     meaning: ember = you or the primary act, gold = a day worth marking,
 *     rose = personal, teal = public, mint = reviewed.
 *  2. Elevation. Cards now float on layered shadows instead of relying on a
 *     hairline that measured 1.7:1 against white. Hairlines are decorative
 *     again; controls use `borderStrong`, which is above 3:1.
 *  3. Gradients as tokens, not ad-hoc hexes in screens, so every surface in
 *     both schemes is defined in one place.
 *  4. A larger editorial type scale. The serif is allowed to be big; Bodoni at
 *     40 pt is the whole reason it is in the bundle.
 *
 * Contrast is verified in `docs/04` §3 and re-checked mechanically by
 * `src/theme/contrast.test.ts`, which fails the gate if a text pair drops below
 * AA. Tokens marked "decorative" are never used for text or for a control's
 * boundary.
 */

export type SchemeName = 'light' | 'dark';

const light = {
  // surfaces — warm paper, white cards
  canvas: '#FDF8F4',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceSunken: '#F6EDE4',
  /** A darker wash for inset wells, e.g. the month grid in Calendar. */
  surfaceWell: '#F9F1E9',
  overlay: 'rgba(26,17,13,0.52)',

  // text
  textPrimary: '#1D1613',
  textSecondary: '#4A3A34',
  textMuted: '#6B5750',
  textDisabled: '#8C7B73',

  // lines — hairline is decorative, strong is for controls
  borderSubtle: '#F2E7DD',
  borderDefault: '#E3D2C5',
  borderStrong: '#8A7568',
  borderFocus: '#AF4326',

  // brand — ember, the one loud colour
  brand: '#AF4326',
  brandStrong: '#7C2B16',
  brandTint: '#FBE3D8',
  onBrand: '#FFFFFF',

  // accent — deep teal, the public half
  accentFill: '#DCEBE6',
  accentText: '#0B3B36',

  // semantics
  success: '#1B6B3C',
  warning: '#8A5200',
  danger: '#AE2A1C',
  info: '#12425C',

  // named accents
  ember: '#AF4326',
  emberTint: '#FBE3D8',
  gold: '#7C5A14',
  goldTint: '#F6E8C9',
  rose: '#A63E5E',
  roseTint: '#F9E2E9',
  teal: '#0E5E55',
  tealTint: '#DCEBE6',

  // occasion distinction — always paired with a word and a glyph
  publicLabel: '#0B3B36',
  publicTint: '#DCEBE6',
  personalLabel: '#6E1B2C',
  personalTint: '#F9E2E9',

  // content review status
  reviewedBg: '#DCEBE6',
  reviewedFg: '#0B3B36',
  provisionalBg: '#F8EBCF',
  provisionalFg: '#6B4500',

  // error surfaces
  dangerBg: '#FBE0DC',
  dangerFg: '#4E0F08',

  // hero — the dark cover card
  heroInk: '#FBF1E9',
  heroMuted: '#D9BFAF',
  heroHairline: 'rgba(251,241,233,0.22)',
} as const;

export type ThemeColors = {
  -readonly [K in keyof typeof light]: string;
};

const dark: ThemeColors = {
  canvas: '#12100F',
  surface: '#1B1716',
  surfaceRaised: '#221D1B',
  surfaceSunken: '#0C0A09',
  surfaceWell: '#171312',
  overlay: 'rgba(0,0,0,0.66)',

  textPrimary: '#F4EBE5',
  textSecondary: '#D9C9C0',
  textMuted: '#AE9A91',
  textDisabled: '#7B6A62',

  borderSubtle: '#2A2422',
  borderDefault: '#3E3532',
  borderStrong: '#8C7A70',
  borderFocus: '#F2A88B',

  brand: '#F2A88B',
  brandStrong: '#FFC9B4',
  brandTint: '#4A2A20',
  onBrand: '#3A1709',

  accentFill: '#1F3D39',
  accentText: '#C9E8E1',

  success: '#8FD9A8',
  warning: '#F6C177',
  danger: '#FF9F94',
  info: '#9CC9DC',

  ember: '#F2A88B',
  emberTint: '#4A2A20',
  gold: '#D9B36B',
  goldTint: '#3A2E17',
  rose: '#F0A2B8',
  roseTint: '#3E1F29',
  teal: '#79C7BB',
  tealTint: '#1F3D39',

  publicLabel: '#C9E8E1',
  publicTint: '#1F3D39',
  personalLabel: '#F7C9D6',
  personalTint: '#42222B',

  reviewedBg: '#1F3D39',
  reviewedFg: '#C9E8E1',
  provisionalBg: '#3E2E18',
  provisionalFg: '#F6D9AC',

  dangerBg: '#5C1410',
  dangerFg: '#FFDAD4',

  heroInk: '#FBF1E9',
  heroMuted: '#D9BFAF',
  heroHairline: 'rgba(251,241,233,0.20)',
};

export const colorSchemes: Record<SchemeName, ThemeColors> = {
  light: light as ThemeColors,
  dark,
};

/**
 * Gradients. Each entry is a stop list plus the direction React Native needs.
 * The hero ramp goes espresso → ember and is the visual signature of the app:
 * a dark cover on an otherwise paper-white page.
 */
export const gradients = {
  light: {
    hero: ['#2A1915', '#48211A', '#73331F'] as const,
    heroDeep: ['#1D1310', '#2F1A14'] as const,
    /** Soft page wash behind app bars — paper warmed by sun. */
    pageWash: ['rgba(175,67,38,0.10)', 'rgba(253,248,244,0)'] as const,
    goldRule: ['rgba(156,115,37,0)', 'rgba(156,115,37,0.55)', 'rgba(156,115,37,0)'] as const,
    cardSheen: ['rgba(255,255,255,0.9)', 'rgba(246,237,228,0.65)'] as const,
    scrim: ['rgba(26,17,13,0)', 'rgba(26,17,13,0.06)'] as const,
    /** Aurora blobs behind headers. */
    aurora: ['rgba(175,67,38,0.22)', 'rgba(175,67,38,0.05)', 'rgba(175,67,38,0)'] as const,
    auroraCool: ['rgba(14,94,85,0.18)', 'rgba(14,94,85,0.04)', 'rgba(14,94,85,0)'] as const,
    auroraGold: ['rgba(156,115,37,0.18)', 'rgba(156,115,37,0.04)', 'rgba(156,115,37,0)'] as const,
  },
  dark: {
    hero: ['#241719', '#3C1C15', '#5B2A1B'] as const,
    heroDeep: ['#171011', '#241614'] as const,
    pageWash: ['rgba(242,168,139,0.10)', 'rgba(18,16,15,0)'] as const,
    goldRule: ['rgba(217,179,107,0)', 'rgba(217,179,107,0.45)', 'rgba(217,179,107,0)'] as const,
    cardSheen: ['rgba(34,29,27,0.95)', 'rgba(27,23,22,0.75)'] as const,
    scrim: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)'] as const,
    aurora: ['rgba(242,168,139,0.20)', 'rgba(242,168,139,0.04)', 'rgba(242,168,139,0)'] as const,
    auroraCool: ['rgba(121,199,187,0.16)', 'rgba(121,199,187,0.03)', 'rgba(121,199,187,0)'] as const,
    auroraGold: ['rgba(217,179,107,0.16)', 'rgba(217,179,107,0.03)', 'rgba(217,179,107,0)'] as const,
  },
} as const;

export type Gradients = (typeof gradients)[SchemeName];

/**
 * Elevation. On light paper a shadow is what separates a card from the page; in
 * dark mode shadows are almost invisible, so the same names carry a lower
 * opacity and lean on surface lightness instead.
 */
export const shadows = {
  light: {
    none: {},
    soft: {
      shadowColor: '#3A1E12',
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 3,
    },
    lifted: {
      shadowColor: '#3A1E12',
      shadowOpacity: 0.14,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: 16 },
      elevation: 9,
    },
    hero: {
      shadowColor: '#5A2413',
      shadowOpacity: 0.28,
      shadowRadius: 32,
      shadowOffset: { width: 0, height: 18 },
      elevation: 14,
    },
    dock: {
      shadowColor: '#2A1610',
      shadowOpacity: 0.16,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: -6 },
      elevation: 16,
    },
  },
  dark: {
    none: {},
    soft: {
      shadowColor: '#000000',
      shadowOpacity: 0.3,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 2,
    },
    lifted: {
      shadowColor: '#000000',
      shadowOpacity: 0.42,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 },
      elevation: 8,
    },
    hero: {
      shadowColor: '#000000',
      shadowOpacity: 0.55,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: 16 },
      elevation: 12,
    },
    dock: {
      shadowColor: '#000000',
      shadowOpacity: 0.5,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: -4 },
      elevation: 14,
    },
  },
} as const;

export type Shadows = (typeof shadows)[SchemeName];
export type ShadowName = keyof Shadows;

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
  xxxl: 56,
  pageMargin: 20,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 34,
  pill: 999,
} as const;

/**
 * Type scale. The serif carries display and headline sizes; the numerals in a
 * date block are the serif too, at a size nothing else in the app reaches.
 */
export const type = {
  heroNumeral: { fontFamily: fontFamily.display, fontSize: 72, lineHeight: 74, letterSpacing: -2.4 },
  numeral: { fontFamily: fontFamily.display, fontSize: 40, lineHeight: 42, letterSpacing: -1.2 },
  display: { fontFamily: fontFamily.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  h1: { fontFamily: fontFamily.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: fontFamily.display, fontSize: 23, lineHeight: 29, letterSpacing: -0.2 },
  h3: { fontFamily: fontFamily.title, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  titleMd: { fontFamily: fontFamily.title, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  bodyLg: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 25, letterSpacing: 0 },
  body: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 23, letterSpacing: 0 },
  callout: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 21, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, letterSpacing: 0 },
  label: { fontFamily: fontFamily.label, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  labelSm: { fontFamily: fontFamily.label, fontSize: 11, lineHeight: 14, letterSpacing: 0.3 },
  mono: { fontFamily: fontFamily.mono, fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  eyebrow: { fontFamily: fontFamily.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1.6 },
  overline: { fontFamily: fontFamily.label, fontSize: 12, lineHeight: 16, letterSpacing: 0.8 },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  micro: 120,
  transition: 240,
  exit: 160,
  sheet: 300,
  max: 420,
  /** Stagger between items when a screen enters. */
  stagger: 55,
} as const;

/** Spring presets for the press-and-settle feel. */
export const springs = {
  press: { damping: 18, stiffness: 320, mass: 0.6 },
  enter: { damping: 20, stiffness: 180, mass: 0.9 },
} as const;

export const sizing = {
  touchIOS: 44,
  touchAndroid: 48,
  iconButton: 38,
  rowComfortable: 60,
  rowCompact: 48,
  gutter: 16,
  pageMargin: 20,
  /** Height of the floating dock, excluding the safe-area inset. */
  dock: 62,
  /** Extra bottom padding a scroll view needs so the dock never covers content. */
  dockSpace: 108,
} as const;

/**
 * Brand asset colours — the logo's own palette, sampled from the supplied
 * master artwork. These are for the mark, the icon set, the splash, and print.
 * They do not replace semantic tokens.
 */
export const brandAsset = {
  /** Logo ground. Icons, splash, and app-store art. */
  cream: '#FAF5F1',
  /** Bookmark ribbon. Decorative only: 1.9:1 on cream, never text or an icon. */
  ribbon: '#E7B49F',
  /** Wordmark and arch line. */
  ink: '#3D251B',
  /** The day itself. Matches the teal family tokens use. */
  dial: '#0D3630',
} as const;

/**
 * Layout contract. The app is one column capped at 448 pt; the web shell is a
 * different shell (docs/02 §5) and needs a sidebar and a wider stage.
 */
export const layout = {
  appMaxWidth: 448,
  contentMaxWidth: 1024,
  sidebarWidth: 256,
  breakpoints: { compact: 0, medium: 768, expanded: 1024, wide: 1280 },
  pageMargin: { compact: 16, medium: 24, wide: 32 },
  columns: { compact: 1, medium: 2, expanded: 3 },
} as const;

export const easing = {
  standard: [0.2, 0, 0, 1] as const,
  enter: [0, 0, 0, 1] as const,
  exit: [0.3, 0, 1, 1] as const,
} as const;
