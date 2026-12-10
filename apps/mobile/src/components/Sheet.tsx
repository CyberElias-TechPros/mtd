import React from 'react';
import { Animated, Modal, Pressable, ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
};

/**
 * Bottom sheet. Honours reduced motion: a slide becomes a cross-fade, which is
 * the same information without vestibular cost (docs/08 §5).
 */
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (!visible) {
      progress.setValue(0);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: theme.reduceMotion ? theme.motion.micro : theme.motion.sheet,
      useNativeDriver: true,
    }).start();
  }, [visible, progress, theme.motion.micro, theme.motion.sheet, theme.reduceMotion]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: theme.reduceMotion ? [0, 0] : [24, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{
            position: 'absolute',
            top: 0,
            start: 0,
            end: 0,
            bottom: 0,
            backgroundColor: theme.colors.overlay,
          }}
        />
        <Animated.View
          accessibilityViewIsModal
          style={{
            backgroundColor: theme.colors.surface,
            borderTopStartRadius: theme.radius.md,
            borderTopEndRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            paddingTop: theme.spacing.sm,
            paddingBottom: Math.max(insets.bottom, theme.spacing.md),
            maxHeight: '85%',
            opacity: progress,
            transform: [{ translateY }],
            rowGap: theme.spacing.md,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 36,
              height: 4,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.borderDefault,
              marginBottom: theme.spacing.xs,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              columnGap: theme.spacing.sm,
            }}
          >
            <Text variant="h3" style={{ flexShrink: 1 }}>
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={12}
            >
              <MaterialIcons name="close" size={22} color={theme.colors.textMuted} />
            </Pressable>
          </View>
          {/* The body scrolls: an editor can be longer than 85% of a phone screen,
              and a sheet that clips its own save button is not a sheet. */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ rowGap: theme.spacing.md, paddingBottom: theme.spacing.xs }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
