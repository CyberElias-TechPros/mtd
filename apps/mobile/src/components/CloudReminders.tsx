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
  CloudError,
  cancelAllCloudReminders,
  cloudAvailable,
  cloudSession,
  deleteCloudAccount,
  reconcileCloudReminders,
  requestSignInLink,
  signOutOfCloud,
} from '../platform/cloud';
import { cloudRemindersFor } from '../domain/cloudSchedule';
import type { PersonalDate } from '../domain/personalDate';

type Status = 'checking' | 'signedOut' | 'signedIn' | 'sending' | 'sent' | 'error' | 'unreachable';

export function CloudReminders({ records }: { records: readonly PersonalDate[] }) {
  const theme = useTheme();
  const [status, setStatus] = React.useState<Status>('checking');
  const [email, setEmail] = React.useState('');
  const [accountEmail, setAccountEmail] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  /**
   * One place that asks the server who we are, so a retry after an outage is the
   * same code path as the first check.
   */
  const check = React.useCallback(async () => {
    const session = await cloudSession();
    if (!session.reachable) {
      setStatus('unreachable');
      setMessage(session.error ?? 'The reminders server could not be reached.');
      return;
    }
    if (session.error) {
      // The server answered, but not usefully. Say what it said rather than
      // pretending nobody is signed in.
      setStatus('error');
      setMessage(session.error);
      return;
    }
    setAccountEmail(session.signedIn ? (session.account?.email ?? null) : null);
    setStatus(session.signedIn ? 'signedIn' : 'signedOut');
  }, []);

  React.useEffect(() => {
    if (!cloudAvailable()) return;
    let live = true;
    void cloudSession().then((session) => {
      if (!live) return;
      if (!session.reachable) {
        setStatus('unreachable');
        setMessage(session.error ?? 'The reminders server could not be reached.');
        return;
      }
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

  /** A 401 is not an error to retry: the link expired, and a new one answers it. */
  function expired(cause: unknown): boolean {
    if (!(cause instanceof CloudError) || cause.status !== 401) return false;
    setAccountEmail(null);
    setStatus('signedOut');
    setMessage('That sign-in has expired. Ask for a new link — the schedule is still yours.');
    return true;
  }

  async function sendLink() {
    setStatus('sending');
    setMessage(null);
    try {
      await requestSignInLink(email.trim(), '/settings');
      setStatus('sent');
      setMessage(
        `If ${email.trim()} can receive mail, the link is on its way. It works once, for 30 minutes, and it brings you back to this screen.`,
      );
    } catch (cause) {
      if (cause instanceof CloudError) {
        setStatus('error');
        setMessage(cause.message);
        return;
      }
      setStatus('unreachable');
      setMessage('The reminders server could not be reached. Nothing was sent.');
    }
  }

  async function send() {
    setStatus('sending');
    setMessage(null);
    try {
      const result = await reconcileCloudReminders(drafts);
      setStatus('signedIn');

      if (result.scheduled === 0 && result.removed === 0) {
        setMessage(
          drafts.length === 0
            ? 'Nothing to schedule yet — turn on a reminder for a date and it will be emailed the morning it lands.'
            : 'Already up to date. Every reminder on this device is held on the server.',
        );
        return;
      }

      const parts: string[] = [];
      if (result.scheduled > 0)
        parts.push(`${result.scheduled} reminder${result.scheduled === 1 ? '' : 's'} scheduled`);
      if (result.removed > 0) parts.push(`${result.removed} deleted because the date changed or went`);
      setMessage(`${parts.join(', and ')}. Each one carries the date’s name and the time — nothing else.`);
    } catch (cause) {
      if (expired(cause)) return;
      if (cause instanceof CloudError) {
        setStatus('error');
        setMessage(cause.message);
        return;
      }
      setStatus('unreachable');
      setMessage('The schedule could not be sent. Nothing changed on the device.');
    }
  }

  /**
   * Off means deleted, not paused.
   *
   * The schedule is cancelled *before* the session is dropped, because the
   * delete needs the session and the previous order signed out first — leaving
   * every reminder on the server to be emailed after the interface had said they
   * were gone. If the delete fails, the session is kept so the person can press
   * it again; signing out on a failure would strand the reminders with no way
   * back in.
   */
  async function turnOff() {
    setStatus('sending');
    setMessage(null);
    try {
      const removed = await cancelAllCloudReminders();
      await signOutOfCloud();
      setAccountEmail(null);
      setStatus('signedOut');
      setMessage(
        removed === 0
          ? 'Signed out. There was nothing held on the server to delete.'
          : `Signed out, and ${removed} reminder${removed === 1 ? '' : 's'} deleted from the server.`,
      );
    } catch (cause) {
      if (expired(cause)) return;
      setStatus('signedIn');
      setMessage(
        cause instanceof Error
          ? `${cause.message} Nothing was deleted — try again, or sign out from the email link.`
          : 'The reminders could not be deleted, so you are still signed in. Try again.',
      );
    }
  }

  /**
   * Quitting entirely: the account and everything on the server.
   *
   * Two presses, because it is not reversible and it is not a pause. The local
   * dates stay where they are — this deletes the copy that left the device,
   * which is the only copy a person cannot see.
   */
  async function deleteAccount() {
    setStatus('sending');
    setMessage(null);
    try {
      await deleteCloudAccount();
      setAccountEmail(null);
      setConfirmDelete(false);
      setStatus('signedOut');
      setMessage(
        'Deleted. The account, the schedule and anything held on the server are gone. Your dates on this device are untouched.',
      );
    } catch (cause) {
      if (expired(cause)) return;
      setConfirmDelete(false);
      setStatus('signedIn');
      setMessage(
        cause instanceof Error
          ? `${cause.message} Nothing was deleted — you are still signed in.`
          : 'The account could not be deleted. Nothing changed.',
      );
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

      {status === 'unreachable' ? (
        <InlineBanner
          tone="error"
          title="The reminders server cannot be reached"
          body="Your dates and the reminders your phone scheduled are unaffected. The email schedule is paused until it answers."
          actionLabel="Try again"
          onAction={() => void check()}
        />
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

          {confirmDelete ? (
            <View style={{ rowGap: theme.spacing.xs, paddingTop: theme.spacing.xs }}>
              <InlineBanner
                tone="error"
                title="Delete the account and everything on the server?"
                body="The account, its sessions, the schedule and any stored backup are removed. Your dates on this device stay exactly where they are. This cannot be undone."
              />
              <Button
                label="Yes, delete the server copy"
                variant="destructive"
                onPress={() => void deleteAccount()}
              />
              <Button label="Keep it" variant="ghost" onPress={() => setConfirmDelete(false)} />
            </View>
          ) : (
            <Button
              label="Delete my account on the server"
              variant="ghost"
              onPress={() => setConfirmDelete(true)}
            />
          )}
        </>
      ) : null}

      {message ? (
        <InlineBanner
          tone={status === 'error' || status === 'unreachable' ? 'error' : 'info'}
          title={message}
          onDismiss={() => setMessage(null)}
        />
      ) : null}
    </View>
  );
}
