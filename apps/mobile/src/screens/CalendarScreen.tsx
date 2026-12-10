import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import { SourceLine } from '../components/OccasionCard';
import { useUpcomingObservances } from '../hooks/useContent';
import { useUpcomingPersonalDates } from '../hooks/usePersonalDates';
import { formatMediumDate } from '../utils/dates';

type Entry = {
  key: string;
  date: string;
  title: string;
  half: 'public' | 'personal';
  meta: string;
  source?: string;
};

/**
 * Agenda view — the combined calendar both halves share. Public and personal
 * entries are distinguishable by label and icon, not by colour alone.
 */
export function CalendarScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { occurrences } = useUpcomingPersonalDates({ horizonDays: 366, limit: 200 });
  const { occurrences: publicOccurrences } = useUpcomingObservances(366);

  const entries: Entry[] = [
    ...publicOccurrences.map((o) => ({
      key: `${o.observance.id}-${o.date}`,
      date: o.date,
      title: o.observance.name,
      half: 'public' as const,
      meta:
        o.observance.scope === 'international'
          ? 'International'
          : `${o.observance.scope === 'national' ? 'National' : 'Regional'} · ${o.observance.countries.join(', ')}`,
      source: o.observance.sources[0]?.name,
    })),
    ...occurrences.map((p) => ({
      key: `${p.record.id}-${p.date}`,
      date: p.date,
      title: p.record.name,
      half: 'personal' as const,
      meta: p.record.relationship ? `${p.record.relationship} · private` : 'Private',
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const byMonth = entries.reduce<Record<string, Entry[]>>((acc, entry) => {
    const key = entry.date.slice(0, 7);
    (acc[key] ??= []).push(entry);
    return acc;
  }, {});

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.xl,
      }}
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h1">Calendar</Text>
        <Text variant="callout" color="textMuted">
          Both halves, one truthful view of the month.
        </Text>
      </View>

      {Object.entries(byMonth).map(([month, items]) => (
        <View key={month}>
          <SectionHeader title={formatMediumDate(`${month}-01`).replace(/\s\d+/, '')} />
          <View style={{ rowGap: theme.spacing.xs }}>
            {items.map((entry) => (
              <Card key={entry.key}>
                <View style={{ rowGap: theme.spacing.xxs }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      columnGap: theme.spacing.sm,
                    }}
                  >
                    <Text variant="callout" color="textMuted" style={{ fontVariant: ['tabular-nums'] }}>
                      {formatMediumDate(entry.date)}
                    </Text>
                    <Chip
                      label={entry.half === 'public' ? 'Public' : 'Personal'}
                      variant={entry.half === 'public' ? 'public' : 'personal'}
                    />
                  </View>
                  <Text variant="h3">{entry.title}</Text>
                  <Text variant="caption" color="textMuted">
                    {entry.meta}
                  </Text>
                  {entry.source ? <SourceLine name={entry.source} /> : null}
                </View>
              </Card>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
