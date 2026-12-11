import React, { useSyncExternalStore } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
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
import { removeAllDates } from '../data/personalDatesRepository';
import { buildExport } from '../data/export';
import { loadOpenDates } from '../data/appOpens';
import { describeReminderAction, reminderActionStats } from '../domain/metrics';
import { todayISO } from '../domain/occurrence';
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
import { REMINDER_HOUR } from '../domain/reminders';
import { formatMediumDate } from '../utils/dates';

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
export function SettingsScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();

  const reminders = useReminders();
  const { records } = usePersonalDates();
  const preference = useSyncExternalStore(subscribeThemePreference, getThemePreference, getThemePreference);

  const [exportOpen, setExportOpen] = React.useState(false);
  const [openDates, setOpenDates] = React.useState<string[]>([]);
  const [confirmWipe, setConfirmWipe] = React.useState(false);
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

  const reminderAction = reminderActionStats(records, openDates, { today: todayISO() });
  const exportText = React.useMemo(() => (exportOpen ? buildExport(records) : ''), [exportOpen, records]);

  const remindersOffDevice = reminders.permission === 'unsupported';
  const reminderDetail = (() => {
    if (remindersOffDevice) return 'Delivered by the mobile app. Nothing is scheduled in the browser.';
    if (reminders.permission === 'denied')
      return 'Blocked in system settings — reminders cannot be delivered.';
    if (reminders.enabled === null) return 'Reading your setting…';
    if (!reminders.enabled) return 'Off — nothing is scheduled. Turning this on asks for permission first.';
    if (reminders.scheduled === 0) return 'On, but no dates fall inside the reminder window.';
    const next = reminders.nextFireDate
      ? ` · next ${formatMediumDate(reminders.nextFireDate)} at ${String(REMINDER_HOUR).padStart(2, '0')}:00`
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
            detail={`${String(REMINDER_HOUR).padStart(2, '0')}:00 local time, on the day the lead time lands`}
            accent="teal"
          />
          <Row
            icon="event-busy"
            label="Observance nudges"
            detail="Not built — arrives with the observance index. No daily pings for their own sake."
            disabled
            trailing={<Chip label="Later" variant="neutral" size="sm" />}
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
        <SectionHeader title="Your data" eyebrow="On this device, and nowhere else" />
        <Group>
          <Row
            icon="phone-iphone"
            label="Where my dates live"
            detail="A database on this device only"
            accent="teal"
          />
          <Row
            icon="download"
            label="Export my dates"
            detail={`JSON · ${records.length} date${records.length === 1 ? '' : 's'} · yours to keep`}
            onPress={() => setExportOpen(true)}
            accent="gold"
          />
          <Row
            icon="cloud-off"
            label="Accounts and sync"
            detail="Not built, and not planned before the local app is finished"
            disabled
            trailing={<Chip label="Not built" variant="neutral" size="sm" />}
          />
        </Group>
      </Reveal>

      <Reveal index={3} style={{ marginTop: theme.spacing.xl }}>
        <SectionHeader title="About" eyebrow="What this is" />
        <Card>
          <View style={{ rowGap: theme.spacing.xs, alignItems: 'flex-start' }}>
            <BrandLockup size={30} />
            <Text variant="caption" color="textMuted">
              Version 0.1.0 · a curated catalogue of 48 observances across 20 countries
            </Text>
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs, flexWrap: 'wrap', rowGap: 4 }}>
              <Chip label="No account" variant="success" size="sm" />
              <Chip label="Local-first" variant="neutral" size="sm" />
              <Chip label="Sourced" variant="gold" size="sm" />
            </View>
          </View>
        </Card>
      </Reveal>

      <Reveal index={4} style={{ marginTop: theme.spacing.xl }}>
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

        <View style={{ marginTop: theme.spacing.md }}>
          {confirmWipe ? (
            <Card variant="quiet" style={{ rowGap: theme.spacing.sm }}>
              <InlineBanner
                tone="error"
                title="Delete every personal date?"
                body="This empties the local store and cancels their reminders. The catalogue and your settings stay. It cannot be undone."
              />
              <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
                <Button
                  label="Delete all dates"
                  variant="destructive"
                  loading={wiping}
                  onPress={async () => {
                    setWiping(true);
                    try {
                      await removeAllDates();
                      setConfirmWipe(false);
                    } finally {
                      setWiping(false);
                    }
                  }}
                />
                <Button label="Cancel" variant="ghost" onPress={() => setConfirmWipe(false)} />
              </View>
            </Card>
          ) : (
            <Group>
              <Row
                icon="delete-outline"
                label="Delete all personal dates"
                detail="Empties the local store so you can see the first-run state"
                onPress={() => setConfirmWipe(true)}
                accent="rose"
              />
            </Group>
          )}
        </View>
      </Reveal>

      <Text variant="mono" color="textDisabled" align="center" style={{ marginTop: theme.spacing.xl }}>
        MARK THE DATE · 0.1.0
      </Text>

      <Sheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export your dates"
        subtitle="A complete copy of everything we hold about you."
        footer={<Button label="Done" onPress={() => setExportOpen(false)} fullWidth />}
      >
        <Text variant="callout" color="textSecondary">
          Nothing here was ever sent to a server, so this block is the whole of it. Press and hold to copy.
        </Text>
        <Card variant="quiet" padded>
          <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
            <Text variant="mono" selectable style={{ color: theme.colors.textPrimary, lineHeight: 18 }}>
              {exportText}
            </Text>
          </ScrollView>
        </Card>
        <Text variant="caption" color="textMuted">
          A share sheet arrives with the web shell. A copyable block works on every platform, including this
          preview.
        </Text>
      </Sheet>
    </Page>
  );
}
