import React from 'react';
import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { Tappable } from '../components/Tappable';
import { SectionHeader } from '../components/SectionHeader';
import { StateView } from '../components/StateView';
import { useContent } from '../hooks/useContent';
import { usePersonalDates } from '../hooks/usePersonalDates';
import { categoryLabel, observancesOnDate } from '../domain/observance';
import { occurrencesOn } from '../domain/occurrence';
import { reminderLabel } from '../domain/personalDate';
import { formatLongDate, toISO } from '../utils/dates';
import { useToday } from '../hooks/useToday';
import { useAppNavigation } from '../navigation/types';
import { useBreakpoint } from '../hooks/useBreakpoint';

const MONTH_NAMES = [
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
 * Monday-first, because the rest of the app is en-GB and so is the audience.
 *
 * Two letters, not one: `M T W T F S S` has two Tuesdays and two Saturdays, and
 * a screen reader hears the same letter three times with no way to tell which
 * day a column is.
 */
const WEEK_STARTS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Cell size is measured, not fixed: 44 pt on a normal phone, smaller on a 320 pt one. */
const MAX_CELL = 44;
const GRID_INSET = 8;

type DayEntry = {
  key: string;
  title: string;
  half: 'personal' | 'world';
  meta: string;
  onPress: () => void;
};

/**
 * Calendar — a real month grid.
 *
 * The previous screen was a flat agenda that the documentation described as a
 * "month grid with a day sheet"; neither existed. This is that screen: a grid
 * whose cells carry coloured marks for what falls on them, a selected day, and
 * the day's contents underneath.
 *
 * The grid is drawn from month arithmetic rather than a calendar dependency, so
 * it is identical on every platform and easy to reason about: the first cell is
 * the Monday on or before the 1st, and there are always six rows so the grid
 * never jumps height as you page through months.
 */
export function CalendarScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const { wide } = useBreakpoint();

  const today = useToday();
  const [cursor, setCursor] = React.useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
  }));
  const [selected, setSelected] = React.useState(today);
  const [gridWidth, setGridWidth] = React.useState(0);
  const cellWidth = gridWidth > 0 ? gridWidth / 7 : MAX_CELL;
  const cell = Math.min(MAX_CELL, Math.floor(cellWidth) - 2);
  const cellRow = cell + 8;

  /**
   * The calendar asks the *records* what falls on a day, rather than expanding a
   * 400-day window of occurrences and looking days up in it. The window was the
   * bug: it is fine for a year and then silently stops, so a birthday in month
   * fourteen simply did not appear in the grid. Recurrence is cheap to compute,
   * so it is computed for exactly the days on screen.
   */
  const { records } = usePersonalDates();
  const { observances } = useContent();

  const entriesFor = React.useCallback(
    (date: string): DayEntry[] => [
      ...observancesOnDate(observances, date).map((observance) => ({
        key: `w-${observance.id}-${date}`,
        title: observance.name,
        half: 'world' as const,
        meta: categoryLabel(observance.category),
        onPress: () => navigation.navigate('ObservanceDetail', { id: observance.id }),
      })),
      ...occurrencesOn(records, date).map((record) => ({
        key: `p-${record.id}-${date}`,
        title: record.name,
        half: 'personal' as const,
        meta: [record.relationship, reminderLabel(record.reminderDaysBefore)].filter(Boolean).join(' · '),
        onPress: () => navigation.navigate('MyDates', { edit: { id: record.id, at: Date.now() } }),
      })),
    ],
    [navigation, observances, records],
  );

  const cells = React.useMemo(() => {
    const first = new Date(Date.UTC(cursor.year, cursor.month - 1, 1));
    const leading = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate();
    const out: (string | null)[] = Array.from({ length: leading }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) out.push(toISO(cursor.year, cursor.month, day));
    while (out.length % 7 !== 0) out.push(null);
    while (out.length < 42) out.push(null);
    return out;
  }, [cursor]);

  /** Only the days drawn in the grid are looked up — at most 42 of them. */
  const byDate = React.useMemo(() => {
    const map = new Map<string, DayEntry[]>();
    for (const cell of cells) {
      if (!cell) continue;
      const entries = entriesFor(cell);
      if (entries.length > 0) map.set(cell, entries);
    }
    return map;
  }, [cells, entriesFor]);

  const inMonth = React.useMemo(() => {
    const prefix = `${String(cursor.year).padStart(4, '0')}-${String(cursor.month).padStart(2, '0')}`;
    let mine = 0;
    let theirs = 0;
    for (const [date, entries] of byDate) {
      if (!date.startsWith(prefix)) continue;
      if (entries.some((entry) => entry.half === 'personal')) mine += 1;
      if (entries.some((entry) => entry.half === 'world')) theirs += 1;
    }
    return { mine, theirs };
  }, [byDate, cursor]);

  // The selected day can sit outside the visible month (you can page away from
  // the day you picked), so it is looked up rather than read from the grid.
  const selectedEntries = byDate.get(selected) ?? entriesFor(selected);

  const shift = (delta: number) => {
    setCursor((current) => {
      const next = current.month + delta;
      if (next < 1) return { year: current.year - 1, month: 12 };
      if (next > 12) return { year: current.year + 1, month: 1 };
      return { year: current.year, month: next };
    });
  };

  const jumpToToday = () => {
    setCursor({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
    setSelected(today);
  };

  return (
    <Page aurora="mixed">
      <PageHeader
        eyebrow="Both halves, one grid"
        title="Calendar"
        subtitle="Public observances and your own dates, on the same page."
      />

      {/*
        Wide: the month on the left, the selected day beside it — the "sidebar
        calendar with a detail column" this app was drawn with. Narrow: the same
        two, stacked, because on a phone a column is the whole screen.
      */}
      <View
        style={wide ? { flexDirection: 'row', columnGap: theme.spacing.xl, alignItems: 'flex-start' } : null}
      >
        <View style={wide ? { flex: 1.45, minWidth: 0 } : null}>
          <Reveal index={0}>
            <Card padded={false} style={{ paddingBottom: theme.spacing.sm }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: theme.spacing.md,
                  paddingTop: theme.spacing.md,
                  paddingBottom: theme.spacing.xs,
                }}
              >
                <View style={{ rowGap: 1 }}>
                  <Text variant="h2">
                    {MONTH_NAMES[cursor.month - 1]} {cursor.year}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {inMonth.theirs} public · {inMonth.mine} yours
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
                  <Tappable
                    onPress={jumpToToday}
                    accessibilityLabel="Jump to today"
                    scaleTo={0.92}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: theme.radius.pill,
                      backgroundColor: theme.colors.emberTint,
                    }}
                  >
                    <Text variant="label" style={{ color: theme.colors.brandStrong }}>
                      Today
                    </Text>
                  </Tappable>
                  <MonthButton icon="chevron-left" label="Previous month" onPress={() => shift(-1)} />
                  <MonthButton icon="chevron-right" label="Next month" onPress={() => shift(1)} />
                </View>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  paddingHorizontal: theme.spacing.xs,
                  marginTop: theme.spacing.xs,
                }}
              >
                {WEEK_STARTS.map((label, index) => (
                  <View
                    key={`${label}-${index}`}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <Text variant="eyebrow" color="textMuted">
                      {label}
                    </Text>
                  </View>
                ))}
              </View>

              <View
                style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: GRID_INSET }}
                onLayout={(event) => setGridWidth(event.nativeEvent.layout.width - GRID_INSET * 2)}
              >
                {cells.map((iso, index) => {
                  if (!iso)
                    return <View key={`blank-${index}`} style={{ width: `${100 / 7}%`, height: cellRow }} />;

                  const entries = byDate.get(iso) ?? [];
                  const hasMine = entries.some((entry) => entry.half === 'personal');
                  const hasTheirs = entries.some((entry) => entry.half === 'world');
                  const isToday = iso === today;
                  const isSelected = iso === selected;
                  const day = Number(iso.slice(8, 10));

                  return (
                    <View
                      key={iso}
                      style={{
                        width: `${100 / 7}%`,
                        height: cellRow,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Tappable
                        onPress={() => setSelected(iso)}
                        scaleTo={0.9}
                        accessibilityLabel={`${formatLongDate(iso)}${entries.length > 0 ? `, ${entries.length} events` : ''}`}
                        accessibilityState={{ selected: isSelected }}
                        style={{
                          width: cell,
                          height: cell,
                          borderRadius: theme.radius.pill,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isSelected
                            ? theme.colors.brand
                            : isToday
                              ? theme.colors.emberTint
                              : 'transparent',
                          borderWidth: isToday && !isSelected ? 1 : 0,
                          borderColor: theme.colors.brand,
                        }}
                      >
                        <Text
                          variant="label"
                          style={{
                            color: isSelected
                              ? theme.colors.onBrand
                              : isToday
                                ? theme.colors.brandStrong
                                : theme.colors.textPrimary,
                            fontSize: 14,
                          }}
                        >
                          {day}
                        </Text>
                        <View style={{ flexDirection: 'row', columnGap: 2, height: 5, marginTop: 1 }}>
                          {hasTheirs ? (
                            <View
                              style={{
                                width: 4,
                                height: 4,
                                borderRadius: 2,
                                backgroundColor: isSelected ? theme.colors.onBrand : theme.colors.teal,
                              }}
                            />
                          ) : null}
                          {hasMine ? (
                            <View
                              style={{
                                width: 4,
                                height: 4,
                                borderRadius: 2,
                                backgroundColor: isSelected
                                  ? theme.colors.onBrand
                                  : theme.colors.personalLabel,
                              }}
                            />
                          ) : null}
                        </View>
                      </Tappable>
                    </View>
                  );
                })}
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                  paddingTop: theme.spacing.xs,
                }}
              >
                <Legend colour={theme.colors.teal} label="Public" />
                <Legend colour={theme.colors.personalLabel} label="Yours" />
              </View>
            </Card>
          </Reveal>
        </View>

        <View style={wide ? { flex: 1, minWidth: 0 } : null}>
          <Reveal index={1} style={{ marginTop: wide ? 0 : theme.spacing.xl }}>
            <SectionHeader
              title={`${Number(selected.slice(8, 10))} ${MONTH_NAMES[Number(selected.slice(5, 7)) - 1]}`}
              eyebrow={`${(formatLongDate(selected).split(',')[0] ?? '').toUpperCase()} ${selected.slice(0, 4)}`}
              meta={`${selectedEntries.length} ${selectedEntries.length === 1 ? 'ENTRY' : 'ENTRIES'}`}
            />

            {selectedEntries.length === 0 ? (
              <StateView
                icon="event-available"
                title="Nothing on this day"
                body="No public observance and no date of your own. Quiet days are allowed."
                actionLabel="Add a date here"
                onAction={() => navigation.navigate('MyDates', { add: Date.now(), anchor: selected })}
              />
            ) : (
              <View style={{ rowGap: theme.spacing.xs }}>
                {selectedEntries.map((entry) => (
                  <Card
                    key={entry.key}
                    onPress={entry.onPress}
                    accent={entry.half === 'personal' ? theme.colors.personalLabel : theme.colors.teal}
                    accessibilityLabel={`${entry.title}, ${entry.half === 'personal' ? 'yours' : 'public'}`}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
                      <View style={{ flex: 1, rowGap: 2 }}>
                        <Text variant="h3" numberOfLines={2}>
                          {entry.title}
                        </Text>
                        <Text variant="caption" color="textMuted" numberOfLines={1}>
                          {entry.meta}
                        </Text>
                      </View>
                      <Chip
                        label={entry.half === 'personal' ? 'Yours' : 'Public'}
                        variant={entry.half === 'personal' ? 'personal' : 'public'}
                        size="sm"
                      />
                    </View>
                  </Card>
                ))}
              </View>
            )}
          </Reveal>

          <Reveal index={2} style={{ marginTop: theme.spacing.xl }}>
            <Card variant="quiet">
              <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
                <MaterialIcons name="nights-stay" size={18} color={theme.colors.gold} />
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color="textSecondary">
                    Dates that follow a lunar calendar are counted from the last reviewed date, never guessed
                    on the grid.
                  </Text>
                </View>
              </View>
            </Card>
          </Reveal>
        </View>
      </View>
    </Page>
  );
}

function MonthButton({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Tappable
      onPress={onPress}
      accessibilityLabel={label}
      scaleTo={0.9}
      hitSlop={8}
      style={{
        width: 34,
        height: 34,
        borderRadius: theme.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceSunken,
      }}
    >
      <MaterialIcons name={icon} size={20} color={theme.colors.textSecondary} />
    </Tappable>
  );
}

function Legend({ colour, label }: { colour: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 4 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colour }} />
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}
