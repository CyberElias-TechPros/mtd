import React, { useSyncExternalStore } from 'react';
import { AppState, View, ActivityIndicator } from 'react-native';
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  type LinkingOptions,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { BodoniModa_600SemiBold } from '@expo-google-fonts/bodoni-moda';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SourceCodePro_500Medium } from '@expo-google-fonts/source-code-pro';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import {
  getThemePreference,
  loadThemePreference,
  subscribeThemePreference,
} from './src/theme/themePreference';
import { RootNavigator } from './src/navigation/RootNavigator';
import { navigationRef } from './src/navigation/ref';
import type { RootStackParamList } from './src/navigation/types';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { recordOpen } from './src/data/appOpens';
import { todayISO } from './src/domain/occurrence';
import { initReminders } from './src/notifications/reminderService';
import { useNotificationTap } from './src/notifications/useNotificationTap';
import { useSystemBars, initialCanvas } from './src/platform/systemBars';

/**
 * Hold the splash until the fonts and the appearance preference are known.
 * Otherwise the first frame paints in the fallback font, in the wrong theme.
 */
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * `mtd://` links, from a browser or from a notification.
 *
 * Declared in `app.json` as an Android intent filter, and here as the route
 * map. `dates` is the one that matters in practice: it is what a reminder tap
 * aims at.
 */
const linking: LinkingOptions<RootStackParamList> = {
  /**
   * `mtd://` on a phone; the deployment's own origin in a browser. Without the
   * web origin, the app renders at `/` but never updates the URL when you change
   * tab, and a link to `/calendar` opens Home — which is the difference between a
   * website and an app that happens to be on the web.
   */
  prefixes: [Linking.createURL('/'), 'mtd://', 'https://mtd.name.ng'],
  config: {
    screens: {
      Tabs: {
        screens: {
          Home: '',
          Calendar: 'calendar',
          Explore: 'explore',
          MyDates: 'dates',
          Ideas: 'ideas',
        },
      },
      Settings: 'settings',
      Privacy: 'privacy',
      ObservanceDetail: 'observance/:id',
    },
  },
};

/** Maps our tokens onto React Navigation's theme so system UI matches the app. */
function ThemedApp() {
  const theme = useTheme();
  const [ready, setReady] = React.useState(false);

  useSystemBars({ dark: theme.dark, canvas: theme.colors.canvas });
  useNotificationTap(ready);

  // Reminders reconcile once per session: read the setting, then make the OS
  // match the store. Doing this here rather than in a screen means a user who
  // never opens Settings still gets their reminders re-planned after an update.
  React.useEffect(() => {
    void initReminders();
  }, []);

  /**
   * The one metric needs one fact: was the app opened today? Recorded on launch
   * and on every return to the foreground, written as a date to the local store,
   * never sent anywhere (docs/01 §4).
   */
  React.useEffect(() => {
    const note = () => void recordOpen(todayISO()).catch(() => undefined);
    note();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') note();
    });
    return () => subscription.remove();
  }, []);

  const navTheme: NavTheme = {
    ...(theme.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.dark ? DarkTheme : DefaultTheme).colors,
      primary: theme.colors.brandStrong,
      background: theme.colors.canvas,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.borderSubtle,
      notification: theme.colors.danger,
    },
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      linking={linking}
      onReady={() => setReady(true)}
    >
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

/**
 * Resolves the stored appearance preference and hands it to the theme.
 *
 * Kept above the provider so the whole tree, including the navigation theme and
 * the status bar, follows a change the moment it is made in Settings.
 */
function AppearanceGate({ children }: { children: React.ReactNode }) {
  const preference = useSyncExternalStore(subscribeThemePreference, getThemePreference, getThemePreference);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    void loadThemePreference().finally(() => setLoaded(true));
  }, []);

  // The canvas is painted while the preference is read: one frame of the right
  // paper is better than one frame of the wrong theme or of nothing at all.
  if (!loaded) return <View style={{ flex: 1, backgroundColor: initialCanvas }} />;

  return <ThemeProvider override={preference === 'system' ? null : preference}>{children}</ThemeProvider>;
}

/** Font keys must match `fontFamily` in src/theme/tokens.ts. */
function FontGate({ children }: { children: React.ReactNode }) {
  const [loaded] = useFonts({
    'BodoniModa-SemiBold': BodoniModa_600SemiBold,
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'SourceCodePro-Medium': SourceCodePro_500Medium,
  });

  React.useEffect(() => {
    if (loaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded]);

  if (!loaded) {
    return (
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: initialCanvas }}
      >
        <ActivityIndicator color="#AF4326" />
      </View>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <FontGate>
          <AppearanceGate>
            <ThemedApp />
          </AppearanceGate>
        </FontGate>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
