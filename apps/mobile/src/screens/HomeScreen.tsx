import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { DatePill } from '../components/DatePill';
import { SectionHeader } from '../components/SectionHeader';
import { BrandMark } from '../components/BrandMark';
import { SourceLine } from '../components/OccasionCard';
import { observancesOnDate } from '../domain/observance';
import { useContent } from '../hooks/useContent';
import { InlineBanner } from '../components/InlineBanner';
import { useUpcomingPersonalDates } from '../hooks/usePersonalDates';
import { reminderLabel } from '../domain/personalDate';
import { formatMediumDate, todayISO } from '../utils/dates';
import { useAppNavigation } from '../navigation/types';

const FILTERS = ['All', 'Personal', 'World', 'Service'];

/**
 * Home is the merge point for both halves (docs/01 §6), rendered in the
 * visual language of the Stitch export:
 *
 *   1. Today in the world   — arch hero card, reviewed chip, mono scope
 *   2. Coming up for you    — divided list with mono countdown pills
 *   3. Where they meet      — our dual-core band, absent from the export
 *   4. Thoughtful action    — no-cost idea
 */
export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();

  const today = new Date();
  const todayIso = todayISO(today);
  const headline = today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const monoDate = today
    .toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
    .replace(',', '')
    .toUpperCase();

  const { observances, ideas, stale, ageLabel, refresh } = useContent();
  const todays = observancesOnDate(observances, todayIso);
  const { occurrences } = useUpcomingPersonalDates({ horizonDays: 366, limit: 8 });
  const personal = occurrences.slice(0, 3);

  /**
   * Where the two halves meet — computed, not curated. Any personal occurrence
   * landing on a day that carries an observance is an intersection, which is why
   * this band appears the moment a user adds a 25 December birthday.
   */
  const overlaps = React.useMemo(() => {
    const found: {
      occurrence: (typeof occurrences)[number];
      observance: ReturnType<typeof observancesOnDate>[number];
    }[] = [];
    const seen = new Set<string>();
    for (const occurrence of occurrences) {
      const match = observancesOnDate(observances, occurrence.date)[0];
      if (!match || seen.has(match.id)) continue;
      seen.add(match.id);
      found.push({ occurrence, observance: match });
    }
    return found.slice(0, 2);
  }, [occurrences, observances]);

  const action = ideas[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{ paddingBottom: theme.spacing.xl }}
    >
      {/* Top app bar — mark / DEC 10 */}
      <View
        style={{
          paddingTop: insets.top + theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.sm,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.borderDefault,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
          <BrandMark size={26} accessibilityLabel="Mark The Date" />
          <Text variant="mono" color="textSecondary" tabular>
            {monoDate}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
          <Pressable
            onPress={() => navigation.navigate('MyDates')}
            accessibilityRole="button"
            accessibilityLabel="Add personal date"
            hitSlop={8}
            style={{
              width: theme.sizing.iconButton,
              height: theme.sizing.iconButton,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="add" size={20} color={theme.colors.onBrand} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={8}
            style={{
              width: theme.sizing.iconButton,
              height: theme.sizing.iconButton,
              borderRadius: theme.radius.pill,
              borderWidth: 1,
              borderColor: theme.colors.borderStrong,
              backgroundColor: theme.colors.surfaceRaised,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="settings" size={18} color={theme.colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {stale ? (
        <View style={{ paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm }}>
          <InlineBanner
            tone="stale"
            title={ageLabel}
            body="Observance content is cached. Your personal dates are always current."
            actionLabel="Refresh"
            onAction={() => void refresh()}
          />
        </View>
      ) : null}

      <View
        style={{
          paddingHorizontal: theme.spacing.md,
          paddingTop: theme.spacing.md,
          rowGap: theme.spacing.lg,
        }}
      >
        {/* Greeting + filter chips */}
        <View style={{ rowGap: theme.spacing.sm }}>
          <Text variant="display">{headline}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ columnGap: theme.spacing.xs }}
          >
            {FILTERS.map((f, i) => (
              <Chip key={f} label={f} variant={i === 0 ? 'filled' : 'outlined'} />
            ))}
          </ScrollView>
        </View>

        {/* Band 1 — today in the world */}
        <View>
          <SectionHeader
            title="Today in the world"
            meta={`${todays.length} OBSERVANCE${todays.length === 1 ? '' : 'S'}`}
          />
          {todays.length > 0 ? (
            todays.map((o) => (
              <Card
                key={o.id}
                padded={false}
                onPress={() => navigation.navigate('ObservanceDetail', { id: o.id })}
                accessibilityLabel={`${o.name}, ${o.scope}`}
              >
                <View style={{ padding: theme.spacing.md, rowGap: theme.spacing.sm }}>
                  {/* Arch mask, as in the export. A symbol stands in for the photograph. */}
                  <View
                    style={{
                      height: 160,
                      borderTopStartRadius: 140,
                      borderTopEndRadius: 140,
                      backgroundColor: theme.colors.surfaceSunken,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MaterialIcons name="public" size={44} color={theme.colors.textMuted} />
                  </View>
                  <View
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                  >
                    <Chip
                      label={o.review === 'reviewed' ? 'Reviewed' : 'Provisional'}
                      variant={o.review === 'reviewed' ? 'tonal' : 'warning'}
                    />
                    <Text variant="mono" color="textMuted">
                      {o.scope.toUpperCase()}
                    </Text>
                  </View>
                  <Text variant="h2">{o.name}</Text>
                  <Text variant="caption" color="textSecondary">
                    {o.description}
                  </Text>
                  <SourceLine
                    name={o.sources[0]?.name ?? 'No source recorded'}
                    reviewed={o.sources[0]?.reviewed}
                  />
                </View>
              </Card>
            ))
          ) : (
            <Card>
              <Text variant="caption" color="textSecondary">
                Nothing in the sample set falls on today.
              </Text>
            </Card>
          )}
        </View>

        {/* Band 2 — coming up for you */}
        <View>
          <SectionHeader
            title="Upcoming personal dates"
            actionLabel="+ Add"
            onAction={() => navigation.navigate('MyDates')}
          />
          <Card padded={false} tone="lowest">
            {personal.length === 0 ? (
              <View style={{ padding: theme.spacing.md, rowGap: theme.spacing.xs }}>
                <Text variant="titleMd">No personal dates yet</Text>
                <Text variant="caption" color="textSecondary">
                  Add a birthday or an anniversary and it will appear here, with its reminder lead time.
                </Text>
              </View>
            ) : null}
            {personal.map((p, index) => (
              <View
                key={p.record.id + p.date}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  columnGap: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: theme.colors.borderDefault,
                }}
              >
                <View style={{ rowGap: 2, flexShrink: 1 }}>
                  <Text variant="titleMd">{p.record.name}</Text>
                  <Text variant="caption" color="textSecondary" tabular>
                    {formatMediumDate(p.date)} · {reminderLabel(p.record.reminderDaysBefore)}
                  </Text>
                </View>
                <DatePill date={p.date} tone="personal" />
              </View>
            ))}
          </Card>
        </View>

        {/* Band 3 — where they meet (ours, not in the export) */}
        {overlaps.length > 0 ? (
          <View>
            <SectionHeader title="Where they meet" />
            <View style={{ rowGap: theme.spacing.sm }}>
              {overlaps.map((o) => (
                <Card key={o.occurrence.record.id + o.observance.id} tone="high">
                  <View style={{ rowGap: theme.spacing.xs }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        columnGap: theme.spacing.xs,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Chip label="Personal" variant="personal" />
                      <MaterialIcons name="add" size={13} color={theme.colors.textMuted} />
                      <Chip label="Public" variant="public" />
                      <DatePill date={o.occurrence.date} tone="tonal" />
                    </View>
                    <Text variant="h3">
                      {o.occurrence.record.name} falls on {o.observance.name}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {o.observance.name} is a public holiday in {o.observance.scope.toLowerCase()}. Plan the
                      personal occasion around the closures.
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          </View>
        ) : null}

        {/* Band 4 — thoughtful action */}
        {action ? (
          <View>
            <SectionHeader title="Thoughtful action" />
            <Card
              tone="lowest"
              onPress={() => navigation.navigate('Ideas')}
              accessibilityLabel={action.title}
            >
              <View style={{ rowGap: theme.spacing.xs }}>
                <Chip label={`${action.budget ?? 'Any budget'} · ${action.effort} effort`} variant="tonal" />
                <Text variant="h3">{action.title}</Text>
                <Text variant="caption" color="textSecondary">
                  {action.detail}
                </Text>
              </View>
            </Card>
          </View>
        ) : null}

        <Text variant="mono" color="textMuted">
          SAMPLE CONTENT · NOT A VERIFIED CATALOGUE
        </Text>
      </View>
    </ScrollView>
  );
}
