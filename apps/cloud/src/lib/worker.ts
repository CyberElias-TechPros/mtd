/**
 * The reminder worker's logic, minus the HTTP.
 *
 * It is idempotent by construction: a reminder's status moves to `sent` in the
 * same request that delivers it, so a re-run finds nothing due. Failures are per
 * channel and per subscription — one dead browser must not stop the email next
 * to it — and three strikes stops the retries.
 */
import type { Db } from './db';
import { reminderMessage, sendMail } from './mail';
import { dropSubscription, pushConfigured, sendPush, subscriptionsFor } from './push';
import { claimReminder, dueReminders, markFailed, markSent, type Reminder } from './reminders';
import { signedToken } from './tokens';

export interface Report {
  considered: number;
  sent: number;
  failed: number;
  skipped: number;
}

export function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // no secret configured means no worker, not an open one
  const header = request.headers.get('authorization') ?? '';
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  const query = new URL(request.url).searchParams.get('secret') ?? '';
  return bearer === secret || query === secret;
}

export function unsubscribeLink(reminderId: string): string {
  const secret = process.env.SESSION_SECRET ?? 'development-secret';
  const host = process.env.PUBLIC_API_HOST ?? 'api.mtd.name.ng';
  return `https://${host}/api/reminders/unsubscribe?token=${signedToken(secret, reminderId)}`;
}

export async function deliverReminder(db: Db, reminder: Reminder): Promise<'sent' | 'failed' | 'skipped'> {
  // Claim before looking at anything else. Losing the race is not a failure —
  // someone else is sending it, and sending it twice is the one outcome this
  // product must never produce.
  if (!(await claimReminder(db, reminder))) return 'skipped';

  const account = await db.get<{ email: string }>('SELECT email FROM accounts WHERE id = ?', [reminder.accountId]);
  if (!account) {
    await markFailed(db, reminder.id, 'account no longer exists');
    return 'failed';
  }

  if (reminder.channel === 'push') {
    if (!pushConfigured()) return 'skipped';
    const subscriptions = await subscriptionsFor(db, reminder.accountId);
    if (subscriptions.length === 0) {
      await markFailed(db, reminder.id, 'no push subscription for this account');
      return 'failed';
    }
    let delivered = 0;
    let lastError = 'every push subscription refused the message';
    for (const subscription of subscriptions) {
      const result = await sendPush(subscription, {
        title: reminder.label ?? 'A date you are tracking',
        body: 'Open Mark The Date.',
        url: 'https://mtd.name.ng/',
      });
      if (result.ok) delivered += 1;
      else {
        lastError = result.error;
        if (result.gone) await dropSubscription(db, subscription.id);
      }
    }
    if (delivered > 0) {
      await markSent(db, reminder.id);
      return 'sent';
    }
    await markFailed(db, reminder.id, lastError);
    return 'failed';
  }

  const sent = await sendMail(reminderMessage(account.email, reminder.label, reminder.fireAt, unsubscribeLink(reminder.id)));
  if (sent.ok) {
    await markSent(db, reminder.id);
    return 'sent';
  }
  await markFailed(db, reminder.id, sent.error ?? 'mail failed');
  return 'failed';
}

export async function runDue(db: Db, now = new Date()): Promise<Report> {
  const due = await dueReminders(db, now);
  const report: Report = { considered: due.length, sent: 0, failed: 0, skipped: 0 };
  for (const reminder of due) {
    const outcome = await deliverReminder(db, reminder);
    report[outcome] += 1;
  }
  return report;
}
