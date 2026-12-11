import React from 'react';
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
import { BodoniModa_600SemiBold } from '@expo-google-fonts/bodoni-moda';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SourceCodePro_500Medium } from '@expo-google-fonts/source-code-pro';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { recordOpen } from './src/data/appOpens';
import { todayISO } from './src/domain/occurrence';
import { initReminders } from './src/notifications/reminderService';

/** Maps our tokens onto React Navigation's theme so system UI matches the app. */
function ThemedApp() {
  const theme = useTheme();

  // Reminders reconcile once per session: read the setting, then make the OS
  // match the store. Doing this here rather than in a screen means a user who
  // never opens Settings still gets their reminders re-planned after an update.
  React.useEffect(() => {
    void initReminders();
  }, []);

  /**
   * The one metric needs one fact: was the app opened today? Recorded on launch
   * and on every return to the foreground, written as a date to the local store,
   * never sent anywhere (docs/01 §4). Failure is ignored on purpose — a metric is
   * not worth a crash on launch.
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
    <NavigationContainer theme={navTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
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

  if (!loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF8F6' }}>
        <ActivityIndicator color="#43241A" />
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
          <ThemeProvider>
            <ThemedApp />
          </ThemeProvider>
        </FontGate>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
