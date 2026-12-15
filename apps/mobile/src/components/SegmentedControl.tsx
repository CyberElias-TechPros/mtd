import React from 'react';
import { Animated, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { tick } from '../utils/haptics';
import { NATIVE_DRIVER } from '../utils/animation';

export type Segment<T extends string> = {
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
};

export type SegmentedControlProps<T extends string> = {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `paper` sits on the canvas; `glass` sits on the dark cover. */
  tone?: 'paper' | 'glass';
  style?: StyleProp<ViewStyle>;
  /** Accessible name for the group. */
  label: string;
};

const INSET = 4;

/**
 * A segmented control with a spring-driven indicator.
 *
 * The filters on Home and Explore used to be a row of chips with no state at
 * all — they looked tappable and did nothing. This is the control that replaces
 * them: it holds one selection, moves its indicator, and announces itself as a
 * radio group so a screen reader can actually operate it.
 *
 * The indicator is positioned from a measured container width, so it survives
 * localisation and the 2x text-scale cap without a hard-coded pixel per label.
 */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  tone = 'paper',
  style,
  label,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const index = Math.max(
    0,
    segments.findIndex((segment) => segment.value === value),
  );
  const position = React.useRef(new Animated.Value(index)).current;

  React.useEffect(() => {
    if (theme.reduceMotion) {
      position.setValue(index);
      return;
    }
    Animated.spring(position, {
      toValue: index,
      useNativeDriver: NATIVE_DRIVER,
      damping: theme.springs.enter.damping,
      stiffness: 170,
      mass: 0.8,
    }).start();
  }, [index, position, theme.reduceMotion, theme.springs.enter.damping]);

  const segmentWidth = width > 0 ? (width - INSET * 2) / segments.length : 0;
  const translateX = position.interpolate({
    inputRange: [0, Math.max(1, segments.length - 1)],
    outputRange: [0, Math.max(0, segmentWidth * (segments.length - 1))],
  });

  const track = tone === 'glass' ? 'rgba(255,255,255,0.10)' : theme.colors.surfaceSunken;
  const activeBg = tone === 'glass' ? 'rgba(255,255,255,0.20)' : theme.colors.surfaceRaised;
  const activeFg = tone === 'glass' ? theme.colors.heroInk : theme.colors.textPrimary;
  const idleFg = tone === 'glass' ? theme.colors.heroMuted : theme.colors.textMuted;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          backgroundColor: track,
          borderRadius: theme.radius.pill,
          padding: INSET,
          overflow: 'hidden',
          borderWidth: tone === 'glass' ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.16)',
        },
        style,
      ]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: INSET,
            left: INSET,
            width: segmentWidth,
            bottom: INSET,
            borderRadius: theme.radius.pill,
            backgroundColor: activeBg,
            transform: [{ translateX }],
            ...(tone === 'glass' ? null : theme.shadows.soft),
          }}
        />
      ) : null}

      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            onPress={() => {
              tick();
              onChange(segment.value);
            }}
            style={{
              flex: 1,
              minHeight: 40,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              columnGap: 5,
              paddingHorizontal: 6,
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={segment.label}
            hitSlop={4}
          >
            {segment.icon ? (
              <MaterialIcons name={segment.icon} size={15} color={selected ? activeFg : idleFg} />
            ) : null}
            <Text
              variant="label"
              numberOfLines={1}
              style={{ color: selected ? activeFg : idleFg, fontSize: 12.5 }}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
