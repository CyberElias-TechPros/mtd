import React from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import { Button } from '../components/Button';
import { ideas, observances } from '../data/mock';
import { formatLongDate } from '../utils/dates';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ObservanceDetail'>;

/**
 * OBS-08: name, date rule, description, scope, sources and verification status
 * are all on this screen. Trust is not a footnote (docs/01 §6).
 */
export function ObservanceDetailScreen({ route }: Props) {
  const theme = useTheme();
  const observance = observances.find((o) => o.id === route.params.id);

  if (!observance) {
    return (
      <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.canvas }}>
        <Text variant="h3">That observance is not in the sample set.</Text>
        <Text variant="callout" color="textSecondary" style={{ marginTop: theme.spacing.xs }}>
          The sample catalogue is five records. The real one is served from the backend once the
          editorial pipeline exists.
        </Text>
      </View>
    );
  }

  const date = `${observance.month}-${String(observance.day).padStart(2, '0')}`;
  const thisYear = new Date().getFullYear();
  const iso = `${thisYear}-${String(observance.month).padStart(2, '0')}-${String(observance.day).padStart(2, '0')}`;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        padding: theme.spacing.md,
        paddingBottom: theme.spacing.giant,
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
          <Chip label={observance.category.replace('-', ' ')} variant="neutral" />
        </View>
        <Text variant="h1">{observance.name}</Text>
        <Text variant="callout" color="textSecondary" style={{ fontVariant: ['tabular-nums'] }}>
          {formatLongDate(iso)} · {date.split('-')[0]}/{date.split('-')[1]}
        </Text>
      </View>

      <View>
        <SectionHeader title="What it is" />
        <Text variant="bodyLg" color="textSecondary">
          {observance.description}
        </Text>
      </View>

      <View>
        <SectionHeader title="Date and scope" />
        <Card>
          <View style={{ rowGap: theme.spacing.xs }}>
            <Text variant="callout">
              <Text variant="callout" color="textMuted">
                Date rule ·{' '}
              </Text>
              {observance.dateRule}
            </Text>
            <Text variant="callout">
              <Text variant="callout" color="textMuted">
                Observed in ·{' '}
              </Text>
              {observance.scope}
            </Text>
          </View>
        </Card>
      </View>

      <View>
        <SectionHeader title="Source" />
        <Card>
          <View style={{ rowGap: theme.spacing.xxs }}>
            <Text variant="body">{observance.source.name}</Text>
            <Text variant="caption" color="textMuted">
              {observance.source.type}
            </Text>
            <Text variant="caption" color="textMuted" style={{ fontVariant: ['tabular-nums'] }}>
              Last reviewed {observance.source.reviewed}
            </Text>
          </View>
        </Card>
        {observance.verification === 'provisional' ? (
          <Card style={{ marginTop: theme.spacing.sm }}>
            <Text variant="callout" color="textSecondary">
              Provisional: the date is not yet confirmed against a primary source. Treat it as
              likely, not certain, and report anything that looks wrong.
            </Text>
          </Card>
        ) : null}
      </View>

      <View>
        <SectionHeader title="Ways to mark it" />
        <View style={{ rowGap: theme.spacing.sm }}>
          {ideas.slice(0, 2).map((idea) => (
            <Card key={idea.id}>
              <View style={{ rowGap: theme.spacing.xxs }}>
                <Text variant="h3">{idea.title}</Text>
                <Text variant="callout" color="textSecondary">
                  {idea.detail}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      </View>

      <Button label="Report incorrect information" variant="secondary" onPress={() => {}} fullWidth />
    </ScrollView>
  );
}
