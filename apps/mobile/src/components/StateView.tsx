import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export type StateViewProps = {
  icon: IconName;
  title: string;
  body: string;
  /** The primary way out of the state. Omit for states with no recovery. */
  actionLabel?: string;
  onAction?: () => void;
  /** A quieter alternative, e.g. "Keep browsing". */
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Offline and error states use the warning colour; empty states stay neutral. */
  tone?: 'neutral' | 'offline' | 'error';
  /** Optional one-line technical detail (an error code), kept out of the headline. */
  detail?: string;
};

/**
 * Empty, offline, and error states — the shape the export drew but the app did
 * not yet have (docs/09, batch 2: `code-15`, `code-28`).
 *
 * Rules carried over from the export:
 *  1. Every state says what happened, then what the user can do. No dead ends.
 *  2. The action is a real button, not a link buried in the body copy.
 *  3. Errors are announced (`accessibilityRole="alert"`) and never colour-only:
 *     the icon and the wording carry the meaning too.
 *  4. Nothing here is a full-screen illustration. At 360 px a large empty
 *     graphic pushes the one useful sentence below the fold.
 */
export function StateView({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  tone = 'neutral',
  detail,
}: StateViewProps) {
  const theme = useTheme();
  const accent =
    tone === 'error'
      ? theme.colors.danger
      : tone === 'offline'
        ? theme.colors.warning
        : theme.colors.textMuted;

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={{
        alignItems: 'center',
        paddingVertical: theme.spacing.xl,
        paddingHorizontal: theme.spacing.md,
        rowGap: theme.spacing.sm,
      }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: theme.radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.borderDefault,
        }}
      >
        <MaterialIcons name={icon} size={26} color={accent} />
      </View>
      <Text variant="h3" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text variant="callout" color="textSecondary" style={{ textAlign: 'center', maxWidth: 320 }}>
        {body}
      </Text>
      {detail ? (
        <Text variant="mono" color="textMuted" tabular>
          {detail}
        </Text>
      ) : null}
      {actionLabel ? (
        <View style={{ marginTop: theme.spacing.xs, alignSelf: 'stretch', maxWidth: 320, width: '100%' }}>
          <Button label={actionLabel} onPress={onAction} fullWidth />
        </View>
      ) : null}
      {secondaryLabel ? (
        <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" />
      ) : null}
    </View>
  );
}
