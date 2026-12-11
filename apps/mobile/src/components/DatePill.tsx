import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { daysUntil, relativeLabel, type ISODate } from '../utils/dates';
import { useToday } from '../hooks/useToday';

/**
 * Countdown pill, in mono with tabular figures so a column of them does not
 * jitter.
 *
 * Urgency is carried by three steps, not by a continuous gradient: today is a
 * filled ember pill, the next week is a warm tint, everything else is quiet.
 * That is the most a pill can say before it starts shouting.
 */
export function DatePill({
  date,
  tone = 'auto',
}: {
  date: ISODate;
  tone?: 'auto' | 'neutral' | 'personal' | 'tonal' | 'glass';
}) {
  const theme = useTheme();
  // The pill's whole job is a countdown, so it has to notice the day changing.
  const today = useToday();
  const diff = daysUntil(date, today);

  const isToday = diff === 0;
  const soon = diff > 0 && diff <= 7;

  const bg =
    tone === 'glass'
      ? 'rgba(255,255,255,0.16)'
      : tone === 'tonal'
        ? theme.colors.tealTint
        : tone === 'personal'
          ? theme.colors.personalTint
          : tone === 'neutral'
            ? theme.colors.surfaceSunken
            : isToday
              ? theme.colors.brand
              : soon
                ? theme.colors.emberTint
                : theme.colors.surfaceSunken;

  const fg =
    tone === 'glass'
      ? theme.colors.heroInk
      : tone === 'tonal'
        ? theme.colors.teal
        : tone === 'personal'
          ? theme.colors.personalLabel
          : tone === 'neutral'
            ? theme.colors.textMuted
            : isToday
              ? theme.colors.onBrand
              : soon
                ? theme.colors.brandStrong
                : theme.colors.textMuted;

  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
      accessible
      accessibilityLabel={relativeLabel(date, today)}
    >
      <Text variant="mono" tabular style={{ color: fg }}>
        {diff === 0 ? 'TODAY' : diff === 1 ? '1 DAY' : diff > 1 ? `${diff} DAYS` : relativeLabel(date, today)}
      </Text>
    </View>
  );
}
