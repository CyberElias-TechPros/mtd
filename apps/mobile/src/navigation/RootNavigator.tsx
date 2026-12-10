import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { MyDatesScreen } from '../screens/MyDatesScreen';
import { IdeasScreen } from '../screens/IdeasScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ObservanceDetailScreen } from '../screens/ObservanceDetailScreen';
import { SystemStatesScreen } from '../screens/SystemStatesScreen';
import type { RootStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/** Filled when active, outlined when not — the export's Material 3 nav pattern. */
const ICONS: Record<keyof RootTabParamList, { active: IconName; idle: IconName }> = {
  Home: { active: 'home', idle: 'home' },
  Calendar: { active: 'calendar-today', idle: 'calendar-today' },
  Explore: { active: 'explore', idle: 'explore' },
  MyDates: { active: 'favorite', idle: 'favorite' },
  Ideas: { active: 'lightbulb', idle: 'lightbulb' },
};

function Tabs() {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.brand,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.borderDefault,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        // Labels stay visible: no icon-only states.
        tabBarLabelStyle: {
          fontFamily: theme.type.labelSm.fontFamily,
          fontSize: theme.type.labelSm.fontSize,
          letterSpacing: theme.type.labelSm.letterSpacing,
        },
        tabBarIcon: ({ focused, color }) => (
          <MaterialIcons
            name={focused ? ICONS[route.name].active : ICONS[route.name].idle}
            size={22}
            color={color}
            style={{ opacity: focused ? 1 : 0.9 }}
          />
        ),
      })}
    >
      {/* Tab order matches the Stitch shell: Home, Calendar, Explore, My Dates, Ideas. */}
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="MyDates" component={MyDatesScreen} options={{ title: 'My Dates' }} />
      <Tab.Screen name="Ideas" component={IdeasScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const theme = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.canvas },
        headerTitleStyle: { fontFamily: theme.type.h3.fontFamily, color: theme.colors.textPrimary },
        headerTintColor: theme.colors.brand,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen
        name="SystemStates"
        component={SystemStatesScreen}
        options={{ title: 'System states' }}
      />
      <Stack.Screen
        name="ObservanceDetail"
        component={ObservanceDetailScreen}
        options={{ title: 'Observance' }}
      />
    </Stack.Navigator>
  );
}
