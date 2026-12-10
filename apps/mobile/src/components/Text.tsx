import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { ThemeColors, TypeVariant } from '../theme/tokens';

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  color?: keyof ThemeColors;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
};

/**
 * Typography is always applied through this component so that the scale,
 * text-scaling caps, and colour tokens are consistent everywhere.
 *
 * Scaling caps: caption and overline cap at 1.6x to protect dense rows;
 * everything else honours the OS setting up to 2x (docs/08 §4).
 */
export function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  weight,
  style,
  children,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const spec = theme.type[variant];
  const cap = variant === 'caption' || variant === 'overline' ? 1.6 : 2;

  return (
    <RNText
      maxFontSizeMultiplier={cap}
      {...rest}
      style={[
        {
          fontSize: spec.fontSize,
          lineHeight: spec.lineHeight,
          fontWeight: (weight ?? spec.fontWeight) as TextStyle['fontWeight'],
          letterSpacing: spec.letterSpacing,
          color: theme.colors[color],
          textAlign: align,
        },
        variant === 'overline' ? { textTransform: 'uppercase' as const } : null,
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
