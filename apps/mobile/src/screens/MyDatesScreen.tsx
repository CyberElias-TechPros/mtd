import React from 'react';
import { View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { PageHeader, IconButton } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { TextField } from '../components/TextField';
import { ChoiceChips } from '../components/ChoiceChips';
import { Sheet } from '../components/Sheet';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { StateView } from '../components/StateView';
import { Sparkle } from '../components/Sparkle';
import { InlineBanner } from '../components/InlineBanner';
import { SkeletonCard } from '../components/Skeleton';
import { PersonalDateCard } from '../components/OccasionCard';
import { usePersonalDates } from '../hooks/usePersonalDates';
import { useReminders } from '../hooks/useReminders';
import type { RootTabParamList } from '../navigation/types';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { addDate, editDate, removeDate } from '../data/personalDatesRepository';
import {
  CATEGORIES,
  DATE_TEMPLATES,
  NOTE_MAX,
  RELATIONSHIP_MAX,
  REMINDER_LEADS,
  RULES,
  draftFrom,
  reminderLabel,
  validateDraft,
  type PersonalDate,
  type PersonalDateDraft,
} from '../domain/personalDate';
import { daysBetween, nextOccurrence } from '../domain/occurrence';
import { useToday } from '../hooks/useToday';
import { removed, saved } from '../utils/haptics';
import emptyDatesArt from '../../assets/illustrations/empty-dates.jpg';

type SortOrder = 'soonest' | 'name' | 'added';

const SORTS: { value: SortOrder; label: string }[] = [
  { value: 'soonest', label: 'Soonest' },
  { value: 'name', label: 'A–Z' },
  { value: 'added', label: 'Added' },
];

const BLANK: PersonalDateDraft = {
  name: '',
  relationship: '',
  category: 'birthday',
  anchor: '',
  rule: 'annual',
  reminderDaysBefore: 3,
  note: '',
  observanceId: null,
};

/**
 * "Today" is a word, not a number.
 *
 * The card used to read `in 0 days` on the one morning it mattered, and `in 1
 * days` the day before — arithmetic leaking into the most-read sentence on the
 * screen.
 */
function whenLabel(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  if (days < 0) return `${Math.abs(days)} days ago`;
  return `in ${days} days`;
}

/** DD/MM/YYYY, DD.MM.YYYY and YYYY-MM-DD all become ISO. Anything else stays as typed. */
function parseDateInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return '';

  const parts = trimmed
    .split(/[/.\-]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length !== 3) return trimmed;

  const [first, second, third] = parts;
  if (!first || !second || !third) return trimmed;

  if (first.length === 4) return `${first}-${second.padStart(2, '0')}-${third.padStart(2, '0')}`;
  if (third.length === 4) return `${third}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
  return trimmed;
}

/**
 * My Dates — the half of the app that is actually yours.
 *
 * The list is built from records, not from occurrences. That is the fix that
 * matters most on this screen: a `once` date two years away, or the 201st
 * monthly occurrence, used to vanish from the list while still being in the
 * store — invisible and therefore uneditable.
 */
export function MyDatesScreen() {
  const theme = useTheme();
  const { status, error, records } = usePersonalDates();

  const today = useToday();
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PersonalDate | null>(null);
  const [draft, setDraft] = React.useState<PersonalDateDraft>(BLANK);
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const [burst, setBurst] = React.useState(0);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState('');
  const [sort, setSort] = React.useState<SortOrder>('soonest');
  /**
   * Set when the date that was just saved carries a reminder the app cannot
   * deliver — reminders off, permission refused, or a browser. Silence here is
   * the bug: the date is kept, the notification never arrives, and nothing said
   * so.
   */
  const [reminderNotice, setReminderNotice] = React.useState<'off' | 'denied' | 'web' | null>(null);

  const route = useRoute<RouteProp<RootTabParamList, 'MyDates'>>();
  const reminders = useReminders();
  const { wide } = useBreakpoint();

  const rows = React.useMemo(() => {
    return records
      .map((record) => ({ record, date: nextOccurrence(record, today) }))
      .sort((a, b) => {
        if (!a.date && !b.date) return a.record.name.localeCompare(b.record.name);
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
      });
  }, [records, today]);

  const next = rows.find((row) => row.date !== null);

  /**
   * Search and sort, but only once there is something to search. At five dates
   * the list is the search; at fifty it is not, and the screen had no way to
   * find a name except scrolling.
   */
  const canSearch = rows.length >= 6;
  const visible = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? rows.filter(({ record }) =>
          [record.name, record.relationship ?? '', record.note ?? ''].some((field) =>
            field.toLowerCase().includes(needle),
          ),
        )
      : rows;

    if (sort === 'name') return [...matching].sort((a, b) => a.record.name.localeCompare(b.record.name));
    if (sort === 'added')
      return [...matching].sort((a, b) => b.record.createdAt.localeCompare(a.record.createdAt));
    return matching;
  }, [rows, query, sort]);

  const validation = validateDraft(draft, {
    existing: editing ? records.filter((record) => record.id !== editing.id) : records,
  });
  const showErrors = submitted;

  const openAdd = React.useCallback((preset?: Partial<PersonalDateDraft>) => {
    setEditing(null);
    setDraft({ ...BLANK, ...preset, anchor: preset?.anchor ?? '' });
    setSubmitted(false);
    setConfirmRemove(false);
    setSaveError(null);
    setSheetOpen(true);
  }, []);

  const openEdit = React.useCallback((record: PersonalDate) => {
    setEditing(record);
    setDraft(draftFrom(record));
    setSubmitted(false);
    setConfirmRemove(false);
    setSaveError(null);
    setSheetOpen(true);
  }, []);

  /**
   * `mtd://dates?add=…`, and the "add a date" button on Home, arrive here as a
   * timestamp in the route params. Each new value opens the form once; the same
   * value twice does nothing, so returning to the tab does not re-open it.
   */
  const addRequest = route.params?.add;
  const anchorRequest = route.params?.anchor;
  const handledAdd = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (!addRequest || handledAdd.current === addRequest) return;
    handledAdd.current = addRequest;
    openAdd(anchorRequest ? { anchor: anchorRequest } : undefined);
  }, [addRequest, anchorRequest, openAdd]);

  /**
   * Tapping your own date in the calendar opens that date, rather than dropping
   * you on a list to find it again. The record may not have loaded on the first
   * pass, so the effect waits for `records` instead of giving up.
   */
  const editRequest = route.params?.edit;
  const handledEdit = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (!editRequest || handledEdit.current === editRequest.at) return;
    const record = records.find((item) => item.id === editRequest.id);
    if (!record) return;
    handledEdit.current = editRequest.at;
    openEdit(record);
  }, [editRequest, records, openEdit]);

  const close = () => {
    setSheetOpen(false);
    setEditing(null);
  };

  const save = async () => {
    setSubmitted(true);
    if (!validation.valid) return;

    setSaving(true);
    setSaveError(null);
    try {
      if (editing) {
        await editDate(editing.id, draft);
      } else {
        await addDate(draft);
      }
      if (draft.reminderDaysBefore !== null) {
        if (reminders.permission === 'unsupported') setReminderNotice('web');
        else if (reminders.enabled === false) {
          setReminderNotice(reminders.permission === 'denied' ? 'denied' : 'off');
        } else setReminderNotice(null);
      }
      saved();
      setBurst((current) => current + 1);
      close();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'That date could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await removeDate(editing.id);
      removed();
      close();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'That date could not be removed.');
    } finally {
      setSaving(false);
    }
  };

  const parsedAnchor = parseDateInput(draft.anchor);
  const anchorPreview =
    parsedAnchor.length === 10 && !validation.errors.anchor
      ? `${new Date(`${parsedAnchor}T00:00:00Z`).toLocaleDateString('en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        })}`
      : null;

  return (
    <Page aurora="warm">
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 150, start: 0, end: 0, height: 0, zIndex: 20 }}
      >
        <Sparkle burst={burst} size={280} />
      </View>

      <PageHeader
        eyebrow="The personal half"
        title="My dates"
        subtitle="Birthdays, anniversaries, and the days you do not want to forget."
        action={
          <IconButton
            onPress={() => openAdd()}
            label="Add a date"
            tone="solid"
            icon={<MaterialIcons name="add" size={20} color={theme.colors.onBrand} />}
          />
        }
      />

      {error ? (
        <View style={{ marginBottom: theme.spacing.md }}>
          <InlineBanner tone="error" title="Your dates could not be read" body={error} />
        </View>
      ) : null}

      {reminderNotice ? (
        <View style={{ marginBottom: theme.spacing.md }}>
          <InlineBanner
            tone={reminderNotice === 'denied' ? 'error' : 'info'}
            title={
              reminderNotice === 'web'
                ? 'Saved — the reminder needs the phone app'
                : reminderNotice === 'denied'
                  ? 'Saved, but notifications are blocked'
                  : 'Saved — reminders are switched off'
            }
            body={
              reminderNotice === 'web'
                ? 'A browser cannot deliver a notification after the tab closes, so the date is kept and the reminder waits for the Android app.'
                : reminderNotice === 'denied'
                  ? 'Android will not ask again. Allow notifications in system settings, then turn reminders on.'
                  : 'The date is on the calendar. No notification will arrive until you turn reminders on.'
            }
            actionLabel={
              reminderNotice === 'denied' ? 'Open settings' : reminderNotice === 'off' ? 'Turn on' : undefined
            }
            onAction={
              reminderNotice === 'denied'
                ? () => void reminders.openSettings()
                : reminderNotice === 'off'
                  ? () => void reminders.setEnabled(true)
                  : undefined
            }
            onDismiss={() => setReminderNotice(null)}
          />
        </View>
      ) : null}

      {status === 'idle' || status === 'loading' ? (
        <View style={{ rowGap: theme.spacing.sm }}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : rows.length === 0 ? (
        <Reveal index={0}>
          <StateView
            illustration={emptyDatesArt}
            title="Nothing yet"
            body="Add one date and this page starts keeping it for you — on this device, with a reminder you choose."
          />
          <View style={{ rowGap: theme.spacing.xs }}>
            <Text variant="eyebrow" color="textMuted" align="center">
              START WITH
            </Text>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.xs,
                justifyContent: 'center',
              }}
            >
              {DATE_TEMPLATES.map((template) => (
                <Chip
                  key={template.id}
                  label={template.label}
                  variant="outline"
                  onPress={() => openAdd(template.draft)}
                />
              ))}
            </View>
          </View>
        </Reveal>
      ) : (
        <>
          <Reveal index={0}>
            <Card variant="quiet" style={{ marginBottom: theme.spacing.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.md }}>
                <View style={{ flex: 1, rowGap: 1 }}>
                  <Text variant="eyebrow" color="textMuted">
                    {records.length} {records.length === 1 ? 'DATE' : 'DATES'} · NEXT UP
                  </Text>
                  <Text variant="h3" numberOfLines={1}>
                    {next ? next.record.name : 'Nothing upcoming'}
                  </Text>
                  <Text variant="caption" color="textMuted" numberOfLines={1}>
                    {next?.date
                      ? `${whenLabel(daysBetween(today, next.date))} · ${reminderLabel(next.record.reminderDaysBefore)}`
                      : 'All of these are in the past'}
                  </Text>
                </View>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.emberTint,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="auto-awesome" size={22} color={theme.colors.brandStrong} />
                </View>
              </View>
            </Card>
          </Reveal>

          {canSearch ? (
            <Reveal index={1}>
              <View style={{ rowGap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
                <TextField
                  label="Search your dates"
                  value={query}
                  onChangeText={setQuery}
                  placeholder="A name, a relationship, a word from a note"
                  icon="search"
                  returnKeyType="search"
                />
                <SegmentedControl label="Sort your dates" segments={SORTS} value={sort} onChange={setSort} />
              </View>
            </Reveal>
          ) : null}

          <Reveal index={canSearch ? 2 : 1}>
            <SectionHeader
              eyebrow={
                query.trim()
                  ? 'Matching your search'
                  : sort === 'name'
                    ? 'A to Z'
                    : sort === 'added'
                      ? 'Newest first'
                      : 'Soonest first'
              }
              title="Your dates"
              meta={query.trim() ? `${visible.length} OF ${rows.length}` : `${rows.length} STORED`}
              actionLabel="Add"
              onAction={() => openAdd()}
            />
            {visible.length === 0 ? (
              <StateView
                icon="search-off"
                title="No date matches that"
                body={`Nothing here contains “${query.trim()}”. Try a shorter word, or clear the search.`}
                actionLabel="Clear search"
                onAction={() => setQuery('')}
              />
            ) : (
              <View
                style={{
                  flexDirection: wide ? 'row' : 'column',
                  flexWrap: 'wrap',
                  gap: theme.spacing.sm,
                }}
              >
                {visible.map((row) => (
                  <View key={row.record.id} style={{ width: wide ? '48.6%' : '100%' }}>
                    <PersonalDateCard
                      personalDate={row.record}
                      date={row.date ?? row.record.anchor}
                      onPress={() => openEdit(row.record)}
                    />
                  </View>
                ))}
              </View>
            )}
          </Reveal>

          <Reveal index={canSearch ? 3 : 2} style={{ marginTop: theme.spacing.lg }}>
            <Card variant="quiet">
              <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
                <MaterialIcons name="lock-outline" size={18} color={theme.colors.teal} />
                <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
                  These dates live in a database on this device. No account, no sync, no upload — and a copy
                  you can take out from Settings.
                </Text>
              </View>
            </Card>
          </Reveal>

          <View style={{ marginTop: theme.spacing.lg, alignItems: 'center' }}>
            <Button label="Add another date" icon="add" onPress={() => openAdd()} />
          </View>
        </>
      )}

      <Sheet
        visible={sheetOpen}
        onClose={close}
        title={editing ? 'Edit date' : 'Add a date'}
        subtitle={editing ? 'Changes are saved to this device only.' : 'You can change any of this later.'}
        footer={
          <>
            {saveError ? <InlineBanner tone="error" title={saveError} /> : null}
            {editing && confirmRemove ? (
              <View style={{ rowGap: theme.spacing.xs }}>
                <InlineBanner
                  tone="error"
                  title="Remove this date?"
                  body="It disappears from the calendar and its reminder is cancelled. This cannot be undone."
                />
                <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
                  <Button
                    label="Keep it"
                    variant="secondary"
                    onPress={() => setConfirmRemove(false)}
                    fullWidth
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Remove"
                    variant="destructive"
                    loading={saving}
                    onPress={() => void remove()}
                    fullWidth
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : (
              <View style={{ rowGap: theme.spacing.xs }}>
                <Button
                  label={editing ? 'Save changes' : 'Save date'}
                  icon={editing ? 'check' : 'add'}
                  loading={saving}
                  onPress={() => void save()}
                  fullWidth
                />
                {editing ? (
                  <Button
                    label="Remove this date"
                    variant="ghost"
                    icon="delete-outline"
                    onPress={() => setConfirmRemove(true)}
                    fullWidth
                  />
                ) : null}
              </View>
            )}
          </>
        }
      >
        <View style={{ rowGap: theme.spacing.lg }}>
          <TextField
            label="Name"
            value={draft.name}
            onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
            placeholder="Ada's birthday"
            autoFocus={false}
            maxLength={60}
            error={showErrors ? validation.errors.name : undefined}
          />

          <TextField
            label="When"
            value={draft.anchor}
            onChangeText={(value) => setDraft((current) => ({ ...current, anchor: parseDateInput(value) }))}
            placeholder="25/12/1991"
            keyboardType="numbers-and-punctuation"
            mono
            icon="event"
            helper={anchorPreview ?? 'Day, month and year — DD/MM/YYYY or YYYY-MM-DD'}
            error={showErrors ? validation.errors.anchor : undefined}
          />

          <ChoiceChips
            label="Kind of day"
            options={CATEGORIES.map((category) => ({
              value: category.value,
              label: category.label,
              icon: category.icon as React.ComponentProps<typeof MaterialIcons>['name'],
            }))}
            value={draft.category}
            onChange={(category) => setDraft((current) => ({ ...current, category }))}
          />

          <ChoiceChips
            label="Repeats"
            options={RULES.map((rule) => ({ value: rule.value, label: rule.label }))}
            value={draft.rule}
            onChange={(rule) => setDraft((current) => ({ ...current, rule }))}
            helper={RULES.find((rule) => rule.value === draft.rule)?.detail}
          />

          <ChoiceChips
            label="Remind me"
            options={[
              { value: 0, label: 'On the day' },
              ...REMINDER_LEADS.filter((lead) => lead > 0).map((lead) => ({
                value: lead,
                label: `${lead} ${lead === 1 ? 'day' : 'days'} before`,
              })),
              { value: -1, label: 'No reminder' },
            ]}
            value={draft.reminderDaysBefore ?? -1}
            onChange={(lead) =>
              setDraft((current) => ({ ...current, reminderDaysBefore: lead === -1 ? null : lead }))
            }
            helper={
              draft.reminderDaysBefore === null
                ? 'Nothing is scheduled for this date.'
                : reminders.permission === 'unsupported'
                  ? 'Saved with the date. The phone app delivers the notification.'
                  : reminders.enabled === false
                    ? `A notification at 09:00, ${reminderLabel(draft.reminderDaysBefore).toLowerCase()} — once reminders are on.`
                    : `A notification at 09:00, ${reminderLabel(draft.reminderDaysBefore).toLowerCase()}.`
            }
          />

          <TextField
            label="Relationship"
            value={draft.relationship ?? ''}
            onChangeText={(relationship) => setDraft((current) => ({ ...current, relationship }))}
            placeholder="Mother, friend, colleague"
            maxLength={RELATIONSHIP_MAX}
            error={showErrors ? validation.errors.relationship : undefined}
          />

          <TextField
            label="Note"
            value={draft.note ?? ''}
            onChangeText={(note) => setDraft((current) => ({ ...current, note }))}
            placeholder="Allergic to lilies. Prefers a call to a text."
            multiline
            maxLength={NOTE_MAX}
            error={showErrors ? validation.errors.note : undefined}
          />

          {validation.warnings.length > 0 ? (
            <InlineBanner tone="info" title="Worth a look" body={validation.warnings.join(' ')} />
          ) : null}
        </View>
      </Sheet>
    </Page>
  );
}
