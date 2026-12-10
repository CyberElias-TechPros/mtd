import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type SectionHeaderProps = {
  title: string;
  /** Mono count or status on the right, e.g. "2 OBSERVANCES". */
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/**
 * Section header from the export: an Inter title on the left, mono metadata or
 * an action link on the right. No uppercase overline — the serif display and
 * mono metadata carry the hierarchy instead.
 */
export function SectionHeader({ title, meta, actionLabel, onAction }: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
        columnGap: theme.spacing.sm,
      }}
    >
      <Text variant="titleMd" style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {meta ? (
        <Text variant="mono" color="textMuted" style={{ flexShrink: 0 }}>
          {meta}
        </Text>
      ) : actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8}>
          <Text variant="label" color="brandStrong">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
