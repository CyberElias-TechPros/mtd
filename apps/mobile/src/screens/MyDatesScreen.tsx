import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { TextField } from '../components/TextField';
import { ChoiceChips } from '../components/ChoiceChips';
import { StateView } from '../components/StateView';
import { PersonalDateCardSkeleton } from '../components/Skeleton';
import { PersonalDateCard } from '../components/OccasionCard';
import { useUpcomingPersonalDates } from '../hooks/usePersonalDates';
import { addDate, editDate, load as reload, removeDate } from '../data/personalDatesRepository';
import {
  CATEGORIES,
  DATE_TEMPLATES,
  REMINDER_LEADS,
  RULES,
  draftFrom,
  validateDraft,
  type PersonalDate,
  type PersonalDateDraft,
} from '../domain/personalDate';
import { formatLongDate } from '../utils/dates';
import { isISODate } from '../domain/occurrence';

const RELATIONSHIP_HINTS = ['Family', 'Friend', 'Work', 'Church', 'Community'];

type Form = {
  name: string;
  anchor: string;
  category: PersonalDateDraft['category'];
  relationship: string;
  rule: PersonalDateDraft['rule'];
  reminderDaysBefore: number | null;
  note: string;
};

const EMPTY_FORM: Form = {
  name: '',
  anchor: '',
  category: 'birthday',
  relationship: '',
  rule: 'annual',
  reminderDaysBefore: 7,
  note: '',
};

const REMINDER_CHOICES: { value: number | null; label: string }[] = [
  { value: null, label: 'Off' },
  ...REMINDER_LEADS.map((days) => ({
    value: days,
    label: days === 0 ? 'On the day' : `${days} day${days === 1 ? '' : 's'}`,
  })),
];

/**
 * A template sets the *shape* of a date — category, rule, lead time — and never
 * a name or an anchor. Everything it leaves out stays empty for the user.
 */
function pickDraftFields(draft?: Partial<PersonalDateDraft>): Partial<Form> {
  if (!draft) return {};
  return {
    ...(draft.category ? { category: draft.category } : {}),
    ...(draft.rule ? { rule: draft.rule } : {}),
    ...(draft.reminderDaysBefore !== undefined ? { reminderDaysBefore: draft.reminderDaysBefore } : {}),
  } as Partial<Form>;
}

function formToDraft(form: Form): PersonalDateDraft {
  return {
    name: form.name,
    anchor: form.anchor.trim(),
    category: form.category,
    relationship: form.relationship.trim() || null,
    rule: form.rule,
    reminderDaysBefore: form.reminderDaysBefore,
    note: form.note.trim() || null,
  };
}

function formFromRecord(record: PersonalDate): Form {
  const draft = draftFrom(record);
  return {
    name: draft.name,
    anchor: draft.anchor,
    category: draft.category,
    relationship: draft.relationship ?? '',
    rule: draft.rule,
    reminderDaysBefore: draft.reminderDaysBefore,
    note: draft.note ?? '',
  };
}

/**
 * My Dates — the personal half, now backed by the store.
 *
 * What the scaffold faked is now real: dates persist (SQLite on device,
 * localStorage in the web preview), recurrence is computed from a rule, and the
 * list is sorted by the next occurrence rather than by name or insertion order.
 * The empty, loading, and error states are reachable rather than theoretical.
 */
export function MyDatesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { status, error, occurrences } = useUpcomingPersonalDates({ horizonDays: 366, limit: 200 });

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PersonalDate | null>(null);
  const [form, setForm] = React.useState<Form>(EMPTY_FORM);
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = React.useState(false);

  const draft = formToDraft(form);
  const existing = occurrences.map((o) => o.record).filter((r) => r.id !== editing?.id);
  const validation = validateDraft(draft, { existing });
  const showErrors = submitted;

  const openAdd = (template?: Partial<PersonalDateDraft>) => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, ...pickDraftFields(template) });
    setSubmitted(false);
    setSaveError(null);
    setConfirmRemove(false);
    setSheetOpen(true);
  };

  const openEdit = (record: PersonalDate) => {
    setEditing(record);
    setForm(formFromRecord(record));
    setSubmitted(false);
    setSaveError(null);
    setConfirmRemove(false);
    setSheetOpen(true);
  };

  const close = () => {
    setSheetOpen(false);
    setConfirmRemove(false);
  };

  const save = async () => {
    setSubmitted(true);
    if (!validation.valid) return;
    setSaving(true);
    setSaveError(null);
    try {
      if (editing) await editDate(editing.id, draft);
      else await addDate(draft);
      close();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'That date could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);
    try {
      await removeDate(editing.id);
      close();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'That date could not be removed.');
    } finally {
      setSaving(false);
    }
  };

  const anchorIsValid = isISODate(draft.anchor);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h1">My Dates</Text>
        <Text variant="callout" color="textMuted">
          Private by default, stored on this device, never in public search.
        </Text>
      </View>

      {status === 'loading' || status === 'idle' ? (
        <View style={{ rowGap: theme.spacing.sm }} accessibilityLabel="Loading your dates">
          <PersonalDateCardSkeleton />
          <PersonalDateCardSkeleton />
          <PersonalDateCardSkeleton />
        </View>
      ) : status === 'error' ? (
        <StateView
          icon="storage"
          tone="error"
          title="Your dates couldn't be opened"
          body="Nothing has been lost. The local database refused to open, which usually means it is being read by another copy of the app."
          actionLabel="Try again"
          onAction={() => void reload()}
          detail={error ?? undefined}
        />
      ) : occurrences.length === 0 ? (
        <>
          <StateView
            icon="favorite-border"
            title="No dates yet"
            body="Add a birthday, an anniversary, or a day you want to remember. It stays on this device."
            actionLabel="Add your first date"
            onAction={() => openAdd()}
          />
          <View style={{ rowGap: theme.spacing.xs }}>
            <Text variant="overline" color="textMuted">
              OR START FROM A TEMPLATE
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
              {DATE_TEMPLATES.map((template) => (
                <Pressable
                  key={template.id}
                  onPress={() => openAdd(template.draft)}
                  accessibilityRole="button"
                  accessibilityLabel={template.label}
                  style={{
                    minHeight: theme.sizing.touchAndroid,
                    justifyContent: 'center',
                    paddingHorizontal: theme.spacing.sm,
                    borderRadius: theme.radius.pill,
                    borderWidth: 1,
                    borderColor: theme.colors.borderStrong,
                    backgroundColor: theme.colors.surfaceRaised,
                  }}
                >
                  <Text variant="label">{template.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text variant="caption" color="textMuted">
              A template fills the form, then you fill the rest. Nothing is saved until you do.
            </Text>
          </View>
        </>
      ) : (
        <>
          <View style={{ rowGap: theme.spacing.sm }}>
            {occurrences.map((occurrence) => (
              <PersonalDateCard
                key={`${occurrence.record.id}-${occurrence.date}`}
                personalDate={occurrence.record}
                date={occurrence.date}
                onPress={() => openEdit(occurrence.record)}
              />
            ))}
          </View>
        </>
      )}

      <Button label="Add a date" icon="add" onPress={() => openAdd()} fullWidth />

      <Sheet visible={sheetOpen} onClose={close} title={editing ? 'Edit date' : 'Add a personal date'}>
        <TextField
          label="What is it?"
          value={form.name}
          onChangeText={(name) => setForm((f) => ({ ...f, name }))}
          placeholder="Ada's birthday, work anniversary, memorial"
          error={showErrors ? validation.errors.name : undefined}
          maxLength={60}
          autoFocus={!editing}
        />

        <TextField
          label="Date"
          value={form.anchor}
          onChangeText={(anchor) => setForm((f) => ({ ...f, anchor }))}
          placeholder="YYYY-MM-DD"
          mono
          keyboardType="numbers-and-punctuation"
          error={showErrors ? validation.errors.anchor : undefined}
          helper={
            anchorIsValid
              ? formatLongDate(draft.anchor)
              : 'Date only — no time of day, no time zone. Repeats are calculated from it.'
          }
        />

        <TextField
          label="Who or what is it for?"
          value={form.relationship}
          onChangeText={(relationship) => setForm((f) => ({ ...f, relationship }))}
          placeholder="Sister, friend, work, church"
          helper={`Optional. One of ${RELATIONSHIP_HINTS.join(', ').toLowerCase()} keeps the list tidy.`}
          maxLength={24}
        />

        <ChoiceChips
          label="Occasion"
          options={CATEGORIES.map((c) => ({ value: c.value, label: c.label, icon: c.icon as never }))}
          value={form.category}
          onChange={(category) => setForm((f) => ({ ...f, category }))}
        />

        <ChoiceChips
          label="Repeat"
          options={RULES.map((r) => ({ value: r.value, label: r.label }))}
          value={form.rule}
          onChange={(rule) => setForm((f) => ({ ...f, rule }))}
          helper={RULES.find((r) => r.value === form.rule)?.detail}
        />

        <ChoiceChips
          label="Remind me"
          options={REMINDER_CHOICES}
          value={form.reminderDaysBefore}
          onChange={(reminderDaysBefore) => setForm((f) => ({ ...f, reminderDaysBefore }))}
          helper={
            form.reminderDaysBefore === null
              ? 'No reminder. The date still appears in the app.'
              : 'Local notification on this device. Notification permission is asked once, later in the flow.'
          }
        />

        <TextField
          label="Note"
          value={form.note}
          onChangeText={(note) => setForm((f) => ({ ...f, note }))}
          placeholder="What they would actually like"
          multiline
          maxLength={280}
          error={showErrors ? validation.errors.note : undefined}
        />

        {showErrors && validation.warnings.length > 0 ? (
          <Card tone="high">
            <View style={{ rowGap: 4 }}>
              {validation.warnings.map((warning) => (
                <Text key={warning} variant="caption" color="textSecondary">
                  · {warning}
                </Text>
              ))}
            </View>
          </Card>
        ) : null}

        {saveError ? (
          <Text variant="callout" color="danger" accessibilityRole="alert">
            {saveError}
          </Text>
        ) : null}

        {confirmRemove && editing ? (
          <Card tone="high">
            <View style={{ rowGap: theme.spacing.sm }}>
              <Text variant="titleMd">Remove “{editing.name}”?</Text>
              <Text variant="caption" color="textSecondary">
                This deletes the date and its note from this device. It cannot be undone.
              </Text>
              <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
                <Button label="Remove" variant="destructive" onPress={remove} loading={saving} />
                <Button label="Keep it" variant="ghost" onPress={() => setConfirmRemove(false)} />
              </View>
            </View>
          </Card>
        ) : null}

        <Button
          label={editing ? 'Save changes' : 'Save date'}
          onPress={save}
          loading={saving}
          disabled={saving}
          fullWidth
        />

        {editing && !confirmRemove ? (
          <Button label="Remove this date" variant="ghost" onPress={() => setConfirmRemove(true)} fullWidth />
        ) : null}

        <Text variant="caption" color="textMuted">
          Stored on this device only. No account, no upload — export and backup arrive with accounts.
        </Text>
      </Sheet>
    </ScrollView>
  );
}
