import React from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Card } from './Card';
import { Chip } from './Chip';
import { DatePill } from './DatePill';
import { formatMediumDate, type ISODate } from '../utils/dates';
import type { Observance } from '../data/mock';
import { reminderLabel, type PersonalDate } from '../domain/personalDate';

/** Source line — provenance is part of the card, not buried in a detail screen. */
export function SourceLine({
  name,
  reviewed,
}: {
  name: string;
  reviewed?: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xxs }}>
      <MaterialIcons name="info-outline" size={14} color={theme.colors.textMuted} />
      <Text variant="caption" color="textMuted" style={{ flexShrink: 1 }}>
        {reviewed ? `Source: ${name} · reviewed ${formatMediumDate(reviewed)}` : `Source: ${name}`}
      </Text>
    </View>
  );
}

export type PublicOccasionCardProps = {
  observance: Observance;
  date: ISODate;
  onPress?: () => void;
};

/**
 * Public half: outline chip, globe icon, explicit verification state.
 * The chip carries a word and an icon so the distinction never relies on colour.
 */
export function PublicOccasionCard({ observance, date, onPress }: PublicOccasionCardProps) {
  const theme = useTheme();

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${observance.name}, ${observance.scope}, ${observance.verification}`}
    >
      <View style={{ rowGap: theme.spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            columnGap: theme.spacing.sm,
          }}
        >
          <Text variant="h3" style={{ flexShrink: 1 }}>
            {observance.name}
          </Text>
          <DatePill date={date} />
        </View>

        <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: theme.spacing.xxs }}>
          <Chip label="Public" variant="public" />
          <Chip
            label={observance.verification === 'verified' ? 'Verified' : 'Provisional'}
            variant={observance.verification === 'verified' ? 'success' : 'warning'}
          />
        </View>

        <Text variant="callout" color="textSecondary" numberOfLines={2}>
          {observance.description}
        </Text>

        <SourceLine name={observance.source.name} reviewed={observance.source.reviewed} />
      </View>
    </Card>
  );
}

export type PersonalDateCardProps = {
  personalDate: PersonalDate;
  date: ISODate;
  onPress?: () => void;
};

/** Personal half: filled chip, person icon, reminder stated in words. */
export function PersonalDateCard({ personalDate, date, onPress }: PersonalDateCardProps) {
  const theme = useTheme();
  const reminder = reminderLabel(personalDate.reminderDaysBefore);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${personalDate.name}, private, ${reminder}`}
    >
      <View style={{ rowGap: theme.spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            columnGap: theme.spacing.sm,
          }}
        >
          <Text variant="h3" style={{ flexShrink: 1 }}>
            {personalDate.name}
          </Text>
          <DatePill date={date} />
        </View>

        <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: theme.spacing.xxs }}>
          <Chip label="Personal" variant="personal" />
          {personalDate.relationship ? <Chip label={personalDate.relationship} variant="neutral" /> : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xxs }}>
          <MaterialIcons
            name={personalDate.reminderDaysBefore === null ? 'notifications-off' : 'notifications-none'}
            size={14}
            color={theme.colors.textMuted}
          />
          <Text variant="caption" color="textMuted">
            {reminder} · stored on this device
          </Text>
        </View>
      </View>
    </Card>
  );
}

export type IntersectionRowProps = {
  personalName: string;
  observanceName: string;
  date: ISODate;
  note: string;
  onPress?: () => void;
};

/**
 * The dual-core band. A personal date meeting an observance is something
 * neither half could produce alone, so it gets its own treatment rather than
 * appearing as two unrelated rows.
 */
export function IntersectionRow({ personalName, observanceName, date, note, onPress }: IntersectionRowProps) {
  const theme = useTheme();

  return (
    <Card onPress={onPress} accessibilityLabel={`${personalName} falls on ${observanceName}. ${note}`}>
      <View style={{ rowGap: theme.spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: theme.spacing.xxs }}>
          <Chip label="Personal" variant="personal" />
          <MaterialIcons name="add" size={14} color={theme.colors.textMuted} />
          <Chip label="Public" variant="public" />
          <DatePill date={date} />
        </View>
        <Text variant="h3">
          {personalName} falls on {observanceName}
        </Text>
        <Text variant="callout" color="textSecondary">
          {note}
        </Text>
      </View>
    </Card>
  );
}
