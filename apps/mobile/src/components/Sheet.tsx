import React from 'react';
import {
  AccessibilityInfo,
  Animated,
  findNodeHandle,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { stops } from '../utils/gradient';
import { NATIVE_DRIVER } from '../utils/animation';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** A one-line subtitle under the title, e.g. what saving will do. */
  subtitle?: string;
  children: React.ReactNode;
  /** Pinned below the scroll area, above the safe area. Save/Delete live here. */
  footer?: React.ReactNode;
};

/**
 * Bottom sheet, rebuilt.
 *
 * Three things were wrong with the previous one and all three were invisible
 * until you used it: there was no exit animation (it vanished), the keyboard
 * covered the save button on iOS (no KeyboardAvoidingView), and the only way
 * out was a backdrop whose accessible label duplicated the close button, so a
 * screen reader announced "Close, Close".
 *
 * Now: a blurred backdrop, a spring entry and a timed exit, the panel itself
 * pushes up for the keyboard, and the footer's actions are pinned so they can
 * never be scrolled away. Dismissal is a labelled backdrop that is skipped by
 * assistive technology, because the X and the Cancel in the footer are the
 * real controls.
 */
export function Sheet({ visible, onClose, title, subtitle, children, footer }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = React.useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = React.useState(visible);
  const titleRef = React.useRef<React.ComponentRef<typeof View> | null>(null);
  const panelRef = React.useRef<React.ComponentRef<typeof View> | null>(null);

  /**
   * Move the screen reader into the sheet when it appears.
   *
   * Without this, focus stays on the row that opened the sheet — behind the
   * modal — so a VoiceOver or TalkBack user hears nothing, swipes through the
   * page underneath, and has no way to know a dialog opened. The heading is the
   * right landing place: it says what the sheet is for before its controls.
   */
  const focusTitle = React.useCallback(() => {
    // A frame after `onShow`, because the modal is still laying out.
    setTimeout(() => {
      const node = titleRef.current;
      if (!node) return;

      if (Platform.OS === 'web') {
        // react-native-web's `findNodeHandle` is a function whose entire body is
        // `throw new Error('findNodeHandle is not supported on web')`, and
        // `onShow` is no place to throw from: the error escapes as an unhandled
        // render error and unmounts the whole tree, so every screen with a sheet
        // went blank in the browser. On the web the ref already *is* the element,
        // so it is focused directly — same intent, one less abstraction.
        (node as unknown as { focus?: () => void }).focus?.();
        return;
      }

      const handle = findNodeHandle(node);
      if (handle != null) AccessibilityInfo.setAccessibilityFocus(handle);
    }, 120);
  }, []);

  /**
   * The keyboard half of a modal, on the web.
   *
   * Escape closes — the gesture every dialog has had for thirty years — and Tab
   * stays inside the panel instead of walking into the screen behind it, which on
   * a sheet holding "Delete every personal date" means a keyboard user could tab
   * from the confirmation straight into the page underneath it and lose the
   * dialog without noticing.
   *
   * Guarded on `document` so the native bundles compile this file without a DOM.
   */
  React.useEffect(() => {
    if (Platform.OS !== 'web' || !visible || typeof document === 'undefined') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const panel = panelRef.current as unknown as HTMLElement | null;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button, a[href], input, textarea, select, [role="button"], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute('disabled') && element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const active = document.activeElement as HTMLElement | null;
      const inside = active ? panel.contains(active) : false;
      if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  React.useEffect(() => {
    if (visible) {
      setMounted(true);
      const animation = Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: NATIVE_DRIVER,
        damping: theme.springs.enter.damping,
        stiffness: theme.springs.enter.stiffness,
        mass: theme.springs.enter.mass,
      });
      animation.start();
      return () => animation.stop();
    }

    const animation = Animated.timing(progress, {
      toValue: 0,
      duration: theme.reduceMotion ? theme.motion.micro : theme.motion.exit,
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start(({ finished }) => {
      if (finished) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, progress, theme.motion.exit, theme.motion.micro, theme.reduceMotion, theme.springs.enter]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.reduceMotion ? 0 : 420, 0],
  });
  const backdrop = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
      hardwareAccelerated
      onShow={focusTitle}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={{ ...StyleSheetAbsoluteFill, opacity: backdrop }}>
          <BlurView
            intensity={theme.dark ? 26 : 18}
            tint={theme.dark ? 'dark' : 'light'}
            style={StyleSheetAbsoluteFill}
          />
          <Pressable
            onPress={onClose}
            accessible={false}
            importantForAccessibility="no"
            accessibilityElementsHidden
            style={[
              StyleSheetAbsoluteFill,
              { backgroundColor: theme.dark ? 'rgba(0,0,0,0.45)' : 'rgba(26,17,13,0.28)' },
            ]}
          />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          <Animated.View
            ref={panelRef}
            accessibilityViewIsModal
            style={{
              backgroundColor: theme.colors.surfaceRaised,
              borderTopStartRadius: theme.radius.xxl,
              borderTopEndRadius: theme.radius.xxl,
              paddingTop: theme.spacing.xs,
              maxHeight: '90%',
              opacity: progress,
              transform: [{ translateY }],
              ...theme.shadows.hero,
            }}
          >
            <LinearGradient
              colors={stops(theme.gradients.goldRule)}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ height: 1, position: 'absolute', top: 0, left: 24, right: 24, opacity: 0.8 }}
            />

            <View style={{ alignItems: 'center', paddingTop: theme.spacing.xs }}>
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.borderDefault,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                columnGap: theme.spacing.sm,
                paddingHorizontal: theme.spacing.lg,
                paddingTop: theme.spacing.md,
                paddingBottom: theme.spacing.sm,
              }}
            >
              <View style={{ flex: 1, rowGap: 2 }}>
                <View
                  ref={titleRef}
                  accessible
                  accessibilityRole="header"
                  // Only on the web, and only so `focus()` above has something to
                  // land on: a div is not focusable unless it is told it can be.
                  {...(Platform.OS === 'web' ? ({ tabIndex: -1 } as Record<string, unknown>) : {})}
                >
                  <Text variant="h2">{title}</Text>
                </View>
                {subtitle ? (
                  <Text variant="caption" color="textMuted">
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: theme.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.surfaceSunken,
                }}
              >
                <MaterialIcons name="close" size={18} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                rowGap: theme.spacing.lg,
                paddingHorizontal: theme.spacing.lg,
                paddingTop: theme.spacing.xs,
                paddingBottom: theme.spacing.lg,
              }}
            >
              {children}
            </ScrollView>

            {footer ? (
              <View
                style={{
                  paddingHorizontal: theme.spacing.lg,
                  paddingTop: theme.spacing.sm,
                  paddingBottom: Math.max(insets.bottom, theme.spacing.md),
                  borderTopWidth: 1,
                  borderTopColor: theme.colors.borderSubtle,
                  backgroundColor: theme.colors.surfaceRaised,
                  rowGap: theme.spacing.xs,
                }}
              >
                {footer}
              </View>
            ) : (
              <View style={{ height: Math.max(insets.bottom, theme.spacing.md) }} />
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const StyleSheetAbsoluteFill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
