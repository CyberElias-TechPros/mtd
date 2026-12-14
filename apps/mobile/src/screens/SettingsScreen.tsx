import React, { useSyncExternalStore } from 'react';
import { Linking, Platform, ScrollView, Switch, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import {
  getThemePreference,
  setThemePreference,
  subscribeThemePreference,
  type ThemePreference,
} from '../theme/themePreference';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';
import { BrandLockup } from '../components/BrandMark';
import { useAppNavigation } from '../navigation/types';
import { importDates, removeAllDates } from '../data/personalDatesRepository';
import { buildExport } from '../data/export';
import { canUseFiles, downloadText, pickTextFile } from '../platform/files';
import { CloudReminders } from '../components/CloudReminders';
import { todayISO } from '../domain/occurrence';
import { parseImport, type ImportOutcome } from '../domain/import';
import { icsToRecords, looksLikeICS, parseICS, toICS } from '../domain/ics';
import { TextField } from '../components/TextField';
import { loadOpenDates } from '../data/appOpens';
import { describeReminderAction, reminderActionStats } from '../domain/metrics';
import { useToday } from '../hooks/useToday';
import { usePersonalDates } from '../hooks/usePersonalDates';
import { Sheet } from '../components/Sheet';
import { Button } from '../components/Button';
import { InlineBanner } from '../components/InlineBanner';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { Tappable } from '../components/Tappable';
import { SegmentedControl } from '../components/SegmentedControl';
import { useReminders } from '../hooks/useReminders';
import { MAX_SCHEDULED, REMINDER_HOURS } from '../domain/reminders';
import { BUNDLED_OBSERVANCES } from '../content/catalogue';
import { formatMediumDate } from '../utils/dates';
import { SITE_URL, SUPPORT_EMAIL, SUPPORT_URL, TERMS_URL } from '../constants/links';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

type RowProps = {
  icon: IconName;
  label: string;
  detail?: string;
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  onPress?: () => void;
  disabled?: boolean;
  /** A small note on the right instead of a control, e.g. a "Later" chip. */
  trailing?: React.ReactNode;
  /** `ember` draws attention to a row that owns a real decision. */
  accent?: 'ember' | 'gold' | 'teal' | 'rose';
};

/**
 * One settings row: a tinted icon medallion, the label, the consequence, and
 * whatever control the row owns.
 *
 * The medallion is not decoration — it is what lets the eye find a row by
 * colour before reading it, which matters in a list of eleven rows where eight
 * of them start with the same shape.
 */
function Row({
  icon,
  label,
  detail,
  value,
  onValueChange,
  onPress,
  disabled = false,
  trailing,
  accent = 'ember',
}: RowProps) {
  const theme = useTheme();

  const tint =
    accent === 'gold'
      ? theme.colors.goldTint
      : accent === 'teal'
        ? theme.colors.tealTint
        : accent === 'rose'
          ? theme.colors.roseTint
          : theme.colors.emberTint;
  const ink =
    accent === 'gold'
      ? theme.colors.gold
      : accent === 'teal'
        ? theme.colors.teal
        : accent === 'rose'
          ? theme.colors.personalLabel
          : theme.colors.brandStrong;

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: theme.spacing.sm,
        minHeight: theme.sizing.rowComfortable,
        paddingVertical: theme.spacing.xs,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: theme.radius.sm,
          backgroundColor: disabled ? theme.colors.surfaceSunken : tint,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={icon} size={18} color={disabled ? theme.colors.textMuted : ink} />
      </View>

      <View style={{ flex: 1, rowGap: 1 }}>
        <Text variant="titleMd" color={disabled ? 'textMuted' : 'textPrimary'}>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" color="textMuted">
            {detail}
          </Text>
        ) : null}
      </View>

      {onValueChange !== undefined ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          accessibilityRole="switch"
          accessibilityLabel={label}
          accessibilityState={{ checked: value === true, disabled }}
          trackColor={{ true: theme.colors.brand, false: theme.colors.borderStrong }}
          thumbColor={theme.dark ? '#F4EBE5' : '#FFFFFF'}
          ios_backgroundColor={theme.colors.borderStrong}
        />
      ) : trailing ? (
        trailing
      ) : onPress && !disabled ? (
        <MaterialIcons name="chevron-right" size={20} color={theme.colors.textMuted} />
      ) : null}
    </View>
  );

  if (onPress && onValueChange === undefined && !disabled) {
    return (
      <Tappable onPress={onPress} accessibilityLabel={label} accessibilityHint={detail} scaleTo={0.99}>
        {body}
      </Tappable>
    );
  }

  return body;
}

function Group({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const rows = React.Children.toArray(children);

  return (
    <Card padded={false} style={{ paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xxs }}>
      {rows.map((row, index) => (
        <View key={index}>
          {index > 0 ? (
            <View style={{ height: 1, backgroundColor: theme.colors.borderSubtle, marginStart: 42 }} />
          ) : null}
          {row}
        </View>
      ))}
    </Card>
  );
}

/**
 * Settings.
 *
 * Every row here either does the thing it says or says plainly that the thing
 * is not built. Nothing pretends: the two switches that changed local state and
 * persisted nothing are gone, and so are the invented "Country: Nigeria" and
 * "Time zone: West Africa Time" rows, which read the device for nobody.
 *
 * What replaced them is real: an appearance control that persists, a reminder
 * switch with its actual consequence spelled out, and an export you can copy.
 */
/**
 * One box, two formats.
 *
 * The restore sheet used to take this app's JSON only, which made "move my
 * birthdays here from my phone's calendar" impossible — the largest reason
 * somebody would ever need to import at all. A calendar file is detected by its
 * first line rather than by a file extension, because what arrives is pasted
 * text; anything that is not a calendar goes through the JSON reader exactly as
 * before, so no existing path changes behaviour.
 */
function readImport(text: string): ImportOutcome {
  if (!looksLikeICS(text)) return parseImport(text);

  const parsed = parseICS(text);
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      records: [],
      rejected: parsed.skipped,
      formatVersion: null,
      exportedAt: null,
      truncated: false,
    };
  }

  const records = icsToRecords(parsed.events);
  return {
    ok: records.length > 0,
    error:
      records.length > 0
        ? null
        : 'No dates could be read from that calendar. Every event needs a date and a name.',
    records,
    rejected: parsed.skipped,
    formatVersion: null,
    exportedAt: null,
    truncated: false,
  };
}

/** "09:00 · Morning", from the one list of offered hours. */
function hourLabel(hour: number): string {
  const option = REMINDER_HOURS.find((entry) => entry.hour === hour);
  return option ? `${option.label} · ${option.detail}` : `${String(hour).padStart(2, '0')}:00`;
}

export function SettingsScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();

  const reminders = useReminders();
  const { records } = usePersonalDates();
  const preference = useSyncExternalStore(subscribeThemePreference, getThemePreference, getThemePreference);

  const [hourOpen, setHourOpen] = React.useState(false);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [importText, setImportText] = React.useState('');
  const [importPreview, setImportPreview] = React.useState<ImportOutcome | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [importResult, setImportResult] = React.useState<string | null>(null);
  const [savedAs, setSavedAs] = React.useState<string | null>(null);
  const files = canUseFiles();
  const [openDates, setOpenDates] = React.useState<string[]>([]);
  const [confirmWipe, setConfirmWipe] = React.useState(false);
  const [wipeError, setWipeError] = React.useState<string | null>(null);
  const [wiping, setWiping] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    void loadOpenDates().then((dates) => {
      if (alive) setOpenDates(dates);
    });
    return () => {
      alive = false;
    };
  }, []);

  const today = useToday();
  const reminderAction = reminderActionStats(records, openDates, { today });
  const exportText = React.useMemo(() => (exportOpen ? buildExport(records) : ''), [exportOpen, records]);

  const remindersOffDevice = reminders.permission === 'unsupported';
  const reminderDetail = (() => {
    if (remindersOffDevice) return 'Delivered by the mobile app. Nothing is scheduled in the browser.';
    if (reminders.permission === 'denied')
      return 'Blocked in system settings — reminders cannot be delivered.';
    if (reminders.enabled === null) return 'Reading your setting…';
    if (!reminders.enabled) return 'Off — nothing is scheduled. Turning this on asks for permission first.';
    if (reminders.scheduled === 0)
      return reminders.skipped['no-reminder'] > 0
        ? 'On, but no date has a reminder set. Open a date to add one.'
        : 'On, but no dates fall inside the reminder window.';
    const next = reminders.nextFireDate
      ? ` · next ${formatMediumDate(reminders.nextFireDate)} at ${String(reminders.hour).padStart(2, '0')}:00`
      : '';
    return `${reminders.scheduled} reminder${reminders.scheduled === 1 ? '' : 's'} scheduled${next}`;
  })();

  return (
    <Page aurora="warm">
      <PageHeader
        eyebrow="Everything is optional"
        title="Settings"
        subtitle="Nothing here needs an account."
      />

      <Reveal index={0}>
        <SectionHeader title="Appearance" eyebrow="Follows your phone by default" />
        <SegmentedControl<ThemePreference>
          label="Appearance"
          segments={[
            { value: 'system', label: 'System', icon: 'brightness-auto' },
            { value: 'light', label: 'Light', icon: 'light-mode' },
            { value: 'dark', label: 'Dark', icon: 'dark-mode' },
          ]}
          value={preference}
          onChange={(next) => void setThemePreference(next)}
        />
      </Reveal>

      <Reveal index={1} style={{ marginTop: theme.spacing.xl }}>
        <SectionHeader title="Reminders" eyebrow="Only when you ask" />
        <Group>
          <Row
            icon="notifications-none"
            label="Personal reminders"
            detail={reminderDetail}
            value={reminders.enabled === true}
            onValueChange={(next) => void reminders.setEnabled(next)}
            disabled={remindersOffDevice || reminders.status === 'working'}
          />
          <Row
            icon="schedule"
            label="Reminder time"
            detail={`${hourLabel(reminders.hour)} — local time, on the day the lead time lands`}
            onPress={() => setHourOpen(true)}
            accent="teal"
            trailing={
              <Chip label={String(reminders.hour).padStart(2, '0') + ':00'} variant="neutral" size="sm" />
            }
          />
        </Group>

        {reminders.error ? (
          <View style={{ marginTop: theme.spacing.sm }}>
            <InlineBanner
              tone={reminders.permission === 'denied' ? 'warning' : 'info'}
              title={reminders.enabled ? 'Reminders need attention' : 'Reminders'}
              body={reminders.error}
              actionLabel={reminders.permission === 'denied' ? 'Open system settings' : undefined}
              onAction={reminders.permission === 'denied' ? () => void reminders.openSettings() : undefined}
            />
          </View>
        ) : null}

        {reminders.enabled && reminders.skipped.cap > 0 ? (
          <View style={{ marginTop: theme.spacing.sm }}>
            <InlineBanner
              tone="warning"
              title={`${reminders.skipped.cap} reminder${reminders.skipped.cap === 1 ? '' : 's'} cannot be scheduled`}
              body={`A phone holds about ${MAX_SCHEDULED} pending notifications at a time, and longer lead times are dropped first. The dates still show in the app — only the notification is missing. Fewer reminders, or shorter leads, brings them back.`}
            />
          </View>
        ) : null}

        {reminders.enabled && reminders.scheduled > 0 ? (
          <View style={{ marginTop: theme.spacing.sm }}>
            <Button
              label="Reschedule now"
              variant="secondary"
              size="sm"
              onPress={() => void reminders.resync()}
            />
          </View>
        ) : null}
      </Reveal>

      <Reveal index={2} style={{ marginTop: theme.spacing.xl }}>
        <SectionHeader title="Beyond this device" eyebrow="Off until you ask" />
        <Card>
          <CloudReminders
            records={records}
            onRestore={async (recovered) => {
              // The same merge the paste-an-export path uses: a restore must not
              // duplicate dates already on this device.
              await importDates([...recovered]);
            }}
          />
        </Card>
      </Reveal>

      <Reveal index={3} style={{ marginTop: theme.spacing.xl }}>
        <SectionHeader title="Your data" eyebrow="On this device, and nowhere else" />
        <Group>
          <Row
            icon="phone-iphone"
            label="Where my dates live"
            detail={
              Platform.OS === 'web'
                ? 'In this browser’s storage — export a copy if it matters'
                : 'A database on this device only'
            }
            accent="teal"
          />
          <Row
            icon="download"
            label="Export my dates"
            detail={`JSON · ${records.length} date${records.length === 1 ? '' : 's'} · yours to keep`}
            onPress={() => {
              setSavedAs(null);
              setExportOpen(true);
            }}
            accent="gold"
          />
          <Row
            icon="restore"
            label="Add from a file or backup"
            detail="Paste an export to bring your dates back. It only adds — never overwrites"
            onPress={() => {
              setImportResult(null);
              setImportPreview(null);
              setImportOpen(true);
            }}
            accent="teal"
          />
          <Row
            icon="delete-outline"
            label="Delete everything on this device"
            detail="Your dates and their reminders. The catalogue and your settings stay."
            onPress={() => {
              setWipeError(null);
              setConfirmWipe(true);
            }}
            accent="rose"
          />
        </Group>

        {confirmWipe ? (
          <Card variant="quiet" style={{ rowGap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
            <InlineBanner
              tone="error"
              title="Delete every personal date?"
              body="This empties the local store and cancels their reminders. The catalogue and your settings stay. It cannot be undone — export first if it matters."
            />
            {wipeError ? <InlineBanner tone="error" title="Nothing was deleted" body={wipeError} /> : null}
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
              <Button
                label="Delete all dates"
                variant="destructive"
                loading={wiping}
                onPress={async () => {
                  setWiping(true);
                  setWipeError(null);
                  try {
                    await removeAllDates();
                    setConfirmWipe(false);
                  } catch (cause) {
                    // The store refused: a locked database, a full disk. Saying so is
                    // the point — a delete button that silently does nothing is worse
                    // than one that fails loudly and says why.
                    setWipeError(cause instanceof Error ? cause.message : 'The dates could not be removed.');
                  } finally {
                    setWiping(false);
                  }
                }}
              />
              <Button label="Cancel" variant="ghost" onPress={() => setConfirmWipe(false)} />
            </View>
          </Card>
        ) : null}
      </Reveal>

      <Reveal index={4} style={{ marginTop: theme.spacing.xl }}>
        <SectionHeader title="About" eyebrow="What this is" />
        <Group>
          <Row
            icon="lock-outline"
            label="Privacy policy"
            detail="The whole thing, on this device — nothing is collected"
            onPress={() => navigation.navigate('Privacy')}
            accent="teal"
          />
          <Row
            icon="help-outline"
            label="Support"
            detail={`Common problems, and ${SUPPORT_EMAIL}`}
            onPress={() => void Linking.openURL(SUPPORT_URL)}
            accent="gold"
          />
          <Row
            icon="description"
            label="Terms of use"
            detail="Short, and written to be read"
            onPress={() => void Linking.openURL(TERMS_URL)}
            accent="rose"
          />
        </Group>

        <Card style={{ marginTop: theme.spacing.sm }}>
          <View style={{ rowGap: theme.spacing.xs, alignItems: 'flex-start' }}>
            <BrandLockup size={30} />
            <Text variant="caption" color="textMuted">
              {/* Counted, not typed: the About card is where a person reads the
                  catalogue's size, and a number written here by hand is wrong the
                  day the import runs. */}
              A curated catalogue of {BUNDLED_OBSERVANCES.length} observances across{' '}
              {new Set(BUNDLED_OBSERVANCES.flatMap((record) => record.countries)).size}
              {BUNDLED_OBSERVANCES.some((record) => record.review === 'provisional')
                ? ` countries, ${BUNDLED_OBSERVANCES.filter((record) => record.review === 'provisional').length} still provisional`
                : ' countries'}
            </Text>
            <Text variant="caption" color="textMuted">
              mtd.name.ng · {SUPPORT_EMAIL}
            </Text>
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: 4 }}>
              <Chip label="No account" variant="success" size="sm" />
              <Chip label="Local-first" variant="neutral" size="sm" />
              <Chip label="Sourced" variant="gold" size="sm" />
            </View>
          </View>
        </Card>
      </Reveal>

      {/*
        Build-time diagnostics, not a feature. This sat in the shipped app under a
        heading that read "For testing this build" — which is an admission, on the
        Settings screen, that the product was still being built. Metro strips the
        whole block from a release bundle because `__DEV__` is a compile-time
        constant there.
      */}
      {__DEV__ ? (
        <Reveal index={5} style={{ marginTop: theme.spacing.xl }}>
          <SectionHeader title="Internal" eyebrow="For testing this build" />
          <Group>
            <Row
              icon="tune"
              label="System and edge states"
              detail="Offline, empty, error and permission states, live"
              onPress={() => navigation.navigate('SystemStates')}
            />
            <Row
              icon="insights"
              label="Reminder to action"
              detail={`${describeReminderAction(reminderAction)} · counted on this device only`}
              accent="teal"
            />
            <Row
              icon="fact-check"
              label="Content review log"
              detail="Editorial console — not built"
              disabled
              trailing={<Chip label="Not built" variant="neutral" size="sm" />}
            />
          </Group>

          <Text
            variant="caption"
            color="textMuted"
            style={{ paddingHorizontal: theme.spacing.xs, marginTop: theme.spacing.xs }}
          >
            The one metric this product is judged on: of the reminders that came due in the last{' '}
            {reminderAction.windowDays} days, how many led to the app being opened on the day. Computed from{' '}
            {openDates.length} stored open date{openDates.length === 1 ? '' : 's'} — no timestamps, no device
            id, nothing sent.
          </Text>
        </Reveal>
      ) : null}

      <Text variant="mono" color="textDisabled" align="center" style={{ marginTop: theme.spacing.xl }}>
        MARK THE DATE · 0.1.0
      </Text>

      <Sheet
        visible={hourOpen}
        onClose={() => setHourOpen(false)}
        title="When should a reminder arrive?"
        subtitle="On the day the lead time lands, in your local time."
        footer={<Button label="Done" onPress={() => setHourOpen(false)} fullWidth />}
      >
        <View style={{ rowGap: theme.spacing.xs }}>
          {REMINDER_HOURS.map((option) => (
            <Row
              key={option.hour}
              icon={reminders.hour === option.hour ? 'radio-button-checked' : 'radio-button-unchecked'}
              label={`${option.label} · ${option.detail}`}
              detail={option.hour === reminders.hour ? 'This is when reminders arrive' : undefined}
              accent={reminders.hour === option.hour ? 'teal' : 'ember'}
              onPress={() => {
                void reminders.setHour(option.hour);
                setHourOpen(false);
              }}
            />
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export your dates"
        subtitle="A complete copy of everything we hold about you."
        footer={<Button label="Done" onPress={() => setExportOpen(false)} fullWidth />}
      >
        <Text variant="callout" color="textSecondary">
          Nothing here was ever sent to a server, so this is the whole of it.{' '}
          {files ? 'Save it as a file, or copy the block below.' : 'Press and hold to copy.'} It is also what
          Add from a file reads, and the same instructions live at {SITE_URL}. A calendar file can be pasted
          into the same box, which is how birthdays arrive from another app.
        </Text>
        <InlineBanner
          tone="warning"
          title="This file is not encrypted"
          body="It is plain text: anyone who opens it can read every name, date and note. Keep it somewhere you would keep a diary — not in a shared folder or a chat."
        />

        {files ? (
          <Button
            label={savedAs ? 'Saved to your downloads' : 'Save a copy as a file'}
            icon={savedAs ? 'check' : 'download'}
            fullWidth
            onPress={() => {
              void downloadText(`mark-the-date-${todayISO()}.json`, exportText).then(() =>
                setSavedAs('saved'),
              );
            }}
          />
        ) : null}
        {/*
          The other direction. The JSON is this app's own format — the backup —
          and a calendar file is what every other app on the phone can actually
          open. Two buttons, because they answer two different questions:
          "keep my data" and "let me leave".
        */}
        <Button
          label="Add these to another calendar"
          variant="secondary"
          icon="calendar-today"
          fullWidth
          onPress={() => void downloadText(`mark-the-date-${todayISO()}.ics`, toICS(records))}
        />
        <Text variant="caption" color="textMuted" style={{ paddingHorizontal: theme.spacing.xs }}>
          An .ics file opens in Google Calendar, Apple Calendar and Outlook. Birthdays repeat yearly;
          reminders are left to whichever app you import it into, so nothing arrives twice.
        </Text>

        <Card variant="quiet" padded>
          <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
            <Text variant="mono" selectable style={{ color: theme.colors.textPrimary, lineHeight: 18 }}>
              {exportText}
            </Text>
          </ScrollView>
        </Card>
        <Text variant="caption" color="textMuted">
          A copyable block works on every platform — and it is the same block Settings → Add from a file reads
          back, which is how a copy travels between this browser and a phone.
        </Text>
      </Sheet>

      <Sheet
        visible={importOpen}
        onClose={() => setImportOpen(false)}
        title="Add from a file"
        subtitle="Paste a backup from this app, or a calendar file from any other. Nothing is replaced or deleted."
        footer={
          importPreview?.ok ? (
            <Button
              label={
                importPreview.records.length === 1
                  ? 'Add 1 date'
                  : `Add ${importPreview.records.length} dates`
              }
              icon="restore"
              loading={importing}
              fullWidth
              onPress={async () => {
                setImporting(true);
                try {
                  const outcome = await importDates(importPreview.records);
                  setImportResult(
                    outcome.added === 0
                      ? `Nothing to add — all ${outcome.duplicates} date${outcome.duplicates === 1 ? ' is' : 's are'} already here.`
                      : `Added ${outcome.added} date${outcome.added === 1 ? '' : 's'}${
                          outcome.duplicates > 0 ? `, and skipped ${outcome.duplicates} already here` : ''
                        }.`,
                  );
                  setImportPreview(null);
                  setImportText('');
                } catch (cause) {
                  setImportResult(
                    cause instanceof Error ? cause.message : 'The backup could not be restored.',
                  );
                } finally {
                  setImporting(false);
                }
              }}
            />
          ) : (
            <Button
              label="Check this backup"
              variant="secondary"
              fullWidth
              onPress={() => {
                setImportResult(null);
                setImportPreview(readImport(importText));
              }}
            />
          )
        }
      >
        <Text variant="callout" color="textSecondary">
          {files
            ? 'Choose the file you saved, or paste the block. Restoring adds dates that are missing and skips the ones you already have, so it is safe to run twice.'
            : 'Open Export, copy the whole block, then paste it here. Restoring adds dates that are missing and skips the ones you already have, so it is safe to run twice.'}
        </Text>

        {files ? (
          <Button
            label="Choose a file"
            icon="upload-file"
            variant="secondary"
            fullWidth
            onPress={() => {
              void pickTextFile().then((text) => {
                if (text === null) return;
                setImportText(text);
                setImportPreview(readImport(text));
                setImportResult(null);
              });
            }}
          />
        ) : null}

        <TextField
          label="Backup JSON"
          value={importText}
          onChangeText={(value) => {
            setImportText(value);
            setImportPreview(null);
            setImportResult(null);
          }}
          placeholder='{ "app": "Mark The Date", "personalDates": [ … ] }'
          multiline
          mono
          error={importPreview && !importPreview.ok ? (importPreview.error ?? undefined) : undefined}
        />

        {importPreview?.ok ? (
          <InlineBanner
            tone={importPreview.rejected > 0 ? 'warning' : 'success'}
            title={`${importPreview.records.length} date${importPreview.records.length === 1 ? '' : 's'} ready to add`}
            body={[
              importPreview.rejected > 0
                ? `${importPreview.rejected} entr${importPreview.rejected === 1 ? 'y' : 'ies'} could not be read and will be skipped.`
                : null,
              importPreview.truncated
                ? 'This file held more dates than one restore accepts, so the rest was left out.'
                : null,
              importPreview.exportedAt
                ? `Exported ${formatMediumDate(importPreview.exportedAt.slice(0, 10))}.`
                : null,
            ]
              .filter(Boolean)
              .join(' ')}
          />
        ) : null}

        {importResult ? <InlineBanner tone="info" title={importResult} /> : null}
      </Sheet>
    </Page>
  );
}
