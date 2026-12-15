import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  /** `sm` for inline actions in a header row, `md` for the main act on a screen. */
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/**
 * Buttons.
 *
 * Primary is an ember gradient with a warm shadow underneath — on a paper page
 * it reads as something raised and pressable, not a coloured rectangle. All
 * variants keep a 48 pt target, spring on press, and state their busy/disabled
 * status to assistive technology.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  fullWidth = false,
  size = 'md',
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const { colors } = theme;
  const isDisabled = disabled || loading;
  const height = size === 'sm' ? 40 : 52;

  const fg =
    variant === 'primary'
      ? colors.onBrand
      : variant === 'destructive'
        ? theme.dark
          ? '#2A0B07'
          : '#FFFFFF'
        : colors.brandStrong;

  const content = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <View style={styles.content}>
      {icon ? (
        <MaterialIcons name={icon} size={size === 'sm' ? 16 : 18} color={fg} style={styles.icon} />
      ) : null}
      <Text variant="label" style={{ color: fg, fontSize: size === 'sm' ? 13 : 14.5 }}>
        {label}
      </Text>
    </View>
  );

  const shell: ViewStyle = {
    minHeight: height,
    height,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: size === 'sm' ? theme.spacing.md : theme.spacing.lg,
    borderRadius: theme.radius.pill,
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
    overflow: 'hidden',
  };

  return (
    <Tappable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      scaleTo={0.96}
      style={[
        shell,
        variant === 'secondary'
          ? { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong }
          : null,
        variant === 'ghost' ? { backgroundColor: 'transparent' } : null,
        variant === 'destructive' ? { backgroundColor: colors.danger } : null,
        variant === 'primary' ? theme.shadows.soft : null,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={[theme.dark ? '#D9764F' : '#C25532', theme.dark ? '#B4502F' : '#8F3418']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.pill }]}
        />
      ) : null}
      {content}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { marginEnd: 8 },
});
