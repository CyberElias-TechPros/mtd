import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { daysUntil, relativeLabel, type ISODate } from '../utils/dates';

/**
 * Relative day indicator. Today and the next three days get emphasis;
 * everything else stays quiet so the list does not shout.
 */
export function DatePill({ date }: { date: ISODate }) {
  const theme = useTheme();
  const diff = daysUntil(date);
  const imminent = diff >= 0 && diff <= 3;

  return (
    <View
      style={{
        backgroundColor: imminent ? theme.colors.brandTint : theme.colors.surfaceSunken,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xxs,
      }}
      accessible
      accessibilityLabel={relativeLabel(date)}
    >
      <Text
        variant="caption"
        color={imminent ? 'brandStrong' : 'textMuted'}
        style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}
      >
        {relativeLabel(date)}
      </Text>
    </View>
  );
}
