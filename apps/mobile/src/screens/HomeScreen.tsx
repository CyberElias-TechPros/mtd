import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import {
  IntersectionRow,
  PersonalDateCard,
  PublicOccasionCard,
} from '../components/OccasionCard';
import {
  ideas,
  intersections,
  observancesOn,
  upcomingObservances,
  upcomingPersonalDates,
} from '../data/mock';
import { formatLongDate, todayISO } from '../utils/dates';
import { useAppNavigation } from '../navigation/types';

/**
 * Home is the merge point for both halves (docs/06 §4):
 *   1. Today in the world
 *   2. Coming up for you
 *   3. Where they intersect
 */
export function HomeScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const insets = useSafeAreaInsets();
  const today = new Date();
  const todayIso = todayISO(today);

  const todays = observancesOn(today.getMonth() + 1, today.getDate());
  const upcomingPublic = upcomingObservances(3);
  const personal = upcomingPersonalDates(3);
  const overlaps = intersections();
  const idea = ideas[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingBottom: theme.spacing.giant,
        paddingHorizontal: theme.spacing.md,
        rowGap: theme.spacing.xl,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          columnGap: theme.spacing.sm,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Text variant="overline" color="textMuted">
            {formatLongDate(todayIso)}
          </Text>
          <Text variant="h1" style={{ marginTop: theme.spacing.xxs }}>
            Mark The Date
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('Settings')}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={12}
          style={{ padding: theme.spacing.xs }}
        >
          <Ionicons name="settings-outline" size={24} color={theme.colors.textSecondary} />
        </Pressable>
      </View>

      {/* Prototype honesty: sample data must never look like verified coverage */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: theme.spacing.xs,
          backgroundColor: theme.colors.surfaceSunken,
          borderRadius: theme.radius.xs,
          padding: theme.spacing.sm,
        }}
      >
        <Ionicons name="flask-outline" size={16} color={theme.colors.textMuted} />
        <Text variant="caption" color="textMuted" style={{ flexShrink: 1 }}>
          Sample content for development. Not a verified catalogue.
        </Text>
      </View>

      {/* Band 1 — today in the world */}
      <View>
        <SectionHeader title="Today in the world" actionLabel="See all" onAction={() => navigation.navigate('Explore')} />
        {todays.length > 0 ? (
          <View style={{ rowGap: theme.spacing.sm }}>
            {todays.map((o) => (
              <PublicOccasionCard
                key={o.id}
                observance={o}
                date={todayIso}
                onPress={() => navigation.navigate('ObservanceDetail', { id: o.id })}
              />
            ))}
          </View>
        ) : (
          <Card>
            <Text variant="callout" color="textSecondary">
              Nothing in the sample set falls on today. The full catalogue is larger than this
              development sample.
            </Text>
          </Card>
        )}
      </View>

      {/* Band 2 — coming up for you */}
      <View>
        <SectionHeader title="Coming up for you" actionLabel="My Dates" onAction={() => navigation.navigate('MyDates')} />
        {personal.length > 0 ? (
          <View style={{ rowGap: theme.spacing.sm }}>
            {personal.map((p) => (
              <PersonalDateCard key={p.id} personalDate={p} date={p.date} />
            ))}
          </View>
        ) : (
          <Card>
            <Text variant="callout" color="textSecondary">
              No personal dates yet. Add a birthday or anniversary and it stays on this device.
            </Text>
          </Card>
        )}
      </View>

      {/* Band 3 — where they intersect */}
      {overlaps.length > 0 ? (
        <View>
          <SectionHeader title="Where they meet" />
          <View style={{ rowGap: theme.spacing.sm }}>
            {overlaps.map((o) => (
              <IntersectionRow
                key={o.personal.id + o.observance.id}
                personalName={o.personal.name}
                observanceName={o.observance.name}
                date={o.personal.date}
                note={`${o.observance.name} is a public holiday in ${o.observance.scope.toLowerCase()}. Plan the personal occasion around the closures.`}
              />
            ))}
          </View>
        </View>
      ) : null}

      {/* Ideas teaser */}
      <View>
        <SectionHeader title="One thing you could do" actionLabel="More ideas" onAction={() => navigation.navigate('Ideas')} />
        <Card>
          <View style={{ rowGap: theme.spacing.xs }}>
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap' }}>
              <Chip label={idea.budget ?? 'Any budget'} variant="accent-ink" />
              <Chip label={`${idea.effort} effort`} variant="neutral" />
            </View>
            <Text variant="h3">{idea.title}</Text>
            <Text variant="callout" color="textSecondary">
              {idea.detail}
            </Text>
          </View>
        </Card>
      </View>

      <Text variant="caption" color="textMuted">
        Next: {upcomingPublic.length} upcoming observances in the sample set. Coverage grows only as
        records are reviewed.
      </Text>
    </ScrollView>
  );
}
