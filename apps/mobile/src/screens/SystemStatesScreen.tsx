import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { SectionHeader } from '../components/SectionHeader';
import { StateView } from '../components/StateView';
import { InlineBanner } from '../components/InlineBanner';
import { PersonalDateCardSkeleton } from '../components/Skeleton';
import { Button } from '../components/Button';

/**
 * Internal screen: every system and edge state in one place, live.
 *
 * This is the merge of `code-15` (System & Edge States) and `code-28` (Web
 * System, Offline & Empty States) into the app. The export presented these as
 * static mock screens; here they are the real components that the rest of the
 * app renders, shown side by side so they can be reviewed and changed together.
 * It ships behind Settings → System & edge states and is not a user destination.
 */

function Specimen({
  label,
  note,
  children,
}: {
  label: string;
  note: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();

  return (
    <View style={{ rowGap: theme.spacing.xs }}>
      <View style={{ rowGap: 2 }}>
        <Text variant="overline" color="textMuted" style={{ textTransform: 'uppercase' }}>
          {label}
        </Text>
        <Text variant="caption" color="textMuted">
          {note}
        </Text>
      </View>
      <Card padded={false} style={{ padding: label.startsWith('Banner') ? theme.spacing.sm : 0 }}>
        {children}
      </Card>
    </View>
  );
}

export function SystemStatesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [dismissed, setDismissed] = React.useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: insets.bottom + theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h2">System &amp; edge states</Text>
        <Text variant="callout" color="textMuted">
          Internal screen. Each state is the component the app actually renders, not a mock — what
          you see here is what a user sees when the condition occurs.
        </Text>
      </View>

      <View style={{ rowGap: theme.spacing.md }}>
        <SectionHeader title="Connection" />
        {dismissed ? (
          <Text variant="caption" color="textMuted">
            Offline banner dismissed for this session.
          </Text>
        ) : (
          <Specimen
            label="Banner · offline"
            note="Shown on any screen when the device is offline. Says what still works."
          >
            <InlineBanner
              tone="offline"
              title="You're offline"
              body="Your saved dates and their ideas still open. Anything new waits until you reconnect."
              actionLabel="Try again"
              onAction={() => undefined}
              onDismiss={() => setDismissed(true)}
            />
          </Specimen>
        )}
        <Specimen
          label="Banner · stale cache"
          note="Content is readable but older than the refresh window. Never blocks the screen."
        >
          <InlineBanner
            tone="stale"
            title="Showing dates from 3 days ago"
            body="Observances rarely change. We'll refresh when you're back online."
            actionLabel="Refresh now"
            onAction={() => undefined}
          />
        </Specimen>
      </View>

      <View style={{ rowGap: theme.spacing.md }}>
        <SectionHeader title="Loading" />
        <Specimen
          label="Loading · skeleton"
          note="Placeholders that mirror the card they stand in for, so nothing jumps when data lands. Static under reduced motion."
        >
          <View style={{ rowGap: theme.spacing.sm, padding: theme.spacing.sm }}>
            <PersonalDateCardSkeleton />
            <PersonalDateCardSkeleton />
          </View>
        </Specimen>
      </View>

      <View style={{ rowGap: theme.spacing.md }}>
        <SectionHeader title="Nothing here yet" />
        <Specimen label="Empty · My Dates" note="The first-run state on a device with no personal dates.">
          <StateView
            icon="favorite-border"
            title="No dates yet"
            body="Add a birthday, an anniversary, or a day you want to remember. It stays on this device."
            actionLabel="Add your first date"
            onAction={() => undefined}
            secondaryLabel="Import from contacts later"
          />
        </Specimen>
        <Specimen label="Empty · Search" note="No match is not an error. Offer the nearest thing and a report route.">
          <StateView
            icon="search-off"
            title="Nothing matches “harvest”"
            body="Only 4 of 41 countries are covered so far. Try a month, a country, or a broader word."
            actionLabel="Browse December"
            onAction={() => undefined}
          />
        </Specimen>
      </View>

      <View style={{ rowGap: theme.spacing.md }}>
        <SectionHeader title="Failure and recovery" />
        <Specimen label="Error · service" note="Errors are text, an action, and a code — never colour alone.">
          <StateView
            icon="cloud-off"
            tone="offline"
            title="We couldn't reach the observance service"
            body="Your personal dates are unaffected. This only covers the world calendar."
            actionLabel="Try again"
            onAction={() => undefined}
            secondaryLabel="Keep using saved content"
            detail="MTD-503 · observance-index"
          />
        </Specimen>
        <Specimen
          label="Error · sync conflict"
          note="Two devices edited the same date. The user picks; we never merge silently."
        >
          <StateView
            icon="sync-problem"
            tone="error"
            title="Two versions of “Ada's birthday”"
            body="Edited on this phone on 8 Dec and on your other device on 9 Dec. Choose which to keep."
            actionLabel="Keep this phone's version"
            onAction={() => undefined}
            secondaryLabel="Keep the other device's"
          />
        </Specimen>
        <Specimen
          label="Permission · notifications denied"
          note="The shape shown in Settings when notifications are blocked. Reminders degrade to in-app only; nothing is lost."
        >
          <StateView
            icon="notifications-off"
            tone="neutral"
            title="Reminders are off"
            body="Notifications are blocked for Mark The Date. Dates still appear in the app — open Settings to allow reminders."
            actionLabel="Open notification settings"
            onAction={() => undefined}
            secondaryLabel="Not now"
          />
        </Specimen>
      </View>

      <Card tone="high">
        <Text variant="caption" color="textSecondary">
          Not built yet, and intentionally:
          payment failure states (nothing is sold), and empty-calendar onboarding (the calendar is
          seeded from content once the index ships). Each arrives with the feature that can produce
          it, so no state exists that cannot be reached.
        </Text>
      </Card>
    </ScrollView>
  );
}
