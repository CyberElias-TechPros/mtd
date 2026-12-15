import React from 'react';
import { Animated, View } from 'react-native';
import { BlurView } from 'expo-blur';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { layout } from '../theme/tokens';
import { Text } from '../components/Text';
import { Tappable } from '../components/Tappable';
import { BrandMark } from '../components/BrandMark';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useToday } from '../hooks/useToday';
import { formatMediumDate } from '../utils/dates';
import { useAppNavigation, type RootTabParamList } from './types';
import { tick } from '../utils/haptics';
import { NATIVE_DRIVER } from '../utils/animation';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/** Outlined when idle, filled when focused — the difference is the affordance. */
const ICONS: Record<keyof RootTabParamList, { active: IconName; idle: IconName; label: string }> = {
  Home: { active: 'home', idle: 'home', label: 'Home' },
  Calendar: { active: 'calendar-month', idle: 'calendar-month', label: 'Calendar' },
  Explore: { active: 'travel-explore', idle: 'explore', label: 'Explore' },
  MyDates: { active: 'favorite', idle: 'favorite-border', label: 'Dates' },
  Ideas: { active: 'lightbulb', idle: 'lightbulb-outline', label: 'Ideas' },
};

/**
 * A floating, frosted dock instead of a full-width strip with a 1 pt rule.
 *
 * Why it matters: the system tab bar is the one piece of chrome on every
 * screen, and the stock one looked like an OS default. Floating it above the
 * page — blurred, rounded, shadowed, with the active tab sitting on a tinted
 * pill — is the single change that makes the app look designed rather than
 * assembled.
 *
 * Layout is computed from the safe-area inset, so the labels sit above the home
 * indicator on every device rather than under it, and the bar scales with text
 * instead of clipping at 200%.
 */
export function AppTabBar(props: BottomTabBarProps) {
  const { wide } = useBreakpoint();
  // Two chromes, one app. A phone gets the dock it was designed around; a
  // browser window gets a rail, because five icons floating in the middle of a
  // 1,400-point window is a phone screenshot, not an application.
  return wide ? <Rail {...props} /> : <Dock {...props} />;
}

/**
 * The wide chrome: a rail down the left edge.
 *
 * It carries what the dock cannot — the wordmark, today's date, Settings, and
 * room for real labels — and it costs the page nothing, because the navigator
 * lays the scene out beside it rather than under it.
 */
function Rail({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const appNavigation = useAppNavigation();
  const today = useToday();

  return (
    <View
      style={{
        width: layout.sidebarWidth,
        paddingTop: insets.top + theme.spacing.lg,
        paddingBottom: insets.bottom + theme.spacing.lg,
        paddingHorizontal: theme.spacing.sm,
        borderRightWidth: 1,
        borderRightColor: theme.colors.borderSubtle,
        backgroundColor: theme.dark ? 'rgba(27,23,22,0.5)' : 'rgba(255,255,255,0.4)',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ rowGap: theme.spacing.xl }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: theme.spacing.xs,
            paddingHorizontal: theme.spacing.xs,
          }}
        >
          <BrandMark size={32} accessibilityLabel="Mark The Date" />
          <View style={{ flex: 1, rowGap: 1 }}>
            <Text variant="label">Mark The Date</Text>
            <Text variant="eyebrow" color="textMuted">
              {formatMediumDate(today).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={{ rowGap: 2 }} accessibilityRole="tablist">
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key] ?? {};
            const focused = state.index === index;
            const icon = ICONS[route.name as keyof RootTabParamList];

            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                tick();
                navigation.navigate(route.name);
              }
            };

            return (
              <RailItem
                key={route.key}
                focused={focused}
                label={options?.title ?? icon?.label ?? route.name}
                icon={focused ? (icon?.active ?? 'circle') : (icon?.idle ?? 'circle')}
                onPress={onPress}
              />
            );
          })}
        </View>
      </View>

      <View style={{ rowGap: theme.spacing.xs }}>
        <View style={{ height: 1, backgroundColor: theme.colors.borderSubtle }} />
        <RailItem
          focused={false}
          label="Settings"
          icon="tune"
          onPress={() => appNavigation.navigate('Settings')}
        />
        <Text variant="eyebrow" color="textDisabled" align="center" style={{ marginTop: theme.spacing.xxs }}>
          NO ACCOUNT · NO SYNC
        </Text>
      </View>
    </View>
  );
}

function RailItem({
  focused,
  label,
  icon,
  onPress,
}: {
  focused: boolean;
  label: string;
  icon: IconName;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      scaleTo={0.98}
      hoverStyle={{ backgroundColor: theme.colors.surfaceRaised }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: theme.spacing.sm,
        paddingVertical: 10,
        paddingHorizontal: theme.spacing.sm,
        borderRadius: theme.radius.md,
        backgroundColor: focused ? theme.colors.brandTint : 'transparent',
      }}
    >
      <MaterialIcons
        name={icon}
        size={19}
        color={focused ? theme.colors.brandStrong : theme.colors.textMuted}
      />
      <Text
        variant="label"
        numberOfLines={1}
        style={{ color: focused ? theme.colors.brandStrong : theme.colors.textSecondary }}
      >
        {label}
      </Text>
    </Tappable>
  );
}

function Dock({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const appNavigation = useAppNavigation();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        paddingHorizontal: theme.spacing.md,
        paddingBottom: Math.max(insets.bottom, theme.spacing.sm),
      }}
    >
      <View
        style={{
          // Same measure as the page above it. On a phone this is the screen
          // width; in a browser it stops the dock from becoming a strip of five
          // icons stretched across 1,400 points, which is the single clearest
          // tell that a phone app was only pointed at the web.
          width: '100%',
          maxWidth: layout.appMaxWidth,
          borderRadius: theme.radius.xxl,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: theme.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.7)',
          ...theme.shadows.dock,
        }}
      >
        <BlurView
          intensity={theme.dark ? 42 : 58}
          tint={theme.dark ? 'dark' : 'light'}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: theme.dark ? 'rgba(20,18,17,0.62)' : 'rgba(255,252,249,0.66)',
          }}
        />

        <View style={{ flexDirection: 'row', paddingHorizontal: 6, paddingVertical: 8 }}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key] ?? {};
            const focused = state.index === index;
            const icon = ICONS[route.name as keyof RootTabParamList];

            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                tick();
                navigation.navigate(route.name);
              }
            };

            return (
              <TabButton
                key={route.key}
                focused={focused}
                label={options?.title ?? icon?.label ?? route.name}
                icon={focused ? (icon?.active ?? 'circle') : (icon?.idle ?? 'circle')}
                onPress={onPress}
                accessibilityLabel={icon?.label ?? route.name}
              />
            );
          })}

          {/*
            Settings lives here on a phone for one reason: it used to live only
            on Home's masthead and on the wide-screen rail, so from Calendar,
            Explore, Dates or Ideas there was no way to reach it at all. Five
            tabs and a door, not five tabs and a guess.
          */}
          <TabButton
            focused={false}
            label="Settings"
            icon="tune"
            onPress={() => appNavigation.navigate('Settings')}
            accessibilityLabel="Settings"
          />
        </View>
      </View>
    </View>
  );
}

function TabButton({
  focused,
  label,
  icon,
  onPress,
  accessibilityLabel,
}: {
  focused: boolean;
  label: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  const scale = React.useRef(new Animated.Value(focused ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1 : 0,
      useNativeDriver: NATIVE_DRIVER,
      damping: theme.springs.press.damping,
      stiffness: theme.springs.press.stiffness,
      mass: theme.springs.press.mass,
    }).start();
  }, [focused, scale, theme.springs.press]);

  const pillScale = scale.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const color = focused ? theme.colors.brandStrong : theme.colors.textMuted;

  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: focused }}
      scaleTo={0.92}
      borderlessRipple
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2, rowGap: 3 }}
    >
      <View style={{ width: 44, height: 26, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            position: 'absolute',
            width: 44,
            height: 26,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.dark ? 'rgba(242,168,139,0.16)' : 'rgba(175,67,38,0.12)',
            opacity: scale,
            transform: [{ scale: pillScale }],
          }}
        />
        <MaterialIcons name={icon} size={21} color={color} />
      </View>
      <Text variant="labelSm" numberOfLines={1} style={{ color, fontSize: 10.5 }}>
        {label}
      </Text>
    </Tappable>
  );
}
