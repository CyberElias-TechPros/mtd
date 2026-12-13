import React from 'react';
import { AccessibilityInfo, Animated, Easing, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { layout } from '../theme/tokens';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { InlineBanner } from '../components/InlineBanner';
import { Aurora } from '../components/Aurora';
import { BrandMark } from '../components/BrandMark';
import { useReminders } from '../hooks/useReminders';
import type { PermissionState } from '../notifications/scheduler';
import { NATIVE_DRIVER } from '../utils/animation';

type Step = {
  eyebrow: string;
  title: string;
  body: string;
};

const STEPS: readonly Step[] = [
  {
    eyebrow: 'One · what it keeps',
    title: 'Two kinds of day.',
    body: 'Yours: birthdays, anniversaries, memorials — with a reminder you choose. And the world’s: observances from twenty countries, each with its source and the date it was last reviewed.',
  },
  {
    eyebrow: 'Two · reminders',
    title: 'A nudge, before the day.',
    body: 'Reminders are off until you turn them on here. If you allow notifications, one is scheduled on this device at 09:00 — nothing is sent to a server, and nothing else is ever scheduled.',
  },
  {
    eyebrow: 'Three · where they live',
    title: 'On this device, and nowhere else.',
    body: 'No account, no sync, no analytics. Your dates sit in the app’s own storage, and the only copy that ever leaves is the one you export yourself from Settings.',
  },
];

/**
 * First run.
 *
 * Three screens, in the order the questions actually arise: what is this, may I
 * notify you, and where does my data go. The middle one is the only screen in
 * the app that can cause a permission dialog, and it only does so when a button
 * is pressed — asking on launch is how an app earns a permanent "deny".
 *
 * Skipping is allowed at every step and is indistinguishable from finishing,
 * because a flow you cannot leave is a flow people resent rather than read.
 */
export function OnboardingScreen({ onFinish }: { onFinish: (intent: 'home' | 'dates') => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reminders = useReminders();

  const [step, setStep] = React.useState(0);
  const [asking, setAsking] = React.useState(false);

  const progress = React.useRef(new Animated.Value(1)).current;
  const current: Step = STEPS[step] ?? STEPS[0] ?? { eyebrow: '', title: '', body: '' };

  // Each step arrives rather than appears. Reduced motion gets the same
  // content, already in place.
  React.useEffect(() => {
    if (theme.reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: theme.motion.transition,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [step, progress, theme.motion.transition, theme.reduceMotion]);

  // A screen change is silent to a screen reader otherwise: the content under
  // the finger changes while focus stays where it was.
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    AccessibilityInfo.announceForAccessibility(`Step ${step + 1} of ${STEPS.length}. ${current.title}`);
  }, [step, current.title]);

  const last = step === STEPS.length - 1;

  const advance = () => {
    if (last) {
      onFinish('dates');
      return;
    }
    setStep((value) => Math.min(value + 1, STEPS.length - 1));
  };

  const goBack = () => setStep((value) => Math.max(value - 1, 0));

  const askForReminders = async () => {
    setAsking(true);
    try {
      await reminders.setEnabled(true);
    } finally {
      setAsking(false);
    }
  };

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <Aurora variant="mixed" height={560} />

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.lg,
          paddingHorizontal: theme.spacing.pageMargin,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: layout.appMaxWidth, alignSelf: 'center', flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
            <BrandMark size={30} accessibilityLabel="Mark The Date" />
            <Text variant="label" color="textPrimary" style={{ flex: 1 }}>
              Mark The Date
            </Text>
            <Button label="Skip" variant="ghost" size="sm" onPress={() => onFinish('home')} />
          </View>

          <Animated.View
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingVertical: theme.spacing.xl,
              opacity: progress,
              transform: [{ translateY }],
            }}
          >
            <Text variant="eyebrow" color="brandStrong">
              {current.eyebrow.toUpperCase()}
            </Text>
            <Text
              variant="display"
              accessibilityRole="header"
              style={{ marginTop: theme.spacing.xs, marginBottom: theme.spacing.sm }}
            >
              {current.title}
            </Text>
            <Text variant="bodyLg" color="textSecondary">
              {current.body}
            </Text>

            <View style={{ marginTop: theme.spacing.lg }}>
              {step === 0 ? <TwoHalves /> : null}
              {step === 1 ? (
                <ReminderChoice
                  state={{
                    enabled: reminders.enabled,
                    permission: reminders.permission,
                    error: reminders.error,
                    asking,
                  }}
                  onAllow={() => void askForReminders()}
                  onOpenSettings={() => void reminders.openSettings()}
                />
              ) : null}
              {step === 2 ? <WhereTheyLive /> : null}
            </View>
          </Animated.View>

          <View
            accessible
            accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              columnGap: theme.spacing.xxs,
              marginBottom: theme.spacing.md,
            }}
          >
            {STEPS.map((item, index) => (
              <View
                key={item.eyebrow}
                style={{
                  width: index === step ? 22 : 7,
                  height: 7,
                  borderRadius: theme.radius.pill,
                  backgroundColor: index === step ? theme.colors.brand : theme.colors.borderDefault,
                }}
              />
            ))}
          </View>

          <View style={{ rowGap: theme.spacing.xs }}>
            <Button
              label={last ? 'Add my first date' : 'Next'}
              icon="arrow-forward"
              onPress={advance}
              fullWidth
            />
            {last ? (
              <Button label="Just open the app" variant="ghost" onPress={() => onFinish('home')} fullWidth />
            ) : step > 0 ? (
              <Button label="Back" variant="ghost" onPress={goBack} fullWidth />
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* ---------------------------------------------------------------- */
/* The three illustrations: small, made of the same parts as the app */
/* ---------------------------------------------------------------- */

function TwoHalves() {
  const theme = useTheme();
  return (
    <Card variant="quiet" style={{ rowGap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
        <Chip label="Yours" size="sm" dot />
        <Text variant="caption" color="textMuted" style={{ flex: 1 }} numberOfLines={1}>
          Ada’s birthday · 14 Dec · reminds you 3 days before
        </Text>
      </View>
      <View style={{ height: 1, backgroundColor: theme.colors.borderSubtle }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
        <Chip label="The world’s" size="sm" dot icon="public" />
        <Text variant="caption" color="textMuted" style={{ flex: 1 }} numberOfLines={1}>
          Human Rights Day · 10 Dec · source and review date
        </Text>
      </View>
    </Card>
  );
}

function ReminderChoice({
  state,
  onAllow,
  onOpenSettings,
}: {
  state: {
    enabled: boolean | null;
    permission: PermissionState | 'unknown';
    error: string | null;
    asking: boolean;
  };
  onAllow: () => void;
  onOpenSettings: () => void;
}) {
  const theme = useTheme();

  if (state.permission === 'unsupported') {
    return (
      <InlineBanner
        tone="info"
        title="This browser cannot deliver them"
        body="A notification can only arrive while the tab is open, which is not a reminder. The Android app delivers them — this copy is otherwise the same."
      />
    );
  }

  if (state.enabled) {
    return (
      <Card variant="quiet">
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.accentFill,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="check" size={18} color={theme.colors.accentText} />
          </View>
          <View style={{ flex: 1, rowGap: 1 }}>
            <Text variant="titleMd">Reminders are on</Text>
            <Text variant="caption" color="textMuted">
              At 09:00, on the lead time you set for each date. Off for every date you mark “No reminder”.
            </Text>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <View style={{ rowGap: theme.spacing.sm }}>
      <Button
        label={state.asking ? 'Asking…' : 'Turn on reminders'}
        icon="notifications-none"
        loading={state.asking}
        onPress={onAllow}
        fullWidth
      />
      {state.permission === 'denied' ? (
        <InlineBanner
          tone="error"
          title="Notifications are blocked for this app"
          body="Android will not ask again. Allow them in system settings, then turn reminders on in Settings."
          actionLabel="Open settings"
          onAction={onOpenSettings}
        />
      ) : null}
      {state.error && state.permission !== 'denied' ? (
        <InlineBanner tone="info" title="Not turned on" body={state.error} />
      ) : null}
      <Text variant="caption" color="textMuted" align="center">
        You can turn this off at any time, and nothing is scheduled until you do.
      </Text>
    </View>
  );
}

function WhereTheyLive() {
  const theme = useTheme();
  const rows: { icon: React.ComponentProps<typeof MaterialIcons>['name']; label: string }[] = [
    { icon: 'person-off', label: 'No account, no sign-in, no profile' },
    { icon: 'cloud-off', label: 'No server to sync to, and nothing uploaded' },
    { icon: 'insights', label: 'No analytics and no third-party SDK' },
    { icon: 'save-alt', label: 'A copy you export is the only way data leaves' },
  ];

  return (
    <Card variant="quiet" style={{ rowGap: theme.spacing.sm }}>
      {rows.map((row) => (
        <View
          key={row.label}
          style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}
        >
          <MaterialIcons name={row.icon} size={17} color={theme.colors.teal} />
          <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
            {row.label}
          </Text>
        </View>
      ))}
    </Card>
  );
}
