import React from 'react';
import { Animated, Easing, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export type SkeletonProps = {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A loading placeholder that looks like the content it is standing in for.
 *
 * Two rules:
 *  1. **Shape first.** The skeleton mirrors the real card geometry, so nothing
 *     jumps when data arrives. A spinner in the middle of the screen would.
 *  2. **Motion is optional.** The pulse stops entirely under reduced motion —
 *     it is decoration, and a looping opacity change is exactly the animation
 *     that setting exists to stop.
 *
 * The screen reader hears the container's own label ("Loading your dates"),
 * never the placeholders, which are hidden from accessibility.
 */
export function Skeleton({ width = '100%', height = 16, radius = 8, style }: SkeletonProps) {
  const theme = useTheme();
  const pulse = React.useRef(new Animated.Value(0.45)).current;

  React.useEffect(() => {
    if (theme.reduceMotion) {
      pulse.setValue(0.6);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, theme.reduceMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: theme.colors.surfaceSunken,
          borderWidth: 1,
          borderColor: theme.colors.borderSubtle,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

/** The shape of a personal-date card, used while the store opens. */
export function PersonalDateCardSkeleton() {
  const theme = useTheme();

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: theme.colors.borderDefault,
        padding: theme.spacing.md,
        rowGap: theme.spacing.xs,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton width="55%" height={18} />
        <Skeleton width={64} height={26} radius={theme.radius.pill} />
      </View>
      <Skeleton width="35%" height={14} />
      <Skeleton width="70%" height={12} />
    </View>
  );
}
