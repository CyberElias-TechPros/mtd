import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { brandAsset } from '../theme/tokens';
import { Text } from './Text';

/**
 * The Mark The Date mark — arch, bookmark ribbon, dial, and the day itself.
 *
 * Geometry and colours are taken from the supplied logo and match
 * `design/brand/mark.svg` exactly (that file is the master; this component is
 * the in-app rendering, because SVG cannot be rasterised at build time on every
 * platform). If the mark changes, change both, then rerun
 * `design/brand/generate.mjs` for the icon set.
 *
 * Dark mode is an adaptation, not the master: the brown ink would disappear on
 * a dark canvas, so ink follows the text colour and the dial follows the teal
 * accent. The ribbon keeps its terracotta in both schemes — it is the one
 * colour the brand cannot lose.
 */
export type BrandMarkProps = {
  size?: number;
  /** `brand` keeps the logo palette; `mono` draws the whole mark in one ink. */
  variant?: 'brand' | 'mono';
  /** Overrides every stroke and fill. Used by `mono` and by one-colour contexts. */
  color?: string;
  /** Decorative by default; pass a label when the mark stands in for the app name. */
  accessibilityLabel?: string;
};

const ARCH = 'M172 442 V272 a84 84 0 0 1 168 0 V442';
const BASE_TICK = 'M340 442 h26';
const DIAL_ARC = 'M198 320 a58 58 0 0 1 108 -54';
const DIAL_HAND = 'M204 330 L306 222';
const DIAL_TICK = 'M238 334 v20';
const RIBBON = 'M172 442 V272 a84 84 0 0 1 84 -84 V442 l-42 -34 z';

/** The art sits off-centre in its own 512 box; this puts it back on the optical centre. */
const OFFSET = 'translate(-13,-59)';

export function BrandMark({ size = 32, variant = 'brand', color, accessibilityLabel }: BrandMarkProps) {
  const theme = useTheme();
  const mono = variant === 'mono' || color !== undefined;

  // One source of truth for the logo's own colours: `brandAsset` in tokens.ts.
  const ink = color ?? (mono || theme.dark ? theme.colors.textPrimary : brandAsset.ink);
  const ribbon = color ?? brandAsset.ribbon;
  const dial = color ?? (theme.dark ? theme.colors.accentText : brandAsset.dial);

  // Stroke weights are in art units (512 wide); keep them visually constant.
  const archWidth = 9;
  const hairline = 6;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
    >
      <G transform={OFFSET}>
        <G stroke={ink} strokeWidth={archWidth} fill="none" strokeLinecap="round">
          <Path d={ARCH} />
          <Path d={BASE_TICK} />
        </G>
        <G stroke={ink} strokeWidth={hairline} fill="none" strokeLinecap="round" opacity={0.9}>
          <Path d={DIAL_ARC} />
          <Path d={DIAL_HAND} />
          <Path d={DIAL_TICK} />
        </G>
        <Path d={RIBBON} fill={ribbon} />
        <Circle cx={256} cy={276} r={36} fill={dial} />
      </G>
    </Svg>
  );
}

/**
 * Mark plus wordmark. The wordmark is type, not paths: it uses the display
 * serif already loaded by the app, so it stays crisp at every size and in both
 * schemes. Use it once per screen at most — it is an identity, not a header.
 */
export function BrandLockup({ size = 28, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
      <BrandMark size={size} accessibilityLabel={showWordmark ? undefined : 'Mark The Date'} />
      {showWordmark ? <Text variant="h3">Mark The Date</Text> : null}
    </View>
  );
}
