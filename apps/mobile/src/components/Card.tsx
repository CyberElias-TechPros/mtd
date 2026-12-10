import React from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export type CardProps = {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** `lowest` for list containers, `low` for content cards, `high` for emphasis. */
  tone?: 'low' | 'lowest' | 'high';
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/**
 * Surface containers from the export: 16 pt radius, a hairline outline, and
 * tonal background rather than shadow. Dark mode gets no shadow at all —
 * elevation is signalled by surface lightness.
 */
export function Card({
  children,
  onPress,
  style,
  padded = true,
  tone = 'low',
  accessibilityLabel,
  accessibilityHint,
}: CardProps) {
  const theme = useTheme();
  const background =
    tone === 'lowest'
      ? theme.colors.surfaceRaised
      : tone === 'high'
        ? theme.colors.surfaceSunken
        : theme.colors.surface;

  const base: ViewStyle = {
    backgroundColor: background,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderDefault,
    padding: padded ? theme.spacing.md : 0,
  };

  if (!onPress) return <View style={[base, style]}>{children}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint ?? 'Opens details'}
      style={({ pressed }) => [base, { opacity: pressed ? 0.92 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}
