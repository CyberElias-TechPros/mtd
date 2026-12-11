import { Linking, Pressable, ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import { Button } from '../components/Button';
import { StateView } from '../components/StateView';
import React from 'react';
import { useContent } from '../hooks/useContent';
import { InlineBanner } from '../components/InlineBanner';
import { addDate } from '../data/personalDatesRepository';
import { usePersonalDates } from '../hooks/usePersonalDates';
import type { PersonalDateDraft } from '../domain/personalDate';
import type { Observance } from '../domain/observance';
import { categoryLabel, nextOccurrenceOf, occurrenceInYear, unsupportedReason } from '../domain/observance';
import { todayISO } from '../domain/occurrence';
import { formatLongDate, formatMediumDate } from '../utils/dates';
import { useAppNavigation } from '../navigation/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ObservanceDetail'>;

/**
 * OBS-08: name, date rule, description, scope, sources and review status
 * are all on one screen. Trust is not a footnote (docs/01 §6).
 *
 * The date rule is shown as a sentence *and* as the computed date, so a user can
 * check the arithmetic against the rule rather than trusting a number.
 */
/** The personal category a public observance becomes when you save it. */
function personalCategoryFor(observance: Observance): PersonalDateDraft['category'] {
  switch (observance.category) {
    case 'commemoration':
      return 'memorial';
    case 'religious':
      return 'custom';
    default:
      return 'custom';
  }
}

export function ObservanceDetailScreen({ route }: Props) {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const { observances, status, ageLabel } = useContent();
  const observance = observances.find((o) => o.id === route.params.id);
  const { records } = usePersonalDates();
  const [savedId, setSavedId] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  if (!observance) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
        <StateView
          icon={status === 'ready' ? 'event-busy' : 'hourglass-empty'}
          title={status === 'ready' ? 'That observance is not in this catalogue' : 'Loading the catalogue'}
          body={
            status === 'ready'
              ? 'The catalogue is a seed of 20 countries. This record may belong to a later batch of editorial work.'
              : 'The observance catalogue is still being read from the device.'
          }
          actionLabel="Back to Explore"
          onAction={() => navigation.navigate('Tabs')}
        />
      </View>
    );
  }

  const today = todayISO();
  const year = Number(today.slice(0, 4));
  const next = nextOccurrenceOf(observance.dateRule, today);
  const thisYear = occurrenceInYear(observance.dateRule, year);
  const reason = unsupportedReason(observance.dateRule);

  const alreadySaved = records.some((record) => record.observanceId === observance.id);

  /**
   * "Remember this day" — the join between the two halves of the product.
   *
   * It writes a real personal date (so a reminder fires and it appears in My
   * Dates), keeps the link back to the record it came from, and does nothing at
   * all when the date cannot be computed rather than inventing one.
   */
  const remember = async () => {
    if (!next) return;
    setSaving(true);
    setSaveError(null);
    try {
      const record = await addDate({
        name: observance.name,
        relationship: null,
        category: personalCategoryFor(observance),
        anchor: next,
        rule: 'annual',
        reminderDaysBefore: 1,
        note: null,
        observanceId: observance.id,
      });
      setSavedId(record.id);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'That date could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        padding: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
    >
      <View style={{ rowGap: theme.spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            columnGap: theme.spacing.xs,
            flexWrap: 'wrap',
            rowGap: theme.spacing.xxs,
          }}
        >
          <Chip label="Public" variant="public" />
          <Chip
            label={observance.review === 'reviewed' ? 'Reviewed' : 'Provisional'}
            variant={observance.review === 'reviewed' ? 'success' : 'warning'}
          />
          <Chip label={categoryLabel(observance.category)} variant="neutral" />
        </View>
        <Text variant="h1">{observance.name}</Text>
        <Text variant="callout" color="textSecondary">
          {observance.scope === 'international'
            ? 'International'
            : observance.countries.length > 0
              ? `${observance.scope === 'national' ? 'National' : 'Regional'} · ${observance.countries.join(', ')}`
              : observance.scope}
        </Text>
      </View>

      {/* When it falls */}
      <Card>
        <View style={{ rowGap: theme.spacing.xs }}>
          <Text variant="overline" color="textMuted">
            WHEN IT FALLS
          </Text>
          <Text variant="body">{observance.dateRuleText}</Text>
          {next ? (
            <View style={{ rowGap: 2 }}>
              <Text variant="titleMd">{formatLongDate(next)}</Text>
              <Text variant="caption" color="textMuted">
                Next occurrence · {formatMediumDate(next)}
                {thisYear && thisYear !== next ? ` · ${formatLongDate(thisYear)} has passed` : ''}
              </Text>
            </View>
          ) : (
            <View style={{ rowGap: theme.spacing.xxs }}>
              <Text variant="titleMd" color="textSecondary">
                No computed date
              </Text>
              <Text variant="caption" color="textMuted">
                {reason ??
                  'This rule cannot be computed for the current year, which is a catalogue problem worth reporting.'}
              </Text>
            </View>
          )}
        </View>
      </Card>

      {/* The join: a public day becomes a personal one, with a reminder */}
      <Card tone="lowest">
        <View style={{ rowGap: theme.spacing.sm }}>
          {next ? (
            <>
              <Text variant="titleMd">
                {alreadySaved || savedId ? 'In your dates' : 'Want a reminder for this?'}
              </Text>
              <Text variant="caption" color="textMuted">
                {alreadySaved || savedId
                  ? `Saved with a reminder the day before. It is in My Dates, and it is yours to edit or delete like any other date.`
                  : `Adds it to My Dates with a reminder the day before, from ${formatMediumDate(next)}. Nothing about it leaves this device.`}
              </Text>
              {alreadySaved || savedId ? (
                <Button
                  label="Open My Dates"
                  variant="secondary"
                  onPress={() => navigation.navigate('Tabs')}
                />
              ) : (
                <Button
                  label="Remember this day"
                  icon="add-alert"
                  onPress={() => void remember()}
                  loading={saving}
                />
              )}
            </>
          ) : (
            <Text variant="caption" color="textMuted">
              This one has no computed date yet, so there is nothing to remind you about. Adding it now would
              mean guessing a day.
            </Text>
          )}
          {saveError ? (
            <InlineBanner
              tone="error"
              title="Could not save"
              body={saveError}
              onDismiss={() => setSaveError(null)}
            />
          ) : null}
        </View>
      </Card>

      {/* Why it matters */}
      <View style={{ rowGap: theme.spacing.xs }}>
        <SectionHeader title="What it marks" />
        <Text variant="body" color="textSecondary">
          {observance.description}
        </Text>
      </View>

      {/* What you could do */}
      <View style={{ rowGap: theme.spacing.xs }}>
        <SectionHeader title="Ways to mark it" />
        <Card tone="lowest">
          <View style={{ rowGap: theme.spacing.xs }}>
            <Text variant="caption" color="textMuted">
              Suggestions are written per category, not per record, and every one has a no-cost option.
              Nothing here is ranked by what it earns us.
            </Text>
            <Button label="Browse ideas" variant="secondary" onPress={() => navigation.navigate('Ideas')} />
          </View>
        </Card>
      </View>

      {/* Trust */}
      <View style={{ rowGap: theme.spacing.xs }}>
        <SectionHeader title="Sources" meta={`${observance.sources.length} RECORDED`} />
        <Card>
          <View style={{ rowGap: theme.spacing.sm }}>
            {observance.sources.map((source) => (
              <Pressable
                key={source.name}
                onPress={() => void Linking.openURL(source.url)}
                accessibilityRole="link"
                accessibilityLabel={`Open source: ${source.name}`}
                style={{ rowGap: 2, minHeight: theme.sizing.touchAndroid, justifyContent: 'center' }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 4 }}>
                  <Text variant="titleMd" color="brand">
                    {source.name}
                  </Text>
                  <MaterialIcons name="open-in-new" size={14} color={theme.colors.brand} />
                </View>
                <Text variant="caption" color="textMuted">
                  {source.type} · link checked {formatMediumDate(source.reviewed)}
                </Text>
                <Text variant="mono" color="textMuted" numberOfLines={1}>
                  {source.url.replace('https://', '')}
                </Text>
              </Pressable>
            ))}
            <Text variant="caption" color="textMuted">
              {observance.review === 'reviewed'
                ? 'Reviewed means a person opened the source and checked the date against it. It does not mean the date is universally agreed — several of these days are contested.'
                : 'Provisional means the record exists but its date cannot be computed from what this build carries. The date is a stated gap, not a guess.'}
            </Text>
            {ageLabel ? (
              <Text variant="mono" color="textMuted">
                {ageLabel.toUpperCase()}
              </Text>
            ) : null}
          </View>
        </Card>
      </View>
    </ScrollView>
  );
}
