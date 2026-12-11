import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { TextField } from '../components/TextField';
import { PublicOccasionCard } from '../components/OccasionCard';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { ChoiceChips } from '../components/ChoiceChips';
import { StateView } from '../components/StateView';
import { InlineBanner } from '../components/InlineBanner';
import { Skeleton } from '../components/Skeleton';
import { useContent } from '../hooks/useContent';
import {
  coverageStats,
  nextOccurrenceOf,
  buildSearchIndex,
  searchIndex,
  type ObservanceCategory,
} from '../domain/observance';
import { COUNTRIES, COUNTRY_NAMES } from '../content/catalogue';
import { todayISO } from '../domain/occurrence';
import { useAppNavigation } from '../navigation/types';

type Filter = 'all' | ObservanceCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'public-holiday', label: 'Public holidays' },
  { value: 'religious', label: 'Religious' },
  { value: 'awareness', label: 'Awareness' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'commemoration', label: 'Commemorations' },
];

/**
 * Explore — search over the cached catalogue, with the two things a calendar
 * product must never hide: how much it covers, and how old its data is.
 *
 * The catalogue is real data with real date rules (docs/06). Records whose dates
 * depend on a lunar calendar are shown, labelled, and explicitly not dated —
 * a guessed date in a calendar is worse than a stated gap.
 */
export function ExploreScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();
  const { status, observances, stale, ageLabel, refresh, error } = useContent();

  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<Filter>('all');
  const [refreshing, setRefreshing] = React.useState(false);

  const today = todayISO();
  // Built when the catalogue changes, not when the query does.
  const index = React.useMemo(() => buildSearchIndex(observances, COUNTRY_NAMES), [observances]);

  const results = React.useMemo(
    () => searchIndex(index, query, filter === 'all' ? {} : { categories: [filter] }),
    [index, query, filter],
  );

  const coverage = React.useMemo(() => coverageStats(observances, COUNTRIES), [observances]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const loading = status === 'idle' || status === 'loading';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h1">Explore</Text>
        <Text variant="callout" color="textMuted">
          Public observances only. Personal dates stay in My Dates.
        </Text>
      </View>

      {stale ? (
        <InlineBanner
          tone="stale"
          title={ageLabel}
          body="Observance dates rarely change. Refreshing checks the catalogue for reviewed updates."
          actionLabel={refreshing ? 'Refreshing…' : 'Refresh now'}
          onAction={() => void onRefresh()}
        />
      ) : null}

      {status === 'error' ? (
        <StateView
          icon="cloud-off"
          tone="offline"
          title="The catalogue couldn't be read"
          body="Your personal dates are unaffected. This only covers the public calendar."
          actionLabel="Try again"
          onAction={() => void onRefresh()}
          detail={error ?? undefined}
        />
      ) : null}

      <TextField
        label="Search observances"
        value={query}
        onChangeText={setQuery}
        placeholder="Name, country, or word — try “Nigeria” or “lights”"
        returnKeyType="search"
        helper="Searches names, countries, categories, and descriptions. Accents and case do not matter."
      />

      <ChoiceChips label="Category" options={FILTERS} value={filter} onChange={setFilter} />

      {/* Coverage honesty is a feature, not a disclaimer (docs/02 §4) */}
      <Card>
        <View style={{ rowGap: theme.spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text variant="h3">Coverage</Text>
            <Text variant="mono" color="textMuted">
              {coverage.countriesCovered} OF {coverage.countriesInWorld} COUNTRIES
            </Text>
          </View>
          <Text variant="callout" color="textSecondary">
            {coverage.total} records: {coverage.international} international and{' '}
            {coverage.total - coverage.international} national. {coverage.reviewed} reviewed,{' '}
            {coverage.provisional} provisional. Every record cites a source you can open. This is a curated
            start, not a world almanac.
          </Text>
          <Text variant="caption" color="textMuted">
            A country counts as covered only when it has its own national records. An international day
            recognised in twenty countries is one record, not twenty.
          </Text>
          {coverage.countriesMissing.length > 0 ? (
            <Text variant="caption" color="textMuted">
              Nothing yet for {coverage.countriesMissing.map((c) => c.name).join(', ')}.
            </Text>
          ) : null}
          {coverage.unsupportedRules > 0 ? (
            <Text variant="caption" color="textMuted">
              {coverage.unsupportedRules} records date by a lunar calendar this build does not carry, so they
              are listed without a date rather than given a guessed one. Those dates are shown as rules, not
              as dates, until sighting tables land.
            </Text>
          ) : null}
        </View>
      </Card>

      <View>
        <SectionHeader
          title={
            query.trim()
              ? `${results.length} result${results.length === 1 ? '' : 's'}`
              : `${results.length} observance${results.length === 1 ? '' : 's'}`
          }
          meta={status === 'ready' ? ageLabel.toUpperCase() : undefined}
        />

        {loading ? (
          <View style={{ rowGap: theme.spacing.sm }} accessibilityLabel="Loading the catalogue">
            <Skeleton height={96} radius={theme.radius.lg} />
            <Skeleton height={96} radius={theme.radius.lg} />
          </View>
        ) : results.length === 0 ? (
          <StateView
            icon="search-off"
            title={query.trim() ? `Nothing matches “${query.trim()}”` : 'Nothing in this category'}
            body={
              query.trim()
                ? 'Only the seeded countries are covered so far. Try a broader word, a country name, or clear the category.'
                : 'Clear the category filter to see everything in the catalogue.'
            }
            actionLabel={filter !== 'all' ? 'Show everything' : undefined}
            onAction={filter !== 'all' ? () => setFilter('all') : undefined}
          />
        ) : (
          <View style={{ rowGap: theme.spacing.sm }}>
            {results.map((observance) => (
              <PublicOccasionCard
                key={observance.id}
                observance={observance}
                date={nextOccurrenceOf(observance.dateRule, today)}
                onPress={() => navigation.navigate('ObservanceDetail', { id: observance.id })}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
