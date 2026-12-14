/**
 * Reminders: a time, a channel, and one optional word.
 *
 * This is the part of the product that needs a server at all — a browser cannot
 * wake itself up with the tab closed, and a calendar that forgets is not a
 * calendar. So the trade is narrow and deliberate: the server learns *when* to
 * speak and *how*, and learns *what about* only if the person types it into a
 * reminder they asked to receive by email or notification.
 */
import type { Db } from './db';
import { HttpError } from './http';
import { randomToken } from './tokens';

export type Channel = 'push' | 'email';
export type ReminderStatus = 'pending' | 'sent' | 'failed' | 'cancelled';

export interface Reminder {
  id: string;
  accountId: string;
  channel: Channel;
  fireAt: string;
  label: string | null;
  status: ReminderStatus;
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  /**
   * The client's own identifier for "this record, this occurrence".
   *
   * Returned, not just accepted, because a client that keeps the server in step
   * with its local store has to be able to tell which rows it already owns —
   * otherwise deleting a birthday cannot cancel the email that was scheduled for
   * it, and the schedule only ever grows.
   */
  dedupeKey: string | null;
  createdAt: string;
}

const MAX_LABEL = 120;
const MAX_AHEAD_DAYS = 730;
const MAX_ATTEMPTS = 3;

export function validateFireAt(value: unknown, now = new Date()): string {
  if (typeof value !== 'string') throw new HttpError(400, 'A reminder needs a time.', 'time_required');
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) throw new HttpError(400, 'That time is not a date.', 'time_invalid');
  if (when.getTime() <= now.getTime()) throw new HttpError(400, 'That time has already passed.', 'time_past');
  if (when.getTime() > now.getTime() + MAX_AHEAD_DAYS * 86_400_000) {
    throw new HttpError(400, 'Reminders go at most two years ahead.', 'time_too_far');
  }
  return when.toISOString();
}

export function validateLabel(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new HttpError(400, 'A label is text.', 'label_invalid');
  const label = value.trim();
  if (label.length === 0) return null;
  if (label.length > MAX_LABEL) throw new HttpError(400, `Keep the label under ${MAX_LABEL} characters.`, 'label_too_long');
  return label;
}

export interface NewReminder {
  channel: Channel;
  fireAt: string;
  label?: unknown;
  dedupeKey?: unknown;
}

export async function createReminder(db: Db, accountId: string, input: NewReminder): Promise<Reminder> {
  if (input.channel !== 'push' && input.channel !== 'email') {
    throw new HttpError(400, 'A reminder is delivered by push or by email.', 'channel_invalid');
  }
  const fireAt = validateFireAt(input.fireAt);
  const label = validateLabel(input.label);
  const dedupeKey =
    typeof input.dedupeKey === 'string' && input.dedupeKey.trim().length > 0
      ? input.dedupeKey.trim().slice(0, 200)
      : null;

  const existing = dedupeKey
    ? await db.get<{ id: string }>('SELECT id FROM reminders WHERE account_id = ? AND dedupe_key = ?', [
        accountId,
        dedupeKey,
      ])
    : null;
  // Idempotent by key: the app re-sending the same schedule is not an error and
  // must not produce two notifications.
  if (existing) return (await reminderById(db, accountId, existing.id)) as Reminder;

  const id = randomToken(16);
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO reminders (id, account_id, channel, fire_at, label, status, attempts, dedupe_key, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', 0, ?, ?)`,
    [id, accountId, input.channel, fireAt, label, dedupeKey, now],
  );
  return (await reminderById(db, accountId, id)) as Reminder;
}

function toReminder(row: Record<string, unknown>): Reminder {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    channel: row.channel as Channel,
    fireAt: String(row.fire_at),
    label: row.label === null || row.label === undefined ? null : String(row.label),
    status: row.status as ReminderStatus,
    attempts: Number(row.attempts ?? 0),
    lastError: row.last_error === null || row.last_error === undefined ? null : String(row.last_error),
    sentAt: row.sent_at === null || row.sent_at === undefined ? null : String(row.sent_at),
    dedupeKey: row.dedupe_key === null || row.dedupe_key === undefined ? null : String(row.dedupe_key),
    createdAt: String(row.created_at),
  };
}

export async function reminderById(db: Db, accountId: string, id: string): Promise<Reminder | null> {
  const row = await db.get('SELECT * FROM reminders WHERE id = ? AND account_id = ?', [id, accountId]);
  return row ? toReminder(row) : null;
}

/**
 * The account's reminders, a page at a time.
 *
 * The first version returned the earliest 100 and no more, while the create
 * endpoint allows 500 pending rows. A client that reconciles against what it can
 * see therefore could not delete a reminder that sorted beyond the first page:
 * the date was gone from the phone and the email kept arriving. Pagination is
 * the fix, and `total` lets a caller prove it has seen everything.
 */
export async function listReminders(db: Db, accountId: string, limit = 200, offset = 0): Promise<Reminder[]> {
  const rows = await db.all('SELECT * FROM reminders WHERE account_id = ? ORDER BY fire_at ASC LIMIT ? OFFSET ?', [
    accountId,
    limit,
    offset,
  ]);
  return rows.map(toReminder);
}

export async function countReminders(db: Db, accountId: string): Promise<number> {
  const row = await db.get<{ count: number }>('SELECT COUNT(*) AS count FROM reminders WHERE account_id = ?', [
    accountId,
  ]);
  return Number(row?.count ?? 0);
}

export async function cancelReminder(db: Db, accountId: string, id: string): Promise<boolean> {
  const row = await db.get<{ status: string }>('SELECT status FROM reminders WHERE id = ? AND account_id = ?', [
    id,
    accountId,
  ]);
  if (!row) return false;
  if (row.status === 'pending') {
    await db.run("UPDATE reminders SET status = 'cancelled' WHERE id = ? AND account_id = ?", [id, accountId]);
  }
  return true;
}

/** Everything due at or before `now`, oldest first, that still has attempts left. */
export async function dueReminders(db: Db, now = new Date(), limit = 100): Promise<Reminder[]> {
  const rows = await db.all(
    "SELECT * FROM reminders WHERE status = 'pending' AND fire_at <= ? AND attempts < ? ORDER BY fire_at ASC LIMIT ?",
    [now.toISOString(), MAX_ATTEMPTS, limit],
  );
  return rows.map(toReminder);
}

/**
 * Take one reminder for delivery, and say whether we won it.
 *
 * `dueReminders` only *finds* work. Two schedulers run against this table —
 * Supabase `pg_cron` every minute and the daily Vercel cron — and both can find
 * the same row within the same second, which without a claim would mean two
 * emails for one birthday. The guard is the `attempts = ?` in the WHERE clause:
 * it is the value we read, so the first update moves it and every other racer
 * finds nothing left to match. One row changed means one worker owns it.
 *
 * Counting the attempt here rather than after delivery also means a worker
 * killed mid-send has already spent one of its three strikes, so a poison
 * reminder cannot be retried for ever.
 */
export async function claimReminder(db: Db, reminder: Pick<Reminder, 'id' | 'attempts'>): Promise<boolean> {
  const result = await db.run(
    "UPDATE reminders SET attempts = attempts + 1 WHERE id = ? AND status = 'pending' AND attempts = ?",
    [reminder.id, reminder.attempts],
  );
  return result.changes === 1;
}

/** The attempt was counted by `claimReminder`; this only records the outcome. */
export async function markSent(db: Db, id: string, at = new Date()): Promise<void> {
  await db.run("UPDATE reminders SET status = 'sent', sent_at = ? WHERE id = ?", [at.toISOString(), id]);
}

export async function markFailed(db: Db, id: string, error: string): Promise<void> {
  // Three strikes, then a row stops being retried rather than emailing a person
  // every five minutes forever. The strike was counted by the claim, so this
  // reads `attempts` rather than incrementing it — counting twice here would
  // burn a reminder after two failures and call it three.
  await db.run(
    `UPDATE reminders
       SET last_error = ?,
           status = CASE WHEN attempts >= ? THEN 'failed' ELSE 'pending' END
     WHERE id = ?`,
    [error.slice(0, 300), MAX_ATTEMPTS, id],
  );
}

export const REMINDER_LIMITS = { maxLabel: MAX_LABEL, maxAheadDays: MAX_AHEAD_DAYS, maxAttempts: MAX_ATTEMPTS };
