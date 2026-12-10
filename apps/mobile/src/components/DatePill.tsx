import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { daysUntil, relativeLabel, type ISODate } from '../utils/dates';

/**
 * Countdown pill. The export renders these in mono with tabular figures
 * ("4d", "2d"), which keeps a list of dates from jittering as the numbers change.
 */
export function DatePill({
  date,
  tone = 'neutral',
}: {
  date: ISODate;
  tone?: 'neutral' | 'personal' | 'tonal';
}) {
  const theme = useTheme();
  const diff = daysUntil(date);
  const imminent = diff >= 0 && diff <= 3;

  const bg =
    tone === 'tonal'
      ? theme.colors.accentFill
      : tone === 'personal' || imminent
        ? theme.colors.personalTint
        : theme.colors.surfaceSunken;

  const fg =
    tone === 'tonal'
      ? theme.colors.accentText
      : tone === 'personal' || imminent
        ? theme.colors.personalLabel
        : theme.colors.textMuted;

  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 2,
      }}
      accessible
      accessibilityLabel={relativeLabel(date)}
    >
      <Text variant="mono" tabular style={{ color: fg }}>
        {diff === 0 ? 'TODAY' : diff === 1 ? '1d' : diff > 1 ? `${diff}d` : relativeLabel(date)}
      </Text>
    </View>
  );
}
