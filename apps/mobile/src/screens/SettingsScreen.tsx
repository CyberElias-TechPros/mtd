import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionHeader } from '../components/SectionHeader';

type RowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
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
      <Ionicons name={icon} size={20} color={theme.colors.textSecondary} />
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
        <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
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
  const [observances, setObservances] = React.useState(true);
  const [personalReminders, setPersonalReminders] = React.useState(true);
  const [analytics, setAnalytics] = React.useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        padding: theme.spacing.md,
        paddingBottom: theme.spacing.giant,
        rowGap: theme.spacing.lg,
      }}
    >
      <View>
        <SectionHeader title="Region and language" />
        <Card>
          <Row icon="globe-outline" label="Country" detail="Nigeria" />
          <Row icon="language-outline" label="Language" detail="English (United Kingdom)" />
          <Row icon="time-outline" label="Time zone" detail="Automatic — West Africa Time" />
        </Card>
      </View>

      <View>
        <SectionHeader title="Notifications" />
        <Card>
          <Row
            icon="notifications-outline"
            label="Personal reminders"
            detail="Local notifications, scheduled on this device"
            value={personalReminders}
            onValueChange={setPersonalReminders}
          />
          <Row
            icon="calendar-outline"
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
          <Row icon="phone-portrait-outline" label="Where my data lives" detail="Personal dates on this device only" />
          <Row icon="download-outline" label="Export my data" detail="Available even with no account" />
          <Row
            icon="analytics-outline"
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
            <Text variant="h3">Mark The Date</Text>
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
    </ScrollView>
  );
}
