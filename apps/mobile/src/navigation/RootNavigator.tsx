import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { MyDatesScreen } from '../screens/MyDatesScreen';
import { IdeasScreen } from '../screens/IdeasScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ObservanceDetailScreen } from '../screens/ObservanceDetailScreen';
import { SystemStatesScreen } from '../screens/SystemStatesScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { NotFoundScreen } from '../screens/NotFoundScreen';
import { AppTabBar } from './AppTabBar';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { withScreenBoundary } from './ScreenBoundary';
import type { RootStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Every screen is its own fault domain. A render error in one tab must not take
 * the tab bar with it, because the tab bar is the way out.
 */
const screens = {
  Home: withScreenBoundary(HomeScreen, 'Home'),
  Calendar: withScreenBoundary(CalendarScreen, 'Calendar'),
  Explore: withScreenBoundary(ExploreScreen, 'Explore'),
  MyDates: withScreenBoundary(MyDatesScreen, 'MyDates'),
  Ideas: withScreenBoundary(IdeasScreen, 'Ideas'),
  Settings: withScreenBoundary(SettingsScreen, 'Settings'),
  ObservanceDetail: withScreenBoundary(ObservanceDetailScreen, 'ObservanceDetail'),
  SystemStates: withScreenBoundary(SystemStatesScreen, 'SystemStates'),
  Privacy: withScreenBoundary(PrivacyScreen, 'Privacy'),
  NotFound: withScreenBoundary(NotFoundScreen, 'NotFound'),
};

function Tabs() {
  // The same navigator, two shapes: a dock along the bottom of a phone, a rail
  // down the left of a browser window. `tabBarPosition` is what makes the
  // navigator lay the scene out beside the bar instead of under it.
  const { wide } = useBreakpoint();

  return (
    <Tab.Navigator
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // A screen option in v7, not a navigator prop. Set here so every tab
        // agrees, and so the layout reserves the rail's width.
        tabBarPosition: wide ? 'left' : 'bottom',
        // The dock floats over the page, so the scene itself keeps its own
        // background and the bar is drawn on top of it.
        sceneStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Tab.Screen name="Home" component={screens.Home} />
      <Tab.Screen name="Calendar" component={screens.Calendar} />
      <Tab.Screen name="Explore" component={screens.Explore} />
      <Tab.Screen name="MyDates" component={screens.MyDates} options={{ title: 'Dates' }} />
      <Tab.Screen name="Ideas" component={screens.Ideas} />
    </Tab.Navigator>
  );
}

/**
 * Navigation.
 *
 * Headers are off everywhere: each screen draws its own, because the app's
 * header is a page running head (eyebrow, serif title, subtitle) and a platform
 * header cannot be. Stack pushes get the platform's slide, which is the one
 * transition users already understand.
 */
export function RootNavigator() {
  const theme = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Settings" component={screens.Settings} />
      <Stack.Screen name="SystemStates" component={screens.SystemStates} />
      <Stack.Screen name="Privacy" component={screens.Privacy} />
      <Stack.Screen name="ObservanceDetail" component={screens.ObservanceDetail} />
      <Stack.Screen name="NotFound" component={screens.NotFound} />
    </Stack.Navigator>
  );
}
