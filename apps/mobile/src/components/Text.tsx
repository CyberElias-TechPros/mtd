import React from 'react';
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
 * Scaling caps: labelSm, mono and caption cap at 1.6x to protect dense rows;
 * everything else honours the OS setting up to 2x.
 */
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
  const cap = variant === 'caption' || variant === 'labelSm' || variant === 'mono' ? 1.6 : 2;

  return (
    <RNText
      maxFontSizeMultiplier={cap}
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
