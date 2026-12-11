import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';

export type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Right-hand slot, e.g. a round icon button. */
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * The opening of every screen except Home (which has the cover).
 *
 * The eyebrow is mono, letter-spaced and muted — it is the almanac's page
 * running head. The title is the serif at 28, big enough to anchor the screen
 * without competing with a date numeral.
 */
export function PageHeader({ eyebrow, title, subtitle, action, style }: PageHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        {
          paddingTop: insets.top + theme.spacing.md,
          paddingBottom: theme.spacing.lg,
          flexDirection: 'row',
          alignItems: 'flex-start',
          columnGap: theme.spacing.sm,
        },
        style,
      ]}
    >
      <View style={{ flex: 1, rowGap: theme.spacing.xxs }}>
        {eyebrow ? (
          <Text variant="eyebrow" color="brandStrong">
            {eyebrow.toUpperCase()}
          </Text>
        ) : null}
        <Text variant="h1">{title}</Text>
        {subtitle ? (
          <Text variant="callout" color="textMuted" style={{ marginTop: theme.spacing.xxs }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action ? <View style={{ paddingTop: theme.spacing.xs }}>{action}</View> : null}
    </View>
  );
}

export type IconButtonProps = {
  icon: React.ReactNode;
  onPress: () => void;
  label: string;
  /** `solid` for the one primary action on a screen, `quiet` for the rest. */
  tone?: 'solid' | 'quiet' | 'glass';
  size?: number;
};

export function IconButton({ icon, onPress, label, tone = 'quiet', size = 40 }: IconButtonProps) {
  const theme = useTheme();
  const background =
    tone === 'solid'
      ? theme.colors.brand
      : tone === 'glass'
        ? 'rgba(255,255,255,0.14)'
        : theme.colors.surfaceRaised;

  return (
    <Tappable
      onPress={onPress}
      accessibilityLabel={label}
      scaleTo={0.9}
      hitSlop={8}
      style={{
        width: size,
        height: size,
        borderRadius: theme.radius.pill,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: tone === 'quiet' ? 1 : 0,
        borderColor: theme.colors.borderSubtle,
        ...(tone === 'quiet' ? theme.shadows.soft : null),
      }}
    >
      {icon}
    </Tappable>
  );
}
