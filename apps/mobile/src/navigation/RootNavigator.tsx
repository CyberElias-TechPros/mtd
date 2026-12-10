import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { MyDatesScreen } from '../screens/MyDatesScreen';
import { IdeasScreen } from '../screens/IdeasScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ObservanceDetailScreen } from '../screens/ObservanceDetailScreen';
import type { RootStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<keyof RootTabParamList, { active: IconName; idle: IconName }> = {
  Home: { active: 'today', idle: 'today-outline' },
  Explore: { active: 'compass', idle: 'compass-outline' },
  Calendar: { active: 'calendar', idle: 'calendar-outline' },
  MyDates: { active: 'people', idle: 'people-outline' },
  Ideas: { active: 'sparkles', idle: 'sparkles-outline' },
};

function Tabs() {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.brandStrong,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.borderSubtle,
        },
        // Labels are always visible: no icon-only states (docs/08 §7).
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons
            name={focused ? ICONS[route.name].active : ICONS[route.name].idle}
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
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
        headerTitleStyle: { color: theme.colors.textPrimary },
        headerTintColor: theme.colors.brandStrong,
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen
        name="ObservanceDetail"
        component={ObservanceDetailScreen}
        options={{ title: 'Observance' }}
      />
    </Stack.Navigator>
  );
}
