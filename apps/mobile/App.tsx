import React, { useSyncExternalStore } from 'react';
import { AppState, View, ActivityIndicator } from 'react-native';
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
// Deep imports, not the package root: each root module requires *every* weight
// in its family, which put 13 MB of unused italics into the web export.
import { BodoniModa_600SemiBold } from '@expo-google-fonts/bodoni-moda/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { SourceCodePro_500Medium } from '@expo-google-fonts/source-code-pro/500Medium';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import {
  getThemePreference,
  loadThemePreference,
  subscribeThemePreference,
} from './src/theme/themePreference';
import { RootNavigator } from './src/navigation/RootNavigator';
import { linkingConfig } from './src/navigation/linking';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { completeOnboarding, resolveFirstRun } from './src/data/firstRun';
import type { FirstRunVerdict } from './src/domain/firstRun';
import { navigationRef } from './src/navigation/ref';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { recordOpen } from './src/data/appOpens';
import { todayISO } from './src/domain/occurrence';
import { initReminders } from './src/notifications/reminderService';
import { useNotificationTap } from './src/notifications/useNotificationTap';
import { useSystemBars, initialCanvas } from './src/platform/systemBars';
import { announceRoute, installWebChrome, setDocumentTitle } from './src/platform/webChrome';
import { routeLabel } from './src/navigation/routeTitles';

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
const linking = linkingConfig([Linking.createURL('/'), 'mtd://', 'https://mtd.name.ng']);

/** Maps our tokens onto React Navigation's theme so system UI matches the app. */
function ThemedApp() {
  const theme = useTheme();
  const [ready, setReady] = React.useState(false);
  /**
   * `unknown` until the flag has been read. Painting the app first and the
   * onboarding on top of it would flash the tab bar at every first launch.
   */
  const [firstRun, setFirstRun] = React.useState<FirstRunVerdict | 'unknown'>('unknown');

  React.useEffect(() => {
    void resolveFirstRun().then(setFirstRun);
  }, []);

  /**
   * What the flow hands over to. `dates` opens the add form, which is the one
   * thing a new person came to do; `home` is for anyone who skipped.
   */
  const [pendingIntent, setPendingIntent] = React.useState<'dates' | null>(null);

  const finishOnboarding = React.useCallback((intent: 'home' | 'dates') => {
    setFirstRun('app');
    void completeOnboarding();
    setPendingIntent(intent === 'dates' ? 'dates' : null);
  }, []);

  /**
   * The navigator does not exist while the onboarding is on screen, so the
   * hand-off waits for it to say it is ready rather than guessing with a timer.
   */
  React.useEffect(() => {
    if (!ready || pendingIntent !== 'dates') return;
    setPendingIntent(null);
    navigationRef.current?.navigate('Tabs', { screen: 'MyDates', params: { add: Date.now() } });
  }, [ready, pendingIntent]);

  useSystemBars({ dark: theme.dark, canvas: theme.colors.canvas });

  /**
   * The browser's chrome, once: a live region for route announcements. The tab
   * title and the announcement itself follow every navigation, below.
   */
  React.useEffect(() => {
    installWebChrome();
  }, []);

  const syncChrome = React.useCallback(() => {
    const label = routeLabel(navigationRef.getCurrentRoute()?.name);
    setDocumentTitle(label.title);
    announceRoute(label.description);
  }, []);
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
      onReady={() => {
        setReady(true);
        syncChrome();
      }}
      onStateChange={syncChrome}
    >
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {firstRun === 'unknown' ? (
        // One frame of paper, in the right canvas colour, while the flag is read.
        <View style={{ flex: 1, backgroundColor: theme.colors.canvas }} />
      ) : firstRun === 'onboarding' ? (
        <OnboardingScreen onFinish={finishOnboarding} />
      ) : (
        <RootNavigator />
      )}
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
