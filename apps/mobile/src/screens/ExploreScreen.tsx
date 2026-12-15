import React from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { Tappable } from '../components/Tappable';
import { PublicOccasionCard } from '../components/OccasionCard';
import { SectionHeader } from '../components/SectionHeader';
import { StateView } from '../components/StateView';
import { InlineBanner } from '../components/InlineBanner';
import { SkeletonCard } from '../components/Skeleton';
import { Button } from '../components/Button';
import { useContent } from '../hooks/useContent';
import {
  coverageStats,
  nextOccurrenceOf,
  buildSearchIndex,
  searchIndex,
  type ObservanceCategory,
} from '../domain/observance';
import { ALL_COUNTRIES, COUNTRY_NAMES } from '../content/catalogue';
import { useToday } from '../hooks/useToday';
import { useAppNavigation } from '../navigation/types';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { readUrlParam, writeUrlParams } from '../platform/urlState';
import emptySearchArt from '../../assets/illustrations/empty-search.jpg';

type Filter = 'all' | ObservanceCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'public-holiday', label: 'Public holidays' },
  { value: 'religious', label: 'Religious' },
  { value: 'awareness', label: 'Awareness' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'commemoration', label: 'Commemorations' },
];

const PAGE_SIZE = 12;

/**
 * Explore — the public half, and the honest account of how much of the world
 * this build actually knows about.
 *
 * Three things carry the screen: a search field that looks like a search field,
 * a coverage bar that states the limit without apologising for it, and result
 * cards built around the date rather than around the title.
 */
export function ExploreScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const { wide } = useBreakpoint();
  const { status, observances, stale, ageLabel, refresh, error } = useContent();

  /**
   * The search starts from the address bar, so a shared or reloaded `/explore?q=lights`
   * is the search it says it is. On a phone both readers return null/ignore.
   */
  const [query, setQuery] = React.useState(() => readUrlParam('q') ?? '');
  const [filter, setFilter] = React.useState<Filter>(() => {
    const value = readUrlParam('category');
    return FILTERS.some((option) => option.value === value) ? (value as Filter) : 'all';
  });
  const [visible, setVisible] = React.useState(PAGE_SIZE);
  const [refreshing, setRefreshing] = React.useState(false);

  /**
   * Every change rewrites the query string in place. `replaceState`, not a new
   * entry: a search box that pushes a history item per keystroke turns the back
   * button into an undo stack nobody asked for.
   */
  React.useEffect(() => {
    writeUrlParams({
      q: query.trim() || null,
      category: filter === 'all' ? null : filter,
    });
  }, [query, filter]);

  const today = useToday();
  const index = React.useMemo(() => buildSearchIndex(observances, COUNTRY_NAMES), [observances]);
  const results = React.useMemo(
    () => searchIndex(index, query, filter === 'all' ? {} : { categories: [filter] }),
    [index, query, filter],
  );
  const coverage = React.useMemo(() => coverageStats(observances, ALL_COUNTRIES), [observances]);

  React.useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [query, filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const loading = status === 'idle' || status === 'loading';
  const covered = coverage.countriesCovered / coverage.countriesInWorld;

  return (
    <Page aurora="cool" refreshing={refreshing} onRefresh={() => void onRefresh()}>
      <PageHeader
        eyebrow="The public half"
        title="Explore"
        subtitle={`${observances.length} sourced observances. Your own dates stay in Dates.`}
      />

      {stale ? (
        <View style={{ marginBottom: theme.spacing.md }}>
          <InlineBanner
            tone="stale"
            title={ageLabel}
            body="Observance dates rarely change. Refreshing checks for reviewed updates."
            actionLabel={refreshing ? 'Refreshing…' : 'Refresh'}
            onAction={() => void onRefresh()}
          />
        </View>
      ) : null}

      {status === 'error' ? (
        <InlineBanner
          tone="error"
          title="The catalogue could not be read"
          body={error ?? 'Your personal dates are unaffected.'}
          actionLabel="Try again"
          onAction={() => void onRefresh()}
        />
      ) : null}

      {/*
        Wide: the catalogue with a persistent filter rail beside it, which is the
        one thing a browser can do that a phone cannot — the filters and the
        results stay in view together instead of one scrolling past the other.
      */}
      <View
        style={wide ? { flexDirection: 'row', columnGap: theme.spacing.xl, alignItems: 'flex-start' } : null}
      >
        <View style={wide ? { width: 304, rowGap: theme.spacing.md } : null}>
          {/* Search */}
          <Reveal index={0}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: theme.spacing.xs,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: query.length > 0 ? theme.colors.brand : theme.colors.borderSubtle,
                paddingHorizontal: theme.spacing.md,
                height: 52,
                ...theme.shadows.soft,
              }}
            >
              <MaterialIcons name="search" size={20} color={theme.colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Country, day, or a word like “lights”"
                placeholderTextColor={theme.colors.textMuted}
                returnKeyType="search"
                accessibilityLabel="Search observances"
                accessibilityHint="Searches names, countries, categories and descriptions"
                maxFontSizeMultiplier={2}
                style={{
                  flex: 1,
                  color: theme.colors.textPrimary,
                  fontFamily: theme.type.body.fontFamily,
                  fontSize: 15,
                  paddingVertical: 0,
                }}
              />
              {query.length > 0 ? (
                <Tappable
                  onPress={() => setQuery('')}
                  accessibilityLabel="Clear search"
                  scaleTo={0.9}
                  hitSlop={10}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: theme.radius.pill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.colors.surfaceSunken,
                  }}
                >
                  <MaterialIcons name="close" size={14} color={theme.colors.textSecondary} />
                </Tappable>
              ) : null}
            </View>

            {/* Category rail — horizontal on a phone, a wrapped block beside the
            results on a desktop. */}
            {wide ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: theme.spacing.xs,
                  paddingVertical: theme.spacing.sm,
                }}
              >
                {FILTERS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    variant="outline"
                    size="md"
                    selected={filter === option.value}
                    onPress={() => setFilter(option.value)}
                  />
                ))}
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  columnGap: theme.spacing.xs,
                  paddingVertical: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.pageMargin,
                }}
                style={{ marginHorizontal: -theme.spacing.pageMargin }}
              >
                {FILTERS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    variant="outline"
                    size="md"
                    selected={filter === option.value}
                    onPress={() => setFilter(option.value)}
                  />
                ))}
              </ScrollView>
            )}
          </Reveal>

          {/* Coverage */}
          <Reveal index={1}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Text variant="eyebrow" color="textMuted">
                  COVERAGE
                </Text>
                <Text variant="mono" color="textSecondary">
                  {coverage.countriesCovered} / {coverage.countriesInWorld} COUNTRIES
                </Text>
              </View>

              <View
                style={{
                  height: 8,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.surfaceSunken,
                  marginTop: theme.spacing.xs,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${Math.max(4, Math.round(covered * 100))}%`,
                    height: '100%',
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.teal,
                  }}
                />
              </View>

              <Text variant="caption" color="textMuted" style={{ marginTop: theme.spacing.xs }}>
                {coverage.total} records · {coverage.international} international · {coverage.reviewed}{' '}
                reviewed · {coverage.provisional} provisional. A country counts only when it has its own
                national records.
              </Text>

              {coverage.countriesMissing.length > 0 ? (
                <Text variant="caption" color="textDisabled" numberOfLines={2} style={{ marginTop: 4 }}>
                  Not yet covered: {coverage.countriesMissing.map((country) => country.name).join(', ')}.
                </Text>
              ) : null}
            </Card>
          </Reveal>
        </View>

        <View style={wide ? { flex: 1, minWidth: 0 } : null}>
          {/* Results */}
          <Reveal index={2} style={{ marginTop: wide ? 0 : theme.spacing.xl }}>
            <SectionHeader
              eyebrow={query.trim() ? 'Search results' : 'The catalogue'}
              title={
                query.trim()
                  ? `${results.length} match${results.length === 1 ? '' : 'es'}`
                  : `${results.length} observances`
              }
              meta={status === 'ready' ? ageLabel.toUpperCase() : undefined}
            />

            {loading ? (
              <View style={{ rowGap: theme.spacing.sm }} accessibilityLabel="Loading the catalogue">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </View>
            ) : results.length === 0 ? (
              <StateView
                illustration={emptySearchArt}
                title={query.trim() ? `Nothing matches “${query.trim()}”` : 'Nothing in this category'}
                body={
                  query.trim()
                    ? 'Nothing in the catalogue matches that. Try a broader word, or clear the category.'
                    : 'Clear the category to see everything the catalogue holds.'
                }
                actionLabel={filter !== 'all' ? 'Show everything' : undefined}
                onAction={filter !== 'all' ? () => setFilter('all') : undefined}
              />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
                {results.slice(0, visible).map((observance) => (
                  <View key={observance.id} style={{ width: wide ? '48.6%' : '100%' }}>
                    <PublicOccasionCard
                      observance={observance}
                      date={nextOccurrenceOf(observance.dateRule, today)}
                      onPress={() => navigation.navigate('ObservanceDetail', { id: observance.id })}
                    />
                  </View>
                ))}

                {results.length > visible ? (
                  <View style={{ alignItems: 'center', marginTop: theme.spacing.xs }}>
                    <Button
                      label={`Show ${Math.min(PAGE_SIZE, results.length - visible)} more`}
                      variant="secondary"
                      onPress={() => setVisible((current) => Math.min(current + PAGE_SIZE, results.length))}
                    />
                  </View>
                ) : null}
              </View>
            )}
          </Reveal>
        </View>
      </View>
    </Page>
  );
}
