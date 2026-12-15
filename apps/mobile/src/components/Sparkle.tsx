import React from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { NATIVE_DRIVER } from '../utils/animation';

export type SparkleProps = {
  /** Increment to fire a burst. 0 (the initial value) never fires. */
  burst: number;
  /** Diameter of the burst area. */
  size?: number;
};

const COUNT = 14;

/**
 * A small ceremonial burst when a date is saved.
 *
 * The product's whole premise is that remembering matters, and confirming a
 * save with the same grey toast people dismiss with "export" undermines it. So:
 * fourteen paper flecks in the palette, 700 ms, gone.
 *
 * It is decoration, so it is hidden from assistive technology and it does not
 * run at all under reduced motion — the save still completes, silently, which
 * is what a reduced-motion user asked for.
 */
export function Sparkle({ burst, size = 220 }: SparkleProps) {
  const theme = useTheme();
  const progress = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (burst === 0 || theme.reduceMotion) return;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [burst, progress, theme.reduceMotion]);

  const colors = [
    theme.colors.ember,
    theme.colors.gold,
    theme.colors.personalLabel,
    theme.colors.teal,
    theme.colors.brandStrong,
  ];

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.layer, { width: size, height: size, marginStart: -size / 2, marginTop: -size / 2 }]}
    >
      {Array.from({ length: COUNT }).map((_, index) => {
        const angle = (index / COUNT) * Math.PI * 2 + index * 0.31;
        const distance = 52 + ((index * 41) % 64);
        const dx = Math.cos(angle) * distance;
        const dy = Math.sin(angle) * distance - 10;

        const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, dx] });
        const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, dy] });
        const opacity = progress.interpolate({ inputRange: [0, 0.12, 0.72, 1], outputRange: [0, 1, 0.9, 0] });
        const scale = progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.2, 1, 0.5] });
        const rotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${180 + index * 24}deg`],
        });

        const fleck = index % 3 === 0;

        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              left: size / 2,
              top: size / 2,
              width: fleck ? 5 : 7,
              height: fleck ? 9 : 7,
              borderRadius: fleck ? 1.5 : 4,
              backgroundColor: colors[index % colors.length],
              opacity,
              transform: [{ translateX }, { translateY }, { scale }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: '50%', top: '50%', alignItems: 'center', justifyContent: 'center' },
});
