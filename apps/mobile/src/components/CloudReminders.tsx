/**
 * Reminders that arrive when the app is not open.
 *
 * This is the only part of the interface that talks to a server, and it is
 * shaped like a promise rather than a feature: it says what leaves the device
 * before anything does, it is off until asked, and the button that turns it off
 * deletes the schedule rather than pausing it.
 *
 * On Android the section does not exist at all (`cloudAvailable()` is false),
 * because the token-and-encryption work for the native client is not done and a
 * switch that cannot keep its word is worse than no switch.
 */
import React from 'react';
import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';
import { TextField } from './TextField';
import { InlineBanner } from './InlineBanner';
import {
  cloudAvailable,
  cloudSession,
  requestSignInLink,
  scheduleCloudReminders,
  signOutOfCloud,
} from '../platform/cloud';
import { cloudRemindersFor } from '../domain/cloudSchedule';
import type { PersonalDate } from '../domain/personalDate';

type Status = 'checking' | 'signedOut' | 'signedIn' | 'sending' | 'sent' | 'error';

export function CloudReminders({ records }: { records: readonly PersonalDate[] }) {
  const theme = useTheme();
  const [status, setStatus] = React.useState<Status>('checking');
  const [email, setEmail] = React.useState('');
  const [accountEmail, setAccountEmail] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!cloudAvailable()) return;
    let live = true;
    void cloudSession().then((session) => {
      if (!live) return;
      setAccountEmail(session.signedIn ? (session.account?.email ?? null) : null);
      setStatus(session.signedIn ? 'signedIn' : 'signedOut');
    });
    return () => {
      live = false;
    };
  }, []);

  if (!cloudAvailable()) return null;

  const drafts = cloudRemindersFor(records);
  const withReminders = records.filter((record) => record.reminderDaysBefore !== null).length;

  async function sendLink() {
    setStatus('sending');
    setMessage(null);
    try {
      await requestSignInLink(email.trim());
      setStatus('sent');
      setMessage(
        `If ${email.trim()} can receive mail, the link is on its way. It works once, for 30 minutes.`,
      );
    } catch (cause) {
      setStatus('error');
      setMessage(cause instanceof Error ? cause.message : 'That did not work. Try again.');
    }
  }

  async function send() {
    setStatus('sending');
    setMessage(null);
    try {
      const count = await scheduleCloudReminders(drafts);
      setStatus('signedIn');
      setMessage(
        count === 0
          ? 'Nothing to schedule yet — add a date with a reminder lead and it will go out at 08:00 the day it lands.'
          : `${count} reminder${count === 1 ? '' : 's'} scheduled. Each one carries the date’s name and the time — nothing else.`,
      );
    } catch (cause) {
      setStatus('error');
      setMessage(cause instanceof Error ? cause.message : 'The schedule could not be sent.');
    }
  }

  async function turnOff() {
    setStatus('sending');
    try {
      await signOutOfCloud();
      setAccountEmail(null);
      setMessage('Signed out, and every reminder held for you was deleted.');
      setStatus('signedOut');
    } catch (cause) {
      setStatus('error');
      setMessage(cause instanceof Error ? cause.message : 'Could not sign out.');
    }
  }

  return (
    <View style={{ rowGap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.sm }}>
        <MaterialIcons name="mark-email-read" size={20} color={theme.colors.teal} />
        <Text variant="h3">Reminders with the app closed</Text>
      </View>

      <Text variant="caption" color="textSecondary">
        Your phone schedules the reminders you already have. This adds an email for the ones that matter when
        the tab is closed — it stores the time and the date’s name, and nothing else about it. No account, no
        password: a link signs you in.
      </Text>

      {status === 'checking' ? (
        <Text variant="caption" color="textMuted">
          Checking…
        </Text>
      ) : null}

      {status === 'signedOut' || status === 'sending' || status === 'sent' || status === 'error' ? (
        <>
          <TextField
            label="Email for reminders"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
          />
          <Button
            label="Email me a sign-in link"
            icon="send"
            variant="secondary"
            loading={status === 'sending'}
            disabled={email.trim().length < 5}
            onPress={() => void sendLink()}
          />
        </>
      ) : null}

      {status === 'signedIn' && accountEmail ? (
        <>
          <Text variant="caption" color="textMuted">
            Signed in as {accountEmail}.{' '}
            {withReminders === 0
              ? 'None of your dates has a reminder lead yet, so there is nothing to send.'
              : `${drafts.length} of ${withReminders} will go out next.`}
          </Text>
          <Button
            label={
              drafts.length === 0
                ? 'Send this schedule'
                : `Send ${drafts.length} reminder${drafts.length === 1 ? '' : 's'}`
            }
            icon="cloud-upload"
            onPress={() => void send()}
          />
          <Button label="Turn off and delete them" variant="ghost" onPress={() => void turnOff()} />
        </>
      ) : null}

      {message ? (
        <InlineBanner
          tone={status === 'error' ? 'error' : 'info'}
          title={message}
          onDismiss={() => setMessage(null)}
        />
      ) : null}
    </View>
  );
}
