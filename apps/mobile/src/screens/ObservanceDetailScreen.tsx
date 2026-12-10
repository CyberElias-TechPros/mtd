import React from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import { Button } from '../components/Button';
import { StateView } from '../components/StateView';
import { useContent } from '../hooks/useContent';
import {
  categoryLabel,
  nextOccurrenceOf,
  occurrenceInYear,
  unsupportedReason,
} from '../domain/observance';
import { todayISO } from '../domain/occurrence';
import { formatLongDate, formatMediumDate } from '../utils/dates';
import { useAppNavigation } from '../navigation/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ObservanceDetail'>;

/**
 * OBS-08: name, date rule, description, scope, sources and verification status
 * are all on one screen. Trust is not a footnote (docs/01 §6).
 *
 * The date rule is shown as a sentence *and* as the computed date, so a user can
 * check the arithmetic against the rule rather than trusting a number.
 */
export function ObservanceDetailScreen({ route }: Props) {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const { observances, status, ageLabel } = useContent();
  const observance = observances.find((o) => o.id === route.params.id);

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
        <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: theme.spacing.xxs }}>
          <Chip label="Public" variant="public" />
          <Chip
            label={observance.verification === 'verified' ? 'Verified' : 'Provisional'}
            variant={observance.verification === 'verified' ? 'success' : 'warning'}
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
              Suggestions are written per category, not per record, and every one has a no-cost
              option. Nothing here is ranked by what it earns us.
            </Text>
            <Button
              label="Browse ideas"
              variant="secondary"
              onPress={() => navigation.navigate('Ideas')}
            />
          </View>
        </Card>
      </View>

      {/* Trust */}
      <View style={{ rowGap: theme.spacing.xs }}>
        <SectionHeader title="Sources" meta={`${observance.sources.length} RECORDED`} />
        <Card>
          <View style={{ rowGap: theme.spacing.sm }}>
            {observance.sources.map((source) => (
              <View key={source.name} style={{ rowGap: 2 }}>
                <Text variant="titleMd">{source.name}</Text>
                <Text variant="caption" color="textMuted">
                  {source.type} · reviewed {formatMediumDate(source.reviewed)}
                </Text>
              </View>
            ))}
            <Text variant="caption" color="textMuted">
              {observance.verification === 'verified'
                ? 'Verified records have a primary source an editor has checked.'
                : 'Provisional records are dated from a general reference and have not had editorial review. Treat the date as indicative.'}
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
