import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

export type AuroraProps = {
  /** Warm ember, cool teal, or a mix — one per screen, so no two screens look alike. */
  variant?: 'warm' | 'cool' | 'mixed';
  height?: number;
  opacity?: number;
};

/**
 * The soft colour bloom behind a screen's header.
 *
 * A flat cream canvas reads as "unfinished document"; a warm bloom that fades
 * to the same cream reads as a printed page with light on it. It is drawn with
 * three radial gradients rather than a bitmap, so it is resolution independent,
 * costs no bundle size, and follows the theme.
 *
 * Purely decorative: hidden from assistive technology and never interactive.
 */
export function Aurora({ variant = 'warm', height = 420, opacity }: AuroraProps) {
  const theme = useTheme();
  const raw = React.useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');
  const warm = `warm${uid}`;
  const cool = `cool${uid}`;
  const gold = `gold${uid}`;

  const showCool = variant === 'cool' || variant === 'mixed';
  const showWarm = variant === 'warm' || variant === 'mixed';

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { height, overflow: 'hidden', opacity: opacity ?? 1 }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 420" preserveAspectRatio="xMidYMin slice">
        <Defs>
          <RadialGradient id={warm} cx="50%" cy="50%" r="50%">
            {theme.gradients.aurora.map((stop, index) => (
              <Stop
                key={stop}
                offset={index / (theme.gradients.aurora.length - 1)}
                stopColor={stop}
                stopOpacity={1}
              />
            ))}
          </RadialGradient>
          <RadialGradient id={cool} cx="50%" cy="50%" r="50%">
            {theme.gradients.auroraCool.map((stop, index) => (
              <Stop
                key={stop}
                offset={index / (theme.gradients.auroraCool.length - 1)}
                stopColor={stop}
                stopOpacity={1}
              />
            ))}
          </RadialGradient>
          <RadialGradient id={gold} cx="50%" cy="50%" r="50%">
            {theme.gradients.auroraGold.map((stop, index) => (
              <Stop
                key={stop}
                offset={index / (theme.gradients.auroraGold.length - 1)}
                stopColor={stop}
                stopOpacity={1}
              />
            ))}
          </RadialGradient>
        </Defs>
        {showWarm ? <Circle cx={-30} cy={40} r={220} fill={`url(#${warm})`} /> : null}
        {showCool ? <Circle cx={410} cy={120} r={200} fill={`url(#${cool})`} /> : null}
        {showWarm ? <Circle cx={300} cy={-70} r={190} fill={`url(#${gold})`} /> : null}
      </Svg>
    </View>
  );
}
