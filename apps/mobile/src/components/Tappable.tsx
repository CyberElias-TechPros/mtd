import React from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type AccessibilityRole,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { NATIVE_DRIVER } from '../utils/animation';

export type TappableProps = {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** How far it dips on press. 0.97 for cards, 0.94 for small controls. iOS only. */
  scaleTo?: number;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { disabled?: boolean; selected?: boolean; checked?: boolean; busy?: boolean };
  hitSlop?: number;
  /** Android only: a circular ripple for small icon/label targets. */
  borderlessRipple?: boolean;
  /**
   * Web only: the style applied while the pointer is over the control. A mouse
   * has no press state to preview, so without this a rail of links and cards is
   * indistinguishable from a picture of one.
   */
  hoverStyle?: StyleProp<ViewStyle>;
};

/**
 * The press primitive every control shares.
 *
 * Two feedback languages, because Android and iOS disagree about what a tap
 * looks like:
 *
 *  - **iOS** dips and springs back (`scaleTo`), because a static card with a
 *    faint opacity change is what "unresponsive" feels like there.
 *  - **Android** gets a Material ripple (foreground, so it paints over the
 *    content) and a brief dim, because a ripple is the platform's own
 *    vocabulary and scaling a card on Android reads as a web app.
 *
 * The style lives on the pressable View on Android so the ripple is clipped to
 * the control's own outline and corners; on iOS it lives on the animated View so
 * the whole card scales. Reduced motion suppresses the spring but never the
 * ripple — a ripple is a state change, not an animation.
 */
export function Tappable({
  children,
  onPress,
  disabled = false,
  style,
  scaleTo = 0.97,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
  hitSlop,
  borderlessRipple = false,
  hoverStyle,
}: TappableProps) {
  const theme = useTheme();
  const scale = React.useRef(new Animated.Value(1)).current;
  const dim = React.useRef(new Animated.Value(1)).current;
  const isAndroid = Platform.OS === 'android';

  const animate = React.useCallback(
    (pressed: boolean) => {
      if (isAndroid) {
        // The ripple is a state change and always stays; the dim is an animation
        // and is suppressed when the OS asks for reduced motion. It used to run
        // regardless, which made Android the one platform that ignored the
        // setting on every single tap.
        if (theme.reduceMotion) return;
        Animated.timing(dim, {
          toValue: pressed ? 0.92 : 1,
          duration: theme.motion.micro,
          useNativeDriver: NATIVE_DRIVER,
        }).start();
        return;
      }
      if (theme.reduceMotion) return;
      Animated.spring(scale, {
        toValue: pressed ? scaleTo : 1,
        useNativeDriver: NATIVE_DRIVER,
        damping: theme.springs.press.damping,
        stiffness: theme.springs.press.stiffness,
        mass: theme.springs.press.mass,
      }).start();
    },
    [dim, isAndroid, scale, scaleTo, theme.motion.micro, theme.reduceMotion, theme.springs.press],
  );

  /**
   * react-native-web hands the style function `{ pressed, hovered, focused }`;
   * native never calls it. Typed loosely because the RN types do not know about
   * `hovered`, but the runtime does.
   *
   * The focus ring is not decoration. Without it a keyboard user cannot see where
   * they are: every control in this app is a `div` with `role="button"`, and a
   * `div` has no browser-drawn outline. It was the one thing the static site did
   * right and the app did not, on the surface where the app *is* the product.
   */
  const webStyle =
    Platform.OS === 'web'
      ? (state: { hovered?: boolean; focused?: boolean }) => [
          state.hovered ? hoverStyle : null,
          state.focused
            ? ({
                outlineStyle: 'solid',
                outlineWidth: 2,
                outlineColor: theme.colors.brandStrong,
                outlineOffset: 2,
              } as unknown as ViewStyle)
            : null,
        ]
      : undefined;

  const pointer = Platform.OS === 'web' ? ({ cursor: 'pointer' } as ViewStyle) : undefined;

  const accessibility = {
    accessibilityRole,
    accessibilityLabel,
    accessibilityHint,
    accessibilityState: { disabled: disabled || undefined, ...accessibilityState },
  };

  if (isAndroid) {
    // A borderless ripple draws outside the view; clipping it would cut the circle.
    const clip = borderlessRipple ? null : { overflow: 'hidden' as const };
    return (
      <Pressable
        onPress={disabled ? undefined : onPress}
        onPressIn={() => animate(true)}
        onPressOut={() => animate(false)}
        disabled={disabled}
        hitSlop={hitSlop}
        android_ripple={{
          color: theme.dark ? 'rgba(244,235,229,0.14)' : 'rgba(26,17,13,0.10)',
          borderless: borderlessRipple,
          foreground: true,
        }}
        style={[style, clip, pointer, disabled ? { opacity: 0.5 } : null]}
        {...accessibility}
      >
        <Animated.View style={{ opacity: dim }}>{children}</Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onPressIn={() => animate(true)}
      onPressOut={() => animate(false)}
      disabled={disabled}
      hitSlop={hitSlop}
      style={webStyle as never}
      {...accessibility}
    >
      <Animated.View style={[style, pointer, { transform: [{ scale }] }, disabled ? { opacity: 0.5 } : null]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
