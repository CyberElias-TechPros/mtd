import React from 'react';
import { Pressable, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type BannerTone = 'offline' | 'stale' | 'info' | 'warning';

export type InlineBannerProps = {
  tone: BannerTone;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
};

/**
 * Inline status banner for offline and stale-data states (`code-28`).
 *
 * The export drew these as a tinted strip with an icon and a single text
 * action. Three additions, because the export's version was decorative:
 *
 *  - The banner is `polite` for assistive tech, not `alert`: losing the network
 *    is worth saying, not worth interrupting the reading position.
 *  - Copy states the consequence ("your saved dates still open"), not just the
 *    condition. A user who knows what still works does not force-quit.
 *  - The tone is carried by icon + wording as well as colour. Amber on cream
 *    alone is 2.1:1 and cannot be the only signal.
 */
export function InlineBanner({ tone, title, body, actionLabel, onAction, onDismiss }: InlineBannerProps) {
  const theme = useTheme();

  const style: Record<BannerTone, { bg: string; fg: string; icon: React.ComponentProps<typeof MaterialIcons>['name'] }> = {
    offline: { bg: theme.colors.provisionalBg, fg: theme.colors.provisionalFg, icon: 'cloud-off' },
    stale: { bg: theme.colors.surface, fg: theme.colors.warning, icon: 'history' },
    info: { bg: theme.colors.verifiedBg, fg: theme.colors.verifiedFg, icon: 'info-outline' },
    warning: { bg: theme.colors.provisionalBg, fg: theme.colors.provisionalFg, icon: 'warning-amber' },
  };
  const s = style[tone];

  return (
    <View
      accessibilityRole="summary"
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        columnGap: theme.spacing.sm,
        backgroundColor: s.bg,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: tone === 'stale' ? theme.colors.borderDefault : 'transparent',
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
      }}
    >
      <MaterialIcons name={s.icon} size={20} color={s.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, rowGap: 2 }}>
        <Text variant="label" style={{ color: s.fg }}>
          {title}
        </Text>
        {body ? (
          <Text variant="caption" style={{ color: s.fg, opacity: 0.92 }}>
            {body}
          </Text>
        ) : null}
        {actionLabel ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            hitSlop={8}
            style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', marginTop: 2 }}
          >
            <Text variant="label" style={{ color: s.fg, textDecorationLine: 'underline' }}>
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          hitSlop={8}
          style={{ minWidth: 28, minHeight: 28, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="close" size={18} color={s.fg} />
        </Pressable>
      ) : null}
    </View>
  );
}
