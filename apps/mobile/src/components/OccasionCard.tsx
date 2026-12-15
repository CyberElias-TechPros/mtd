import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Card } from './Card';
import { Chip } from './Chip';
import { DateBadge } from './DateBadge';
import { DatePill } from './DatePill';
import { formatMediumDate, type ISODate } from '../utils/dates';
import type { Observance } from '../domain/observance';
import { categoryLabel } from '../domain/observance';
import { reminderLabel, type PersonalDate } from '../domain/personalDate';

/** Source line — provenance is part of the card, not buried in a detail screen. */
export function SourceLine({ name, reviewed }: { name: string; reviewed?: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 5 }}>
      <MaterialIcons name="verified" size={13} color={theme.colors.textMuted} />
      <Text variant="caption" color="textMuted" style={{ flexShrink: 1 }}>
        {reviewed ? `${name} · checked ${formatMediumDate(reviewed)}` : name}
      </Text>
    </View>
  );
}

export type PublicOccasionCardProps = {
  observance: Observance;
  /** `null` when the date depends on a calendar this build cannot compute. */
  date: ISODate | null;
  onPress?: () => void;
};

/**
 * Public half: a teal date block, the observance's category as an eyebrow, and
 * provenance at the foot.
 *
 * The date block is the anchor. Every public card now has a fixed left column,
 * which is what turns a list of names into a list of days you can scan.
 */
export function PublicOccasionCard({ observance, date, onPress }: PublicOccasionCardProps) {
  const theme = useTheme();

  return (
    <Card
      onPress={onPress}
      accent={theme.colors.teal}
      accessibilityLabel={`${observance.name}, ${categoryLabel(observance.category)}, ${observance.review}`}
      accessibilityHint="Opens the observance"
      style={{ padding: theme.spacing.md }}
    >
      <View style={{ flexDirection: 'row', columnGap: theme.spacing.md }}>
        <DateBadge date={date} tone="teal" />
        <View style={{ flex: 1, rowGap: 3 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              columnGap: 6,
            }}
          >
            <Text variant="eyebrow" color="teal" style={{ flexShrink: 1 }}>
              {categoryLabel(observance.category).toUpperCase()}
            </Text>
            {date ? <DatePill date={date} tone="tonal" /> : null}
          </View>
          <Text variant="h3" numberOfLines={2}>
            {observance.name}
          </Text>
          <Text variant="caption" color="textMuted" numberOfLines={2}>
            {observance.description}
          </Text>
          {date === null ? (
            <View style={{ flexDirection: 'row', marginTop: 2 }}>
              <Chip label="Date not computed" variant="gold" size="sm" icon="nights-stay" />
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: theme.spacing.sm,
          paddingTop: theme.spacing.xs,
          borderTopWidth: 1,
          borderTopColor: theme.colors.borderSubtle,
          columnGap: theme.spacing.xs,
        }}
      >
        <SourceLine name={observance.sources[0]?.name ?? 'No source recorded'} />
        <MaterialIcons name="chevron-right" size={18} color={theme.colors.textMuted} />
      </View>
    </Card>
  );
}

export type PersonalDateCardProps = {
  personalDate: PersonalDate;
  date: ISODate;
  onPress?: () => void;
};

/** Personal half: a rose date block, a monogram, and the reminder spelled out. */
export function PersonalDateCard({ personalDate, date, onPress }: PersonalDateCardProps) {
  const theme = useTheme();
  const reminder = reminderLabel(personalDate.reminderDaysBefore);
  const initial = personalDate.name.trim().charAt(0).toUpperCase();

  return (
    <Card
      onPress={onPress}
      accent={theme.colors.personalLabel}
      accessibilityLabel={`${personalDate.name}, private, ${reminder}`}
      accessibilityHint="Opens the date for editing"
    >
      <View style={{ flexDirection: 'row', columnGap: theme.spacing.md }}>
        <DateBadge date={date} tone="rose" />
        <View style={{ flex: 1, rowGap: 3 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              columnGap: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, flexShrink: 1 }}>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.roseTint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="labelSm" style={{ color: theme.colors.personalLabel }}>
                  {initial}
                </Text>
              </View>
              <Text variant="eyebrow" color="personalLabel" numberOfLines={1} style={{ flexShrink: 1 }}>
                {(personalDate.relationship || 'PERSONAL').toUpperCase()}
              </Text>
            </View>
            <DatePill date={date} tone="personal" />
          </View>
          <Text variant="h3" numberOfLines={1}>
            {personalDate.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 5 }}>
            <MaterialIcons
              name={personalDate.reminderDaysBefore === null ? 'notifications-off' : 'notifications-active'}
              size={13}
              color={theme.colors.textMuted}
            />
            <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
              {reminder}
            </Text>
          </View>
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
 * The dual-core band: a personal date landing on an observance. Neither half
 * could produce this, so it gets gold and its own composition rather than
 * appearing as two unrelated rows.
 */
export function IntersectionRow({ personalName, observanceName, date, note, onPress }: IntersectionRowProps) {
  const theme = useTheme();

  return (
    <Card
      onPress={onPress}
      accent={theme.colors.gold}
      variant="paper"
      accessibilityLabel={`${personalName} falls on ${observanceName}. ${note}`}
      accessibilityHint="Opens details"
    >
      <View style={{ rowGap: theme.spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, flexWrap: 'wrap' }}>
          <Chip label="Your date" variant="personal" size="sm" />
          <MaterialIcons name="add" size={12} color={theme.colors.textMuted} />
          <Chip label="Public" variant="public" size="sm" />
          <View style={{ flex: 1 }} />
          <DatePill date={date} />
        </View>
        <Text variant="h3">Falls on {observanceName}</Text>
        <Text variant="caption" color="textSecondary">
          {note}
        </Text>
      </View>
    </Card>
  );
}
