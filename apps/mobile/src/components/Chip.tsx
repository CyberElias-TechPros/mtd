import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

type Variant = 'public' | 'personal' | 'neutral' | 'accent-ink' | 'success' | 'warning';

// Amber is a fill; text on it uses a fixed dark ink verified at 8.6:1 (docs/08 §3).
const ACCENT_INK = '#14110F';

export type ChipProps = {
  label: string;
  variant?: Variant;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
};

/**
 * Public vs personal must survive greyscale and colour blindness, so those two
 * variants always carry an icon *and* a word — never colour alone (docs/08 §3).
 */
export function Chip({ label, variant = 'neutral', icon, style }: ChipProps) {
  const theme = useTheme();
  const { colors } = theme;

  const map: Record<Variant, { bg: string; fg: string; icon?: React.ComponentProps<typeof Ionicons>['name'] }> = {
    public: { bg: colors.publicTint, fg: colors.publicLabel, icon: 'globe-outline' },
    personal: { bg: colors.personalTint, fg: colors.personalLabel, icon: 'person-outline' },
    neutral: { bg: colors.surfaceSunken, fg: colors.textSecondary },
    'accent-ink': { bg: colors.accentFill, fg: ACCENT_INK },
    success: { bg: colors.verifiedBg, fg: colors.verifiedFg, icon: 'checkmark-circle' },
    warning: { bg: colors.provisionalBg, fg: colors.provisionalFg, icon: 'alert-circle' },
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
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xxs,
          columnGap: theme.spacing.xxs,
        },
        style,
      ]}
      accessible
      accessibilityLabel={label}
    >
      {glyph ? <Ionicons name={glyph} size={14} color={tone.fg} /> : null}
      <Text variant="caption" style={{ color: tone.fg, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}
