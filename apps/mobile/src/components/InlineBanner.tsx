import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';

type Tone = 'info' | 'stale' | 'offline' | 'error' | 'success' | 'warning';

export type InlineBannerProps = {
  tone?: Tone;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** A dismiss affordance, for a notice that is not going away on its own. */
  onDismiss?: () => void;
};

/**
 * A notice that sits in the page rather than floating over it.
 *
 * The icon medallion is what makes it read as a considered note instead of a
 * coloured strip: the tint, the glyph and the copy all agree, and the action is
 * a text link on the right rather than a second button competing with the page.
 */
export function InlineBanner({
  tone = 'info',
  title,
  body,
  actionLabel,
  onAction,
  onDismiss,
}: InlineBannerProps) {
  const theme = useTheme();

  const map: Record<
    Tone,
    { bg: string; fg: string; icon: React.ComponentProps<typeof MaterialIcons>['name'] }
  > = {
    info: { bg: theme.colors.tealTint, fg: theme.colors.teal, icon: 'info-outline' },
    stale: { bg: theme.colors.goldTint, fg: theme.colors.gold, icon: 'schedule' },
    offline: { bg: theme.colors.provisionalBg, fg: theme.colors.warning, icon: 'cloud-off' },
    warning: { bg: theme.colors.provisionalBg, fg: theme.colors.warning, icon: 'priority-high' },
    error: { bg: theme.colors.dangerBg, fg: theme.colors.danger, icon: 'error-outline' },
    success: { bg: theme.colors.reviewedBg, fg: theme.colors.reviewedFg, icon: 'check-circle' },
  };
  const t = map[tone];

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        columnGap: theme.spacing.sm,
        backgroundColor: t.bg,
        borderRadius: theme.radius.md,
        padding: theme.spacing.sm,
      }}
      accessibilityRole="alert"
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: theme.radius.pill,
          backgroundColor: 'rgba(255,255,255,0.55)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={t.icon} size={16} color={t.fg} />
      </View>
      <View style={{ flex: 1, rowGap: 2 }}>
        <Text variant="label" style={{ color: t.fg }}>
          {title}
        </Text>
        {body ? (
          <Text variant="caption" color="textSecondary">
            {body}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Tappable
          onPress={onAction}
          accessibilityLabel={actionLabel}
          scaleTo={0.94}
          hitSlop={8}
          borderlessRipple
        >
          <Text variant="label" style={{ color: t.fg, textDecorationLine: 'underline' }}>
            {actionLabel}
          </Text>
        </Tappable>
      ) : null}

      {onDismiss ? (
        <Tappable
          onPress={onDismiss}
          accessibilityLabel="Dismiss"
          scaleTo={0.9}
          hitSlop={10}
          borderlessRipple
        >
          <MaterialIcons name="close" size={16} color={t.fg} />
        </Tappable>
      ) : null}
    </View>
  );
}
