/**
 * The reminder worker's logic, minus the HTTP.
 *
 * It is idempotent by construction: a reminder's status moves to `sent` in the
 * same request that delivers it, so a re-run finds nothing due. Failures are per
 * channel and per subscription — one dead browser must not stop the email next
 * to it — and three strikes stops the retries.
 */
import { HttpError } from "./http";
import type { Db } from "./db";
import { reminderMessage, sendMail } from "./mail";
import {
  dropSubscription,
  pushConfigured,
  sendPush,
  subscriptionsFor,
} from "./push";
import {
  claimReminder,
  dueReminders,
  markFailed,
  markSent,
  type Reminder,
} from "./reminders";
import { sweepIfDue } from "./retention";
import { markWorkerRun } from "./runtime";
import { safeEqual, signedToken } from "./tokens";

export interface Report {
  considered: number;
  sent: number;
  failed: number;
  skipped: number;
  /** Present only on the run that also swept; `null` when it was not due. */
  swept: Awaited<ReturnType<typeof sweepIfDue>>;
}

export function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // no secret configured means no worker, not an open one
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  if (!bearer) return false;
  // Constant time, because a secret compared with `===` leaks its prefix to
  // anyone who can measure a response. The query-string carrier is gone: a
  // secret in a URL ends up in proxy logs, CDN logs and browser history, which
  // is three places a secret should never be.
  return safeEqual(bearer, secret);
}

/**
 * The "stop these emails" link.
 *
 * If `SESSION_SECRET` is absent this throws rather than falling back to a
 * literal in the repository — a deployment that lost its secret would otherwise
 * sign links anyone who has read the source can forge. The caller marks the
 * reminder failed with the reason, so the failure is visible on the row and in
 * `/api/health`, not silent.
 */
export function unsubscribeLink(reminderId: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret)
    throw new HttpError(
      503,
      "No SESSION_SECRET: reminder email cannot be signed.",
      "unsubscribe_unconfigured",
    );
  const host = process.env.PUBLIC_API_HOST ?? "api.mtd.name.ng";
  return `https://${host}/api/reminders/unsubscribe?token=${signedToken(secret, reminderId)}`;
}

export async function deliverReminder(
  db: Db,
  reminder: Reminder,
): Promise<"sent" | "failed" | "skipped"> {
  // Claim before looking at anything else. Losing the race is not a failure —
  // someone else is sending it, and sending it twice is the one outcome this
  // product must never produce.
  if (!(await claimReminder(db, reminder))) return "skipped";

  const account = await db.get<{ email: string }>(
    "SELECT email FROM accounts WHERE id = ?",
    [reminder.accountId],
  );
  if (!account) {
    await markFailed(db, reminder.id, "account no longer exists");
    return "failed";
  }

  if (reminder.channel === "push") {
    if (!pushConfigured()) return "skipped";
    const subscriptions = await subscriptionsFor(db, reminder.accountId);
    if (subscriptions.length === 0) {
      await markFailed(
        db,
        reminder.id,
        "no push subscription for this account",
      );
      return "failed";
    }
    let delivered = 0;
    let lastError = "every push subscription refused the message";
    for (const subscription of subscriptions) {
      const result = await sendPush(subscription, {
        title: reminder.label ?? "A date you are tracking",
        body: "Open Mark The Date.",
        url: "https://mtd.name.ng/",
      });
      if (result.ok) delivered += 1;
      else {
        lastError = result.error;
        if (result.gone) await dropSubscription(db, subscription.id);
      }
    }
    if (delivered > 0) {
      await markSent(db, reminder.id);
      return "sent";
    }
    await markFailed(db, reminder.id, lastError);
    return "failed";
  }

  // A missing signing secret is a deployment fault, not a per-reminder one: the
  // reminder still fails (so the row says why) but it must not throw and abort
  // the rest of the batch.
  let sent: { ok: boolean; error?: string };
  try {
    sent = await sendMail(
      reminderMessage(
        account.email,
        reminder.label,
        reminder.fireAt,
        unsubscribeLink(reminder.id),
      ),
    );
  } catch (error) {
    await markFailed(
      db,
      reminder.id,
      error instanceof Error
        ? error.message
        : "unsubscribe link could not be signed",
    );
    return "failed";
  }
  if (sent.ok) {
    await markSent(db, reminder.id);
    return "sent";
  }
  await markFailed(db, reminder.id, sent.error ?? "mail failed");
  return "failed";
}

export async function runDue(db: Db, now = new Date()): Promise<Report> {
  // Recorded before the work and again after it, so a run that hangs still
  // leaves a trace of the attempt and a completed run is distinguishable from a
  // started one by the age in `/api/health`.
  await markWorkerRun(db, now);
  const due = await dueReminders(db, now);
  const report: Report = {
    considered: due.length,
    sent: 0,
    failed: 0,
    skipped: 0,
    swept: null,
  };
  for (const reminder of due) {
    const outcome = await deliverReminder(db, reminder);
    report[outcome] += 1;
  }
  // Housekeeping last, so a slow sweep can never delay a delivery, and inside a
  // try/catch that cannot fail the run: the report says what was cleaned, and a
  // failed sweep just means the next hour tries again.
  report.swept = await sweepIfDue(db, new Date());
  await markWorkerRun(db, new Date());
  return report;
}
