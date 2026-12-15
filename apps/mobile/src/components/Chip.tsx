import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/**
 * Only variants something actually uses. Three more (`ember`, `rose`, `teal`)
 * were declared and never rendered: a palette of intentions rather than of
 * decisions, which is how a design system stops describing the product.
 */
type Variant = 'neutral' | 'outline' | 'gold' | 'public' | 'personal' | 'success' | 'warning' | 'glass';

export type ChipProps = {
  label: string;
  variant?: Variant;
  icon?: IconName;
  /** A 5 pt dot before the label — used where a glyph would be too loud. */
  dot?: boolean;
  onPress?: () => void;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Compact chips live inside dense rows; default chips sit in header rails. */
  size?: 'sm' | 'md';
};

/**
 * Pills. Always carry a word, and carry a glyph whenever the word alone could
 * be ambiguous — public/personal in particular must survive greyscale.
 *
 * `glass` is the on-dark variant for chips sitting on the espresso cover; it is
 * the only variant that is not theme-derived by opacity, because white-on-dark
 * is the one pairing a translucent token cannot fake.
 */
export function Chip({
  label,
  variant = 'neutral',
  icon,
  dot = false,
  onPress,
  selected,
  style,
  size = 'md',
}: ChipProps) {
  const theme = useTheme();
  const { colors } = theme;

  const map: Record<Variant, { bg: string; fg: string; icon?: IconName; border?: string }> = {
    neutral: { bg: colors.surfaceSunken, fg: colors.textSecondary },
    outline: { bg: 'transparent', fg: colors.textSecondary, border: colors.borderStrong },
    gold: { bg: colors.goldTint, fg: colors.gold },
    public: { bg: colors.publicTint, fg: colors.publicLabel, icon: 'public' },
    personal: { bg: colors.personalTint, fg: colors.personalLabel, icon: 'favorite' },
    success: { bg: colors.reviewedBg, fg: colors.reviewedFg, icon: 'verified' },
    warning: { bg: colors.provisionalBg, fg: colors.provisionalFg, icon: 'error-outline' },
    glass: { bg: 'rgba(255,255,255,0.14)', fg: colors.heroInk, border: 'rgba(255,255,255,0.22)' },
  };

  const tone = map[variant];
  const glyph = icon ?? tone.icon;
  const active = selected ?? false;

  const pill = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    backgroundColor: active ? colors.brand : tone.bg,
    borderRadius: theme.radius.pill,
    borderWidth: tone.border ? 1 : 0,
    borderColor: active ? colors.brand : (tone.border ?? 'transparent'),
    paddingHorizontal: size === 'sm' ? theme.spacing.xs + 2 : theme.spacing.sm,
    paddingVertical: size === 'sm' ? 3 : 5,
    // A pill's visual height is ~26 pt, which is fine to look at and too small
    // to hit. The target is brought to 44 pt with a minimum height plus hit
    // slop (48 pt on Android, where the guideline is 48). Touch area, not paint.
    minHeight: size === 'sm' ? 28 : 34,
    justifyContent: 'center' as const,
    columnGap: 5,
  };

  const inner = (
    <>
      {dot ? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: active ? colors.onBrand : tone.fg,
          }}
        />
      ) : null}
      {glyph ? (
        <MaterialIcons
          name={glyph}
          size={size === 'sm' ? 12 : 13}
          color={active ? colors.onBrand : tone.fg}
        />
      ) : null}
      <Text
        variant={size === 'sm' ? 'labelSm' : 'label'}
        style={{ color: active ? colors.onBrand : tone.fg, fontSize: size === 'sm' ? 11 : 12.5 }}
      >
        {label}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <View style={[pill, style]} accessible accessibilityLabel={label}>
        {inner}
      </View>
    );
  }

  return (
    <Tappable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      scaleTo={0.94}
      hitSlop={size === 'sm' ? 10 : 6}
      style={[pill, style]}
    >
      {inner}
    </Tappable>
  );
}
