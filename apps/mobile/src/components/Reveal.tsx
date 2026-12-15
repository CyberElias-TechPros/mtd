import React from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { NATIVE_DRIVER } from '../utils/animation';

export type RevealProps = {
  children: React.ReactNode;
  /** Position in a list; the delay is `index * stagger`, capped. */
  index?: number;
  style?: StyleProp<ViewStyle>;
  /** Distance travelled on enter, in points. */
  distance?: number;
};

/**
 * Entrance animation for a screen's blocks.
 *
 * Deliberately tiny: a 14 pt rise and a fade, staggered by list position. This
 * is the difference between a screen that assembles itself and one that simply
 * exists — and it costs one `Animated.Value` per block, so lists of six or
 * seven are fine while a 200-row list is not. Long lists animate the container,
 * not each row.
 *
 * Reduced motion gets the same information with no movement: the block is
 * simply there.
 */
export function Reveal({ children, index = 0, style, distance = 14 }: RevealProps) {
  const theme = useTheme();
  const progress = React.useRef(new Animated.Value(theme.reduceMotion ? 1 : 0)).current;

  React.useEffect(() => {
    if (theme.reduceMotion) {
      progress.setValue(1);
      return;
    }
    const delay = Math.min(index, 8) * theme.motion.stagger;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: theme.motion.max,
      delay,
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [index, progress, theme.motion.max, theme.motion.stagger, theme.reduceMotion]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });

  return (
    <Animated.View style={[{ opacity: progress, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}
