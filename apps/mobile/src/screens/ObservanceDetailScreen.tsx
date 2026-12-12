import React from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { Reveal } from '../components/Reveal';
import { Tappable } from '../components/Tappable';
import { SectionHeader } from '../components/SectionHeader';
import { StateView } from '../components/StateView';
import { InlineBanner } from '../components/InlineBanner';
import { DateBadge } from '../components/DateBadge';
import { useContent } from '../hooks/useContent';
import { usePersonalDates } from '../hooks/usePersonalDates';
import { addDate } from '../data/personalDatesRepository';
import type { PersonalDateDraft } from '../domain/personalDate';
import type { Observance } from '../domain/observance';
import { categoryLabel, nextOccurrenceOf, occurrenceInYear, unsupportedReason } from '../domain/observance';
import { useToday } from '../hooks/useToday';
import { formatLongDate, formatMediumDate } from '../utils/dates';
import { stops } from '../utils/gradient';
import { useAppNavigation } from '../navigation/types';
import type { RootStackParamList } from '../navigation/types';
import { shareLink, type ShareOutcome } from '../platform/share';
import { SITE_URL } from '../constants/links';

type Props = NativeStackScreenProps<RootStackParamList, 'ObservanceDetail'>;

/** The personal category a public observance becomes when you save it. */
function personalCategoryFor(observance: Observance): PersonalDateDraft['category'] {
  switch (observance.category) {
    case 'commemoration':
      return 'memorial';
    default:
      return 'custom';
  }
}

/**
 * The observance, as a page of the almanac.
 *
 * It opens on a dark cover of its own — the one place outside Home where the
 * espresso gradient is used, because an observance is the app's other subject
 * and deserves the same weight. Below that: when it falls, the join into your
 * own dates, what it marks, and the sources, in that order.
 *
 * Trust is not a footnote here: the date rule is stated as a sentence beside
 * the computed date so the arithmetic can be checked, and each source is a
 * tappable link with the day it was last checked.
 */
export function ObservanceDetailScreen({ route }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();
  const today = useToday();
  const { observances, status, ageLabel } = useContent();
  const observance = observances.find((o) => o.id === route.params.id);
  const { records } = usePersonalDates();
  const [savedId, setSavedId] = React.useState<string | null>(null);
  const [shared, setShared] = React.useState<ShareOutcome | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  if (!observance) {
    return (
      <Page aurora="none">
        <StateView
          icon={status === 'ready' ? 'event-busy' : 'hourglass-empty'}
          title={status === 'ready' ? 'Not in this catalogue' : 'Loading the catalogue'}
          body={
            status === 'ready'
              ? 'The catalogue is a seed of 20 countries. This record may belong to a later batch of editorial work.'
              : 'The observance catalogue is still being read from the device.'
          }
          actionLabel="Back to Explore"
          onAction={() => navigation.navigate('Tabs', { screen: 'Explore' })}
        />
      </Page>
    );
  }

  const year = Number(today.slice(0, 4));
  const next = nextOccurrenceOf(observance.dateRule, today);
  const thisYear = occurrenceInYear(observance.dateRule, year);
  const reason = unsupportedReason(observance.dateRule);
  const alreadySaved = records.some((record) => record.observanceId === observance.id);

  /**
   * "Remember this day" — the join between the two halves of the product.
   * It writes a real personal date, keeps the link back to the record, and does
   * nothing at all when the date cannot be computed rather than inventing one.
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

  const scopeLine =
    observance.scope === 'international'
      ? 'International'
      : observance.countries.length > 0
        ? `${observance.scope === 'national' ? 'National' : 'Regional'} · ${observance.countries.join(', ')}`
        : observance.scope;

  return (
    <Page aurora="none" contentStyle={{ paddingHorizontal: 0, paddingTop: insets.top + theme.spacing.xs }}>
      {/* Cover */}
      <View style={{ paddingHorizontal: theme.spacing.pageMargin }}>
        <View style={{ borderRadius: theme.radius.xl, overflow: 'hidden', ...theme.shadows.hero }}>
          <LinearGradient
            colors={stops(theme.gradients.hero)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: theme.spacing.lg, paddingTop: theme.spacing.md }}
          >
            <Svg
              width={220}
              height={240}
              viewBox="0 0 220 240"
              style={{ position: 'absolute', top: -24, right: -56, opacity: 0.45 }}
              pointerEvents="none"
            >
              <Path
                d="M40 240 V110 a70 70 0 0 1 140 0 V240"
                stroke={theme.colors.heroInk}
                strokeOpacity={0.25}
                strokeWidth={1}
                fill="none"
              />
              <Circle cx={110} cy={40} r={3} fill={theme.colors.gold} fillOpacity={0.9} />
              <Path
                d="M110 44 v196"
                stroke={theme.colors.heroInk}
                strokeOpacity={0.1}
                strokeDasharray="2 6"
              />
            </Svg>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Tappable
                onPress={() => navigation.goBack()}
                accessibilityLabel="Back"
                scaleTo={0.9}
                hitSlop={10}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: theme.radius.pill,
                  backgroundColor: 'rgba(251,241,233,0.14)',
                  borderWidth: 1,
                  borderColor: 'rgba(251,241,233,0.24)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="arrow-back" size={18} color={theme.colors.heroInk} />
              </Tappable>
              <View style={{ flexDirection: 'row', columnGap: 5 }}>
                <Chip label={categoryLabel(observance.category)} variant="glass" size="sm" />
                <Chip
                  label={observance.review === 'reviewed' ? 'Reviewed' : 'Provisional'}
                  variant="glass"
                  size="sm"
                  icon={observance.review === 'reviewed' ? 'verified' : 'error-outline'}
                />
              </View>
            </View>

            <Text variant="h1" style={{ color: theme.colors.heroInk, marginTop: theme.spacing.lg }}>
              {observance.name}
            </Text>
            <Text variant="eyebrow" style={{ color: theme.colors.heroMuted, marginTop: theme.spacing.xxs }}>
              {scopeLine.toUpperCase()}
            </Text>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: theme.spacing.sm,
                marginTop: theme.spacing.md,
                paddingTop: theme.spacing.md,
                borderTopWidth: 1,
                borderTopColor: theme.colors.heroHairline,
              }}
            >
              <View style={{ flex: 1, rowGap: 1 }}>
                <Text variant="eyebrow" style={{ color: theme.colors.heroMuted }}>
                  {next ? 'NEXT OCCURRENCE' : 'DATE RULE'}
                </Text>
                <Text variant="h3" style={{ color: theme.colors.heroInk }} numberOfLines={2}>
                  {next ? formatLongDate(next) : observance.dateRuleText}
                </Text>
              </View>
              {next ? (
                <Tappable
                  onPress={() => void remember()}
                  disabled={alreadySaved || savedId !== null || saving}
                  accessibilityLabel={alreadySaved || savedId ? 'Already in your dates' : 'Remember this day'}
                  scaleTo={0.94}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: theme.radius.pill,
                    backgroundColor: 'rgba(251,241,233,0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(251,241,233,0.3)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons
                    name={alreadySaved || savedId ? 'check' : 'notifications-active'}
                    size={22}
                    color={theme.colors.heroInk}
                  />
                </Tappable>
              ) : null}
            </View>
          </LinearGradient>
        </View>
      </View>

      <View style={{ paddingHorizontal: theme.spacing.pageMargin, paddingTop: theme.spacing.xl }}>
        <Reveal index={0}>
          <SectionHeader title="When it falls" eyebrow="The rule, not just the date" />
          <Card>
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.md }}>
              <DateBadge date={next} tone={next ? 'teal' : 'gold'} placeholder="?" />
              <View style={{ flex: 1, rowGap: 3 }}>
                <Text variant="titleMd">{observance.dateRuleText}</Text>
                {next ? (
                  <Text variant="caption" color="textMuted">
                    {formatMediumDate(next)}
                    {thisYear && thisYear !== next
                      ? ` · this year's fell on ${formatMediumDate(thisYear)}`
                      : ''}
                  </Text>
                ) : (
                  <Text variant="caption" color="textMuted">
                    {reason ??
                      'This rule cannot be computed for the current year, which is a catalogue problem worth reporting.'}
                  </Text>
                )}
              </View>
            </View>
          </Card>
        </Reveal>

        <Reveal index={1} style={{ marginTop: theme.spacing.xl }}>
          <SectionHeader title="Keep it, if it matters" eyebrow="Join the halves" />
          <Card accent={theme.colors.ember}>
            <View style={{ rowGap: theme.spacing.sm }}>
              {next ? (
                <>
                  <Text variant="h3">
                    {alreadySaved || savedId ? 'In your dates' : 'Want a reminder for this?'}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {alreadySaved || savedId
                      ? 'Saved with a reminder the day before. It is in your dates, yours to edit or delete like any other.'
                      : `Adds it to your dates with a reminder the day before, from ${formatMediumDate(next)}. Nothing about it leaves this device.`}
                  </Text>
                  {alreadySaved || savedId ? (
                    <Button
                      label="Open my dates"
                      variant="secondary"
                      onPress={() => navigation.navigate('Tabs', { screen: 'MyDates' })}
                    />
                  ) : (
                    <Button
                      label="Remember this day"
                      icon="add-alert"
                      onPress={() => void remember()}
                      loading={saving}
                    />
                  )}
                  <Button
                    label={
                      shared === 'copied' ? 'Link copied' : shared === 'shared' ? 'Shared' : 'Share this day'
                    }
                    icon={shared ? 'check' : 'ios-share'}
                    variant="ghost"
                    onPress={() => {
                      void shareLink({
                        title: observance.name,
                        text: `${observance.name}${next ? ` — ${formatMediumDate(next)}` : ''}`,
                        url: `${SITE_URL}/observance/${observance.id}`,
                      }).then(setShared);
                    }}
                  />
                  {shared === 'unavailable' ? (
                    <Text variant="caption" color="textMuted">
                      This browser would not share or copy. The link is {SITE_URL}/observance/
                      {observance.id}.
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text variant="caption" color="textMuted">
                  This one has no computed date yet, so there is nothing to remind you about. Adding it now
                  would mean guessing a day.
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
        </Reveal>

        <Reveal index={2} style={{ marginTop: theme.spacing.xl }}>
          <SectionHeader title="What it marks" />
          <Text variant="bodyLg" color="textSecondary">
            {observance.description}
          </Text>
        </Reveal>

        <Reveal index={3} style={{ marginTop: theme.spacing.xl }}>
          <SectionHeader title="Ways to mark it" eyebrow="Every one has a free option" />
          <Card variant="quiet">
            <View style={{ rowGap: theme.spacing.sm }}>
              <Text variant="caption" color="textMuted">
                Suggestions are written per category, not per record. Nothing here is ranked by what it earns
                us, because it earns us nothing.
              </Text>
              <Button label="Browse ideas" variant="secondary" onPress={() => navigation.navigate('Ideas')} />
            </View>
          </Card>
        </Reveal>

        <Reveal index={4} style={{ marginTop: theme.spacing.xl }}>
          <SectionHeader title="Sources" eyebrow="Open them" meta={`${observance.sources.length} RECORDED`} />
          <Card>
            <View style={{ rowGap: theme.spacing.xs }}>
              {observance.sources.map((source, index) => (
                <View key={source.name}>
                  {index > 0 ? (
                    <View
                      style={{
                        height: 1,
                        backgroundColor: theme.colors.borderSubtle,
                        marginBottom: theme.spacing.xs,
                      }}
                    />
                  ) : null}
                  <Tappable
                    onPress={() => void Linking.openURL(source.url)}
                    accessibilityRole="link"
                    accessibilityLabel={`Open source: ${source.name}`}
                    scaleTo={0.99}
                    style={{ rowGap: 2, minHeight: theme.sizing.rowCompact, justifyContent: 'center' }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 4 }}>
                      <Text variant="titleMd" color="brandStrong">
                        {source.name}
                      </Text>
                      <MaterialIcons name="open-in-new" size={13} color={theme.colors.brandStrong} />
                    </View>
                    <Text variant="caption" color="textMuted">
                      {source.type} · link checked {formatMediumDate(source.reviewed)}
                    </Text>
                  </Tappable>
                </View>
              ))}

              <Text variant="caption" color="textMuted" style={{ marginTop: theme.spacing.xs }}>
                {observance.review === 'reviewed'
                  ? 'Reviewed means a person opened the source and checked the date against it. It does not mean the date is universally agreed — several of these days are contested.'
                  : 'Provisional means the record exists but its date cannot be computed from what this build carries. The date is a stated gap, not a guess.'}
              </Text>
              {ageLabel ? (
                <Text variant="mono" color="textDisabled">
                  {ageLabel.toUpperCase()}
                </Text>
              ) : null}
            </View>
          </Card>
        </Reveal>
      </View>
    </Page>
  );
}
