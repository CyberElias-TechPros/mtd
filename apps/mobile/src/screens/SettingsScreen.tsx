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
import { Button } from '../components/Button';

type RowProps = {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  detail?: string;
  value?: boolean;
  onValueChange?: (v: boolean) => void;
  onPress?: () => void;
};

function Row({ icon, label, detail, value, onValueChange, onPress }: RowProps) {
  const theme = useTheme();
  const interactive = onValueChange !== undefined || onPress !== undefined;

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
      <MaterialIcons name={icon} size={20} color={theme.colors.textSecondary} />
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
          accessibilityLabel={label}
          trackColor={{ true: theme.colors.brand, false: theme.colors.borderDefault }}
        />
      ) : interactive ? (
        <MaterialIcons name="chevron-right" size={20} color={theme.colors.textMuted} />
      ) : null}
    </View>
  );

  if (onPress && onValueChange === undefined) {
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
  const [observances, setObservances] = React.useState(true);
  const [personalReminders, setPersonalReminders] = React.useState(true);
  const [analytics, setAnalytics] = React.useState(false);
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
            detail="Local notifications, scheduled on this device"
            value={personalReminders}
            onValueChange={setPersonalReminders}
          />
          <Row
            icon="calendar-today"
            label="Observance nudges"
            detail="Off by default. No daily pings for their own sake"
            value={observances}
            onValueChange={setObservances}
          />
        </Card>
      </View>

      <View>
        <SectionHeader title="Privacy" />
        <Card>
          <Row icon="phone-android" label="Where my data lives" detail="Personal dates on this device only" />
          <Row icon="download" label="Export my data" detail="Available even with no account" />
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

      <View>
        <SectionHeader title="Internal" />
        <Card>
          <Row
            icon="tune"
            label="System & edge states"
            detail="Offline, empty, error, conflict, and permission states, live"
            onPress={() => navigation.navigate('SystemStates')}
          />
          <Row icon="fact-check" label="Content verification log" detail="Editorial console — not built yet" />
          {confirmWipe ? (
            <View style={{ rowGap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}>
              <Text variant="caption" color="textSecondary">
                This deletes every personal date on this device, including the samples, and will not
                restore them. Nothing leaves the device either way.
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
