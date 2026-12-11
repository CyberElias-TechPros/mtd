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
import { AppTabBar } from './AppTabBar';
import type { RootStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // The dock floats over the page, so the scene itself keeps its own
        // background and the bar is drawn on top of it.
        sceneStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="MyDates" component={MyDatesScreen} options={{ title: 'Dates' }} />
      <Tab.Screen name="Ideas" component={IdeasScreen} />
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
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="SystemStates" component={SystemStatesScreen} />
      <Stack.Screen name="ObservanceDetail" component={ObservanceDetailScreen} />
    </Stack.Navigator>
  );
}
