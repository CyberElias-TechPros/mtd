import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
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
import { useReminders } from '../hooks/useReminders';
import { REMINDER_HOUR } from '../domain/reminders';
import { formatMediumDate } from '../utils/dates';

type RowProps = {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  detail?: string;
  value?: boolean;
  onValueChange?: (v: boolean) => void;
  onPress?: () => void;
  disabled?: boolean;
};

function Row({ icon, label, detail, value, onValueChange, onPress, disabled = false }: RowProps) {
  const theme = useTheme();
  const interactive = !disabled && (onValueChange !== undefined || onPress !== undefined);

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: theme.spacing.sm,
        minHeight: 48,
        paddingVertical: theme.spacing.xs,
      }}
    >
      <MaterialIcons
        name={icon}
        size={20}
        color={disabled ? theme.colors.textDisabled : theme.colors.textSecondary}
      />
      <View style={{ flex: 1, rowGap: 2 }}>
        <Text variant="body">{label}</Text>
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
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          trackColor={{ true: theme.colors.brand, false: theme.colors.borderDefault }}
        />
      ) : interactive ? (
        <MaterialIcons name="chevron-right" size={20} color={theme.colors.textMuted} />
      ) : null}
    </View>
  );

  if (onPress && onValueChange === undefined && !disabled) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
        {content}
      </Pressable>
    );
  }
  return content;
}

export function SettingsScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();
  const [observances, setObservances] = React.useState(false);
  const [analytics, setAnalytics] = React.useState(false);
  const reminders = useReminders();
  const { records } = usePersonalDates();
  const [exportOpen, setExportOpen] = React.useState(false);
  const [openDates, setOpenDates] = React.useState<string[]>([]);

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
    if (remindersOffDevice) return 'Delivered by the mobile app. Nothing is scheduled in the browser';
    if (reminders.permission === 'denied')
      return 'Blocked in system settings — reminders cannot be delivered';
    if (reminders.enabled === null) return 'Reading your setting…';
    if (!reminders.enabled)
      return 'Off — nothing is scheduled. Turning this on asks for notification permission';
    if (reminders.scheduled === 0) return 'On, but no dates currently fall inside the reminder window';
    const next = reminders.nextFireDate
      ? ` · next ${formatMediumDate(reminders.nextFireDate)} at ${String(REMINDER_HOUR).padStart(2, '0')}:00`
      : '';
    return `${reminders.scheduled} reminder${reminders.scheduled === 1 ? '' : 's'} scheduled${next}`;
  })();
  const [confirmWipe, setConfirmWipe] = React.useState(false);
  const [wiping, setWiping] = React.useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        padding: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
    >
      <View>
        <SectionHeader title="Region and language" />
        <Card>
          <Row icon="language" label="Country" detail="Nigeria" />
          <Row icon="translate" label="Language" detail="English (United Kingdom)" />
          <Row icon="schedule" label="Time zone" detail="Automatic — West Africa Time" />
        </Card>
      </View>

      <View>
        <SectionHeader title="Notifications" />
        <Card>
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
          />
          <Row
            icon="calendar-today"
            label="Observance nudges"
            detail="Not built yet — arrivals with the observance index. No daily pings for their own sake"
            value={observances}
            onValueChange={setObservances}
          />
        </Card>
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
            <Button label="Reschedule now" variant="secondary" onPress={() => void reminders.resync()} />
          </View>
        ) : null}
      </View>

      <View>
        <SectionHeader title="Privacy" />
        <Card>
          <Row icon="phone-android" label="Where my data lives" detail="Personal dates on this device only" />
          <Row
            icon="download"
            label="Export my dates"
            detail={`JSON · ${records.length} date${records.length === 1 ? '' : 's'} · no account needed`}
            onPress={() => setExportOpen(true)}
          />
          <Row
            icon="analytics"
            label="Share anonymous diagnostics"
            detail="Off unless you turn it on"
            value={analytics}
            onValueChange={setAnalytics}
          />
        </Card>
      </View>

      <View>
        <SectionHeader title="About" />
        <Card>
          <View style={{ rowGap: theme.spacing.xs }}>
            <BrandLockup size={30} />
            <Text variant="caption" color="textMuted">
              Version 0.1.0 · scaffold · sample content
            </Text>
            <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
              <Chip label="No account required" variant="success" />
              <Chip label="Local-first" variant="neutral" />
            </View>
          </View>
        </Card>
      </View>

      <Sheet visible={exportOpen} onClose={() => setExportOpen(false)} title="Export your dates">
        <Text variant="callout" color="textSecondary">
          Everything below is on this device only. Nothing was ever sent to a server, so this file is a
          complete copy of what we hold about you.
        </Text>
        <Card tone="high">
          <Text variant="mono" selectable style={{ color: theme.colors.textPrimary }}>
            {exportText}
          </Text>
        </Card>
        <Text variant="caption" color="textMuted">
          Press and hold the text to copy it. A share-sheet export arrives with accounts; a copyable block
          works on every platform, including this preview.
        </Text>
      </Sheet>

      <View>
        <SectionHeader title="Internal" />
        <Card>
          <Row
            icon="tune"
            label="System & edge states"
            detail="Offline, empty, error, conflict, and permission states, live"
            onPress={() => navigation.navigate('SystemStates')}
          />
          <Row
            icon="insights"
            label="Reminder → action"
            detail={`${describeReminderAction(reminderAction)} · counted on this device only`}
          />
          <Text variant="caption" color="textMuted" style={{ paddingHorizontal: theme.spacing.md }}>
            The one metric this product is judged on: of the reminders that came due in the last{' '}
            {reminderAction.windowDays} days, how many led to the app being opened on the day. It is computed
            from {openDates.length} stored open date{openDates.length === 1 ? '' : 's'} — no timestamps, no
            device id, nothing sent.
          </Text>
          <Row icon="fact-check" label="Content review log" detail="Editorial console — not built yet" />
          {confirmWipe ? (
            <View style={{ rowGap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}>
              <Text variant="caption" color="textSecondary">
                This deletes every personal date on this device and cannot be undone. The catalogue and your
                settings stay. Nothing leaves the device either way.
              </Text>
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
            </View>
          ) : (
            <Row
              icon="delete-outline"
              label="Delete all personal dates"
              detail="Empties the local store so you can see the first-run state"
              onPress={() => setConfirmWipe(true)}
            />
          )}
        </Card>
      </View>
    </ScrollView>
  );
}
