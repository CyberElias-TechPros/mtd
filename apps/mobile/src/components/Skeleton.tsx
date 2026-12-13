import React from 'react';
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { NATIVE_DRIVER } from '../utils/animation';

export type SkeletonProps = {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A loading placeholder that breathes instead of shimmering.
 *
 * A moving gradient sweep needs a masked layer and a driver the native bridge
 * cannot always take; an opacity pulse needs neither, reads as "content is
 * coming" just as clearly, and cannot cause a repaint storm. Reduced motion
 * holds it at a steady tint.
 */
export function Skeleton({ width = '100%', height = 16, radius, style }: SkeletonProps) {
  const theme = useTheme();
  const pulse = React.useRef(new Animated.Value(0.55)).current;

  React.useEffect(() => {
    if (theme.reduceMotion) {
      pulse.setValue(0.7);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 780, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: 0.55, duration: 780, useNativeDriver: NATIVE_DRIVER }),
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
          borderRadius: radius ?? theme.radius.sm,
          backgroundColor: theme.colors.surfaceSunken,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

/** A card-shaped placeholder, so a loading list has the rhythm of the real one. */
export function SkeletonCard({ rows = 2 }: { rows?: number }) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        padding: theme.spacing.md,
        rowGap: theme.spacing.sm,
        borderWidth: 1,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      <Skeleton width="55%" height={18} />
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} width={index === rows - 1 ? '70%' : '90%'} height={12} />
      ))}
    </View>
  );
}

/** Back-compat alias for the specimen screen: a placeholder the shape of a date card. */
export const PersonalDateCardSkeleton = SkeletonCard;
