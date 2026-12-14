import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { ThemeColors, TypeVariant } from '../theme/tokens';

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  color?: keyof ThemeColors;
  align?: TextStyle['textAlign'];
  /** Only for tabular date/count columns. Body text uses the token defaults. */
  tabular?: boolean;
};

/**
 * Typography always comes through here so the scale, the loaded font families,
 * and the text-scaling caps stay consistent.
 *
 * The fonts are named weight files (BodoniModa-SemiBold, Inter-Regular…), so no
 * fontWeight is applied — setting one would ask the platform to synthesise a
 * weight that already exists as a file.
 *
 * Scaling caps: the OS setting is honoured, but not without limit. A 72 pt
 * numeral at 3x is 216 pt and tears the cover in half; a 12 pt mono footer at
 * 3x runs off the edge of the page. The caps below are per role rather than one
 * number, because the right limit for a headline is not the right limit for a
 * paragraph:
 *
 *  - display sizes (hero numeral, numeral, display, h1) stop early — they are
 *    already the largest thing on screen and their containers are fixed;
 *  - headings and titles scale further, because their containers wrap;
 *  - body copy, callout and labels honour the full 2x, which is the setting
 *    most people who change text size actually choose;
 *  - dense metadata (caption, labelSm, mono, eyebrow, overline) stops at 1.6x,
 *    because it sits in rows measured in points, not lines.
 */
const SCALE_CAP: Partial<Record<TypeVariant, number>> = {
  heroNumeral: 1.2,
  numeral: 1.3,
  display: 1.4,
  h1: 1.4,
  h2: 1.5,
  h3: 1.7,
  titleMd: 1.8,
  caption: 1.6,
  labelSm: 1.6,
  mono: 1.6,
  eyebrow: 1.6,
  overline: 1.6,
};

/** Everything not listed above: body copy, labels, callouts. */
const DEFAULT_SCALE_CAP = 2;

/**
 * Which variants are headings, and at what level.
 *
 * On the web this is the difference between a page with structure and a page
 * that is a flat pile of `div`s: screen-reader users navigate by heading, and a
 * search engine reads the outline. Every title in the app already goes through
 * this component, so the mapping is stated once here rather than at forty call
 * sites.
 */
const HEADING_LEVEL: Partial<Record<TypeVariant, number>> = { h1: 1, h2: 2, h3: 3 };

export function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  tabular = false,
  style,
  children,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const spec = theme.type[variant];
  const cap = SCALE_CAP[variant] ?? DEFAULT_SCALE_CAP;
  const level = HEADING_LEVEL[variant];

  return (
    <RNText
      maxFontSizeMultiplier={cap}
      {...(level ? { accessibilityRole: 'header' as const } : {})}
      // `aria-level` is a web-only attribute; React Native Web passes it through
      // and the native renderer ignores an unknown prop.
      {...(level ? ({ 'aria-level': level } as Record<string, unknown>) : {})}
      {...rest}
      style={[
        {
          fontFamily: spec.fontFamily,
          fontSize: spec.fontSize,
          lineHeight: spec.lineHeight,
          letterSpacing: spec.letterSpacing,
          color: theme.colors[color],
          textAlign: align,
        },
        tabular ? { fontVariant: ['tabular-nums'] as const } : null,
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
