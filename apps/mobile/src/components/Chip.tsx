import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

type Variant =
  | 'filled'
  | 'outlined'
  | 'tonal'
  | 'public'
  | 'personal'
  | 'neutral'
  | 'success'
  | 'warning';

export type ChipProps = {
  label: string;
  variant?: Variant;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
  style?: StyleProp<ViewStyle>;
};

/**
 * Pills from the export: filled (primary), outlined, and tonal containers.
 *
 * Public and personal always carry an icon *and* a word, so the distinction
 * survives greyscale and colour blindness — never colour alone.
 */
export function Chip({ label, variant = 'neutral', icon, style }: ChipProps) {
  const theme = useTheme();
  const { colors } = theme;

  const map: Record<
    Variant,
    { bg: string; fg: string; border?: string; icon?: React.ComponentProps<typeof MaterialIcons>['name'] }
  > = {
    filled: { bg: colors.brand, fg: colors.onBrand },
    outlined: { bg: colors.surfaceRaised, fg: colors.textPrimary, border: colors.borderDefault },
    tonal: { bg: colors.accentFill, fg: colors.accentText },
    public: { bg: colors.publicTint, fg: colors.publicLabel, icon: 'public' },
    personal: { bg: colors.personalTint, fg: colors.personalLabel, icon: 'person-outline' },
    neutral: { bg: colors.surfaceSunken, fg: colors.textSecondary },
    success: { bg: colors.verifiedBg, fg: colors.verifiedFg, icon: 'check-circle' },
    warning: { bg: colors.provisionalBg, fg: colors.provisionalFg, icon: 'error-outline' },
  };
  const tone = map[variant];
  const glyph = icon ?? tone.icon;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: tone.bg,
          borderRadius: theme.radius.pill,
          borderWidth: tone.border ? 1 : 0,
          borderColor: tone.border ?? 'transparent',
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 3,
          columnGap: 4,
        },
        style,
      ]}
      accessible
      accessibilityLabel={label}
    >
      {glyph ? <MaterialIcons name={glyph} size={13} color={tone.fg} /> : null}
      <Text variant="labelSm" style={{ color: tone.fg }}>
        {label}
      </Text>
    </View>
  );
}
