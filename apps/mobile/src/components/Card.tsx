import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Tappable } from './Tappable';

export type CardProps = {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** `paper` floats on the canvas; `quiet` is a flat inset well; `ink` is a dark cover. */
  variant?: 'paper' | 'quiet' | 'ink';
  /** A 3 pt stripe down the leading edge, in a semantic colour. */
  accent?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/**
 * The surface everything is made of.
 *
 * Three variants, three jobs, no overlap:
 *   paper — the default. White, 20 pt radius, a hairline that only catches the
 *           light, and a soft shadow so it sits above the page rather than
 *           being drawn on it.
 *   quiet — an inset well for grouped rows, no shadow, no border.
 *   ink   — the espresso cover used for the hero and for emphasis.
 *
 * The previous version had one variant and a 1 pt grey outline; twenty cards in
 * a row looked like a spreadsheet. Elevation is what was missing.
 */
export function Card({
  children,
  onPress,
  style,
  padded = true,
  variant = 'paper',
  accent,
  accessibilityLabel,
  accessibilityHint,
}: CardProps) {
  const theme = useTheme();

  const background =
    variant === 'ink'
      ? theme.colors.textPrimary
      : variant === 'quiet'
        ? theme.colors.surfaceWell
        : theme.colors.surface;

  const base: ViewStyle = {
    backgroundColor: background,
    borderRadius: theme.radius.lg,
    padding: padded ? theme.spacing.md : 0,
    borderWidth: variant === 'paper' ? StyleSheet.hairlineWidth * 2 : 0,
    borderColor: theme.colors.borderSubtle,
    overflow: 'hidden',
    ...(variant === 'paper' ? theme.shadows.soft : null),
    ...(variant === 'ink' ? theme.shadows.lifted : null),
  };

  const inner = (
    <>
      {accent ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            backgroundColor: accent,
          }}
        />
      ) : null}
      {children}
    </>
  );

  if (!onPress) {
    return <View style={[base, accent ? { paddingStart: theme.spacing.md + 3 } : null, style]}>{inner}</View>;
  }

  return (
    <Tappable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint ?? 'Opens details'}
      style={[base, accent ? { paddingStart: theme.spacing.md + 3 } : null, style]}
    >
      {inner}
    </Tappable>
  );
}
