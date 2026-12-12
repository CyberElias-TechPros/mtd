import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { DatePill } from '../components/DatePill';
import { DateBadge } from '../components/DateBadge';
import { SectionHeader } from '../components/SectionHeader';
import { BrandMark } from '../components/BrandMark';
import { Page } from '../components/Page';
import { Reveal } from '../components/Reveal';
import { Tappable } from '../components/Tappable';
import { SegmentedControl } from '../components/SegmentedControl';
import { InlineBanner } from '../components/InlineBanner';
import { IconButton } from '../components/PageHeader';
import { observancesOnDate, categoryLabel } from '../domain/observance';
import { useContent, useUpcomingObservances } from '../hooks/useContent';
import { useUpcomingPersonalDates } from '../hooks/usePersonalDates';
import { reminderLabel } from '../domain/personalDate';
import { formatMediumDate, partsOf } from '../utils/dates';
import { useToday } from '../hooks/useToday';
import { stops } from '../utils/gradient';
import { useAppNavigation } from '../navigation/types';
import { useBreakpoint } from '../hooks/useBreakpoint';

type Feed = 'all' | 'mine' | 'world';

type TimelineItem = {
  key: string;
  date: string;
  title: string;
  meta: string;
  half: 'personal' | 'world';
  onPress: () => void;
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Home — the cover of the almanac.
 *
 * Four bands, each with a different job, and each with a different shape so the
 * page reads as a composition rather than a column of identical cards:
 *
 *   1. The cover: today, in the dark. The only screen in the app that is dark
 *      on light paper, which is what makes it feel like the front of something.
 *   2. Next up: one merged timeline of both halves, filterable.
 *   3. Where they meet: a personal date on a public one, in gold.
 *   4. Do something good: the no-cost idea, as a small invitation.
 */
export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();
  const { wide } = useBreakpoint();

  // The cover says which day it is, so it has to follow the day. `useToday`
  // re-renders at midnight and on foreground rather than freezing the first
  // render's date for the life of the screen.
  const todayIso = useToday();
  const dateParts = React.useMemo(() => partsOf(todayIso), [todayIso]);
  const { observances, ideas, stale, ageLabel, refresh } = useContent();
  const { occurrences: personal } = useUpcomingPersonalDates({ horizonDays: 400, limit: 40 });
  const { occurrences: world } = useUpcomingObservances(366);
  const [feed, setFeed] = React.useState<Feed>('all');
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const todays = React.useMemo(() => observancesOnDate(observances, todayIso), [observances, todayIso]);

  const nextPersonal = personal[0];
  const nextWorld = world[0];

  const timeline = React.useMemo<TimelineItem[]>(() => {
    const mine: TimelineItem[] = personal.slice(0, 12).map((occurrence) => ({
      key: `p-${occurrence.record.id}-${occurrence.date}`,
      date: occurrence.date,
      title: occurrence.record.name,
      meta: [occurrence.record.relationship, reminderLabel(occurrence.record.reminderDaysBefore)]
        .filter(Boolean)
        .join(' · '),
      half: 'personal',
      onPress: () => navigation.navigate('MyDates'),
    }));

    const rest: TimelineItem[] = world.slice(0, 16).map((occurrence) => ({
      key: `w-${occurrence.observance.id}-${occurrence.date}`,
      date: occurrence.date,
      title: occurrence.observance.name,
      meta: categoryLabel(occurrence.observance.category),
      half: 'world',
      onPress: () => navigation.navigate('ObservanceDetail', { id: occurrence.observance.id }),
    }));

    const pool = feed === 'mine' ? mine : feed === 'world' ? rest : [...mine, ...rest];
    return pool.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  }, [feed, navigation, personal, world]);

  const overlaps = React.useMemo(() => {
    const found: {
      occurrence: (typeof personal)[number];
      observance: ReturnType<typeof observancesOnDate>[number];
    }[] = [];
    const seen = new Set<string>();
    for (const occurrence of personal) {
      const match = observancesOnDate(observances, occurrence.date)[0];
      if (!match || seen.has(occurrence.record.id)) continue;
      seen.add(occurrence.record.id);
      found.push({ occurrence, observance: match });
    }
    return found.slice(0, 2);
  }, [observances, personal]);

  const action = ideas[0];
  const dayNumber = dateParts.day;
  const weekday = WEEKDAYS[dateParts.weekday] ?? '';
  const monthName = MONTHS[dateParts.month - 1] ?? '';

  return (
    <Page
      aurora="warm"
      contentStyle={{ paddingTop: insets.top }}
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
    >
      {/* Masthead */}
      <View
        style={{
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
          <BrandMark size={30} accessibilityLabel="Mark The Date" />
          <View style={{ rowGap: 0 }}>
            <Text variant="label" style={{ letterSpacing: 0.2 }}>
              Mark The Date
            </Text>
            <Text variant="eyebrow" color="textMuted">
              {formatMediumDate(todayIso).toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
          <IconButton
            onPress={() => navigation.navigate('MyDates', { add: Date.now() })}
            label="Add a date"
            tone="solid"
            icon={<MaterialIcons name="add" size={20} color={theme.colors.onBrand} />}
          />
          <IconButton
            onPress={() => navigation.navigate('Settings')}
            label="Settings"
            icon={<MaterialIcons name="tune" size={18} color={theme.colors.textSecondary} />}
          />
        </View>
      </View>

      {stale ? (
        <View style={{ marginBottom: theme.spacing.md }}>
          <InlineBanner
            tone="stale"
            title={ageLabel}
            body="Public dates come from a cached catalogue. Yours are always live."
            actionLabel="Refresh"
            onAction={() => void refresh()}
          />
        </View>
      ) : null}

      <Reveal index={0}>
        <HeroCover
          dayNumber={dayNumber}
          weekday={weekday}
          monthName={monthName}
          todays={todays}
          year={dateParts.year}
          nextPersonal={nextPersonal}
          nextWorld={nextWorld}
          onOpenToday={() => {
            const first = todays[0];
            if (first) navigation.navigate('ObservanceDetail', { id: first.id });
            else navigation.navigate('Calendar');
          }}
          // Straight into the form, not onto an empty list: on a first run the
          // list is the thing they have nothing for.
          onAdd={() => navigation.navigate('MyDates', { add: Date.now() })}
        />
      </Reveal>

      {/*
        Wide: the timeline and the things computed from it sit side by side, so
        a browser window uses its width instead of reading as one long phone
        column with air on both sides.
      */}
      <View
        style={
          wide
            ? {
                flexDirection: 'row',
                columnGap: theme.spacing.xl,
                alignItems: 'flex-start',
                marginTop: theme.spacing.xl,
              }
            : null
        }
      >
        <View style={wide ? { flex: 1.15, minWidth: 0 } : null}>
          <Reveal index={1} style={{ marginTop: wide ? 0 : theme.spacing.xl }}>
            <SectionHeader
              title="Next up"
              eyebrow="Both halves"
              meta={`${feed === 'world' ? world.length : feed === 'mine' ? personal.length : personal.length + world.length} DATED`}
            />
            <SegmentedControl
              label="Filter the timeline"
              segments={[
                { value: 'all', label: 'All', icon: 'auto-awesome' },
                { value: 'mine', label: 'Yours', icon: 'favorite-border' },
                { value: 'world', label: 'World', icon: 'public' },
              ]}
              value={feed}
              onChange={setFeed}
            />

            <View style={{ rowGap: theme.spacing.xs, marginTop: theme.spacing.md }}>
              {timeline.length === 0 ? (
                <Card variant="quiet">
                  <Text variant="titleMd">Nothing in this window yet</Text>
                  <Text variant="caption" color="textMuted" style={{ marginTop: 4 }}>
                    {feed === 'world'
                      ? 'The catalogue has no dated observance in the next year.'
                      : 'Add a birthday or an anniversary and it will appear here.'}
                  </Text>
                </Card>
              ) : (
                timeline.map((item) => <TimelineRow key={item.key} item={item} onPress={item.onPress} />)
              )}
            </View>
          </Reveal>
        </View>

        <View style={wide ? { flex: 1, minWidth: 0 } : null}>
          {overlaps.length > 0 ? (
            <Reveal index={2} style={{ marginTop: wide ? 0 : theme.spacing.xl }}>
              <SectionHeader
                title="Where they meet"
                eyebrow="Computed, not curated"
                meta={`${overlaps.length} FOUND`}
              />
              <View style={{ rowGap: theme.spacing.xs }}>
                {overlaps.map((hit) => (
                  <Card
                    key={`${hit.occurrence.record.id}-${hit.observance.id}`}
                    accent={theme.colors.gold}
                    onPress={() => navigation.navigate('ObservanceDetail', { id: hit.observance.id })}
                    accessibilityLabel={`${hit.occurrence.record.name} falls on ${hit.observance.name}`}
                    accessibilityHint="Opens the observance"
                  >
                    <View style={{ rowGap: 6 }}>
                      <View
                        style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, flexWrap: 'wrap' }}
                      >
                        <Chip label="Yours" variant="personal" size="sm" />
                        <MaterialIcons name="add" size={12} color={theme.colors.textMuted} />
                        <Chip label="Public" variant="public" size="sm" />
                        <View style={{ flex: 1 }} />
                        <DatePill date={hit.occurrence.date} />
                      </View>
                      <Text variant="h3">
                        {hit.occurrence.record.name} falls on {hit.observance.name}
                      </Text>
                      <Text variant="caption" color="textMuted">
                        {hit.observance.name} is marked in {hit.observance.countries.length}{' '}
                        {hit.observance.countries.length === 1 ? 'place' : 'places'}. Plan the personal moment
                        around the closures.
                      </Text>
                    </View>
                  </Card>
                ))}
              </View>
            </Reveal>
          ) : null}

          {action ? (
            <Reveal index={3} style={{ marginTop: theme.spacing.xl }}>
              <SectionHeader title="Do something good" eyebrow="No cost, no catch" />
              <Tappable
                onPress={() => navigation.navigate('Ideas')}
                accessibilityLabel={action.title}
                accessibilityHint="Opens all ideas"
                scaleTo={0.98}
                style={{
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.lg,
                  padding: theme.spacing.md,
                  borderWidth: 1,
                  borderColor: theme.colors.borderSubtle,
                  ...theme.shadows.soft,
                }}
              >
                <View style={{ flexDirection: 'row', columnGap: theme.spacing.md, alignItems: 'center' }}>
                  <View
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: theme.radius.md,
                      backgroundColor: theme.colors.goldTint,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MaterialIcons name="volunteer-activism" size={24} color={theme.colors.gold} />
                  </View>
                  <View style={{ flex: 1, rowGap: 3 }}>
                    <Text variant="eyebrow" color="gold">
                      {(action.budget ?? 'ANY BUDGET').toUpperCase()} · {action.effort.toUpperCase()} EFFORT
                    </Text>
                    <Text variant="h3" numberOfLines={2}>
                      {action.title}
                    </Text>
                    <Text variant="caption" color="textMuted" numberOfLines={2}>
                      {action.detail}
                    </Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={theme.colors.textMuted} />
                </View>
              </Tappable>
            </Reveal>
          ) : null}
        </View>
      </View>

      <Text variant="mono" color="textDisabled" align="center" style={{ marginTop: theme.spacing.xl }}>
        YOUR DATES NEVER LEAVE THIS DEVICE
      </Text>
    </Page>
  );
}

type HeroProps = {
  dayNumber: number;
  weekday: string;
  monthName: string;
  todays: ReturnType<typeof observancesOnDate>;
  year: number;
  nextPersonal: ReturnType<typeof useUpcomingPersonalDates>['occurrences'][number] | undefined;
  nextWorld: ReturnType<typeof useUpcomingObservances>['occurrences'][number] | undefined;
  onOpenToday: () => void;
  onAdd: () => void;
};

/**
 * The cover card.
 *
 * A 24 pt radius dark panel with a warm gradient, an engraved arch drawn in
 * hairlines, the day as a 72 pt Bodoni numeral, and — the part that matters —
 * a sentence that is true right now: either what is being marked today, or how
 * far away the next thing is.
 */
function HeroCover({
  dayNumber,
  weekday,
  monthName,
  todays,
  year,
  nextPersonal,
  nextWorld,
  onOpenToday,
  onAdd,
}: HeroProps) {
  const theme = useTheme();
  const [primary, ...others] = todays;

  const line = primary
    ? `${primary.name}${others.length > 0 ? ` and ${others.length} more` : ''}`
    : nextWorld
      ? `Next: ${nextWorld.observance.name}`
      : 'A quiet day in the world';

  const personalLine = nextPersonal
    ? `${nextPersonal.record.name} · ${reminderLabel(nextPersonal.record.reminderDaysBefore)} out`
    : 'No dates of your own yet';

  return (
    <View style={{ borderRadius: theme.radius.xl, overflow: 'hidden', ...theme.shadows.hero }}>
      <LinearGradient
        colors={stops(theme.gradients.hero)}
        start={{ x: 0.05, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: theme.spacing.lg }}
      >
        <HeroArt />

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Text variant="eyebrow" style={{ color: theme.colors.heroMuted }}>
            {weekday.toUpperCase()}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              columnGap: 5,
              borderWidth: 1,
              borderColor: 'rgba(251,241,233,0.28)',
              borderRadius: theme.radius.pill,
              paddingHorizontal: 9,
              paddingVertical: 3,
            }}
          >
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: theme.colors.heroInk }} />
            <Text variant="labelSm" style={{ color: theme.colors.heroInk }}>
              TODAY
            </Text>
          </View>
        </View>

        <View
          style={{ flexDirection: 'row', alignItems: 'flex-end', columnGap: theme.spacing.sm, marginTop: 2 }}
        >
          <Text variant="heroNumeral" style={{ color: theme.colors.heroInk }}>
            {String(dayNumber).padStart(2, '0')}
          </Text>
          <View style={{ paddingBottom: theme.spacing.md, rowGap: 2 }}>
            <Text variant="h3" style={{ color: theme.colors.heroInk }}>
              {monthName}
            </Text>
            <Text variant="eyebrow" style={{ color: theme.colors.heroMuted }}>
              {String(dayNumber).padStart(2, '0')} · {year}
            </Text>
          </View>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: theme.colors.heroHairline,
            marginTop: theme.spacing.sm,
            marginBottom: theme.spacing.sm,
          }}
        />

        <Tappable
          onPress={onOpenToday}
          accessibilityLabel={line}
          accessibilityHint="Opens today's observance"
          scaleTo={0.99}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text variant="h3" style={{ color: theme.colors.heroInk }} numberOfLines={2}>
                {line}
              </Text>
              <Text variant="caption" style={{ color: theme.colors.heroMuted }} numberOfLines={1}>
                {primary ? categoryLabel(primary.category) : 'Tap to open the calendar'}
              </Text>
            </View>
            <MaterialIcons name="arrow-forward" size={18} color={theme.colors.heroMuted} />
          </View>
        </Tappable>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: theme.spacing.xs,
            marginTop: theme.spacing.md,
            paddingTop: theme.spacing.sm,
            borderTopWidth: 1,
            borderTopColor: theme.colors.heroHairline,
          }}
        >
          <View style={{ rowGap: 1, flexShrink: 1 }}>
            <Text variant="eyebrow" style={{ color: theme.colors.heroMuted }}>
              YOUR NEXT
            </Text>
            <Text variant="label" style={{ color: theme.colors.heroInk }} numberOfLines={1}>
              {personalLine}
            </Text>
          </View>
          <Tappable
            onPress={onAdd}
            accessibilityLabel="Add a date"
            scaleTo={0.94}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              columnGap: 4,
              backgroundColor: 'rgba(251,241,233,0.14)',
              borderWidth: 1,
              borderColor: 'rgba(251,241,233,0.26)',
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: 7,
              borderRadius: theme.radius.pill,
            }}
          >
            <MaterialIcons name="add" size={15} color={theme.colors.heroInk} />
            <Text variant="label" style={{ color: theme.colors.heroInk }}>
              Add
            </Text>
          </Tappable>
        </View>
      </LinearGradient>
    </View>
  );
}

/** Engraved arch + hairlines, drawn rather than shipped as a bitmap. */
function HeroArt() {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: -30, right: -40, width: 220, height: 260, opacity: 0.5 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 220 260">
        <Path
          d="M40 250 V120 a70 70 0 0 1 140 0 V250"
          stroke={theme.colors.heroInk}
          strokeOpacity={0.22}
          strokeWidth={1}
          fill="none"
        />
        <Path
          d="M58 250 V124 a52 52 0 0 1 104 0 V250"
          stroke={theme.colors.heroInk}
          strokeOpacity={0.12}
          strokeWidth={1}
          fill="none"
        />
        <Path
          d="M110 54 v196"
          stroke={theme.colors.heroInk}
          strokeOpacity={0.08}
          strokeWidth={1}
          strokeDasharray="2 6"
        />
        <Circle cx={110} cy={54} r={3} fill={theme.colors.gold} fillOpacity={0.9} />
        <Circle cx={173} cy={88} r={1.6} fill={theme.colors.heroInk} fillOpacity={0.5} />
        <Circle cx={196} cy={130} r={1.2} fill={theme.colors.heroInk} fillOpacity={0.4} />
      </Svg>
    </View>
  );
}

function TimelineRow({ item, onPress }: { item: TimelineItem; onPress: () => void }) {
  const theme = useTheme();

  return (
    <Tappable
      onPress={onPress}
      accessibilityLabel={`${item.title}. ${item.meta}. ${item.date}`}
      accessibilityHint={item.half === 'personal' ? 'Opens your dates' : 'Opens the observance'}
      scaleTo={0.98}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: theme.spacing.sm,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.borderSubtle,
        paddingVertical: theme.spacing.xs + 2,
        paddingHorizontal: theme.spacing.sm,
        ...theme.shadows.soft,
      }}
    >
      <DateBadge date={item.date} tone={item.half === 'personal' ? 'rose' : 'teal'} size="sm" />
      <View style={{ flex: 1, rowGap: 1 }}>
        <Text variant="titleMd" numberOfLines={1}>
          {item.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 5 }}>
          <View
            style={{
              width: 5,
              height: 5,
              borderRadius: 3,
              backgroundColor: item.half === 'personal' ? theme.colors.personalLabel : theme.colors.teal,
            }}
          />
          <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {item.meta}
          </Text>
        </View>
      </View>
      <DatePill date={item.date} tone={item.half === 'personal' ? 'personal' : 'tonal'} />
    </Tappable>
  );
}
