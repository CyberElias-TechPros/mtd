/**
 * The housekeeping the worker does while it is already awake.
 *
 * Three tables grow for ever without this, and all three are the kind that
 * nobody notices until the database is expensive:
 *
 *  - `magic_links`: one row per sign-in attempt. Used rows are dead weight after
 *    a week; unused ones expire in thirty minutes.
 *  - `sessions`: one row per sign-in, per device, for sixty days. Expired and
 *    revoked rows answer nothing.
 *  - `vault_history`: a ring buffer the server maintains. It says "the last few
 *    snapshots" and nothing enforced that, so it was every snapshot ever written.
 *
 * Plus the reminder log (`sent`/`failed` rows older than a quarter) and the audit
 * log (kept for a year, because that is the longest anybody asks "who did that?"
 * of a console with one user).
 *
 * **What is deliberately not swept:** anything a person can still see. A
 * reminder that is `pending` stays however old it is — it is late, not garbage —
 * and no account row is ever touched. Deletion is `DELETE /api/account`, a
 * decision, not a maintenance window.
 *
 * It runs at most once an hour, marked in `runtime_state`, because it is cheap
 * but not free and the worker ticks every minute.
 */
import type { Db } from "./db";

/** How long a finished row is kept. One place, so the numbers can be argued with. */
export const RETENTION = {
  magicLinkDays: 7,
  sessionDays: 7,
  reminderDays: 90,
  auditDays: 365,
  vaultVersions: 20,
} as const;

export const RETENTION_LAST_RUN = "retention.last_run";
const SWEEP_INTERVAL_MINUTES = 60;

export interface Sweep {
  magicLinks: number;
  sessions: number;
  reminders: number;
  vaultVersions: number;
  audit: number;
}

const ISO = (date: Date) => date.toISOString();

/** `now` minus `days`, as the text every timestamp column in this schema uses. */
function before(now: Date, days: number): string {
  return ISO(new Date(now.getTime() - days * 86_400_000));
}

async function changes(
  db: Db,
  sql: string,
  params: unknown[],
): Promise<number> {
  const result = await db.run(sql, params);
  return typeof result.changes === "number" ? result.changes : 0;
}

/**
 * The sweep itself. Pure with respect to time: pass `now` and it does the same
 * thing to the same rows, which is what makes it testable.
 */
export async function sweep(db: Db, now = new Date()): Promise<Sweep> {
  const report: Sweep = {
    magicLinks: 0,
    sessions: 0,
    reminders: 0,
    vaultVersions: 0,
    audit: 0,
  };

  report.magicLinks = await changes(
    db,
    `DELETE FROM magic_links
      WHERE expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)`,
    [
      before(now, RETENTION.magicLinkDays),
      before(now, RETENTION.magicLinkDays),
    ],
  );

  report.sessions = await changes(
    db,
    `DELETE FROM sessions
      WHERE expires_at < ? OR (revoked_at IS NOT NULL AND revoked_at < ?)`,
    [before(now, RETENTION.sessionDays), before(now, RETENTION.sessionDays)],
  );

  report.reminders = await changes(
    db,
    `DELETE FROM reminders
      WHERE status IN ('sent', 'failed') AND fire_at < ?`,
    [before(now, RETENTION.reminderDays)],
  );

  report.audit = await changes(
    db,
    `DELETE FROM audit_log WHERE created_at < ?`,
    [before(now, RETENTION.auditDays)],
  );

  // The ring buffer, per account. Done in two steps rather than one clever
  // statement because the cutoff differs per account and the SQL has to run on
  // Postgres and SQLite alike; `LIMIT` inside a correlated subquery does not.
  const rows = await db.all<{ account_id: string; version: number }>(
    "SELECT account_id, version FROM vault_history ORDER BY account_id ASC, version DESC",
  );
  const byAccount = new Map<string, number[]>();
  for (const row of rows) {
    const list = byAccount.get(row.account_id) ?? [];
    list.push(Number(row.version));
    byAccount.set(row.account_id, list);
  }
  for (const [accountId, versions] of byAccount) {
    if (versions.length <= RETENTION.vaultVersions) continue;
    // `versions` is newest-first; everything from the ring-buffer length onward
    // is older than the window and is the part that goes.
    const dropped = versions.slice(RETENTION.vaultVersions);
    for (const version of dropped) {
      report.vaultVersions += await changes(
        db,
        "DELETE FROM vault_history WHERE account_id = ? AND version = ?",
        [accountId, version],
      );
    }
  }

  return report;
}

/**
 * The sweep, but at most once an hour.
 *
 * The interval is stored, not remembered: a serverless function has no memory
 * between invocations, and a sweep that ran on every tick would be one DELETE a
 * minute against the tables the worker is trying to read.
 *
 * A failure here never fails the reminder run — housekeeping must not be able to
 * stop a delivery — so the caller gets `null` and the timestamp is left alone,
 * which means the next tick tries again.
 */
export async function sweepIfDue(
  db: Db,
  now = new Date(),
): Promise<Sweep | null> {
  const row = await db.get<{ value: string }>(
    "SELECT value FROM runtime_state WHERE key = ?",
    [RETENTION_LAST_RUN],
  );
  if (row) {
    const last = new Date(row.value);
    if (!Number.isNaN(last.getTime())) {
      const ageMinutes = (now.getTime() - last.getTime()) / 60_000;
      if (ageMinutes >= 0 && ageMinutes < SWEEP_INTERVAL_MINUTES) return null;
    }
  }

  try {
    const report = await sweep(db, now);
    await db.run(
      `INSERT INTO runtime_state (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [RETENTION_LAST_RUN, ISO(now), ISO(now)],
    );
    return report;
  } catch {
    return null;
  }
}
