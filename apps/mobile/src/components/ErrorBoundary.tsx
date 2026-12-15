import React from 'react';
import { ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Button } from './Button';
import { Text } from './Text';
import { colorSchemes, spacing, radius, type } from '../theme/tokens';

type Props = {
  children: React.ReactNode;
  /**
   * Changing this clears the error. Screens pass their focus state, so leaving a
   * crashed screen and coming back retries it instead of showing the same page
   * until the app is restarted.
   */
  resetKey?: unknown;
};
type State = { error: Error | null };

/**
 * Catches render errors so a thrown component cannot white-screen the app.
 *
 * Deliberately **not** theme-aware: if the crash happened inside the theme
 * provider, a boundary that also needs the provider would crash with it. It uses
 * the light tokens directly and stays readable in either scheme.
 *
 * The copy promises the one thing that is true — the dates are on disk — because
 * the fear at that moment is losing them.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidUpdate(prev: Props): void {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // No crash reporter yet (docs/06 §9). The console is the only channel, and
    // keeping it is what makes the failure diagnosable later.
    console.error('Unhandled render error', error, info.componentStack);
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  override render(): React.ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    const colors = colorSchemes.light;

    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }} accessibilityRole="alert">
        <ScrollView contentContainerStyle={{ padding: spacing.lg, rowGap: spacing.md }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.provisionalBg,
            }}
          >
            <MaterialIcons name="error-outline" size={26} color={colors.provisionalFg} />
          </View>

          <Text variant="h2" style={{ fontFamily: type.h2.fontFamily, color: colors.textPrimary }}>
            Something broke on this screen
          </Text>

          <Text variant="body" style={{ color: colors.textSecondary }}>
            Your dates are safe — they are stored on this device and nothing was deleted. The screen that
            failed is the problem, not your data.
          </Text>

          <View style={{ marginTop: spacing.xs }}>
            <Button label="Try again" onPress={this.reset} fullWidth />
          </View>

          {__DEV__ ? (
            <View style={{ marginTop: spacing.md, rowGap: spacing.xxs }}>
              <Text variant="overline" style={{ color: colors.textMuted }}>
                DEVELOPER DETAIL
              </Text>
              <Text variant="mono" style={{ color: colors.textMuted }}>
                {error.message}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }
}
