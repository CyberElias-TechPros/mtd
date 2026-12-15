/**
 * The two facts a deployment has to be able to prove about itself.
 *
 * A health check that only asks "is the database reachable" says nothing about
 * whether reminders are being sent. The worker writes the time of its last
 * completed run here, so `/api/health` can answer "the clock is alive" from the
 * database rather than from a log nobody is reading at 3 a.m.
 *
 * It is a key/value table on purpose. A metrics store would be a second
 * dependency and a second thing to be down; one row is enough to detect the
 * failure that matters, which is "nothing has run for an hour".
 */
import type { Db } from './db';

export const WORKER_LAST_RUN = 'worker.last_run';

/** How stale the worker may be before health calls it unhealthy. */
export const WORKER_STALE_MINUTES = 10;

export async function markWorkerRun(db: Db, at = new Date()): Promise<void> {
  const iso = at.toISOString();
  await db.run(
    `INSERT INTO runtime_state (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [WORKER_LAST_RUN, iso, iso],
  );
}

export interface WorkerHeartbeat {
  lastRunAt: string | null;
  ageMinutes: number | null;
  stale: boolean;
}

export async function workerHeartbeat(db: Db, now = new Date()): Promise<WorkerHeartbeat> {
  const row = await db.get<{ value: string }>('SELECT value FROM runtime_state WHERE key = ?', [WORKER_LAST_RUN]);
  if (!row) return { lastRunAt: null, ageMinutes: null, stale: true };
  const at = new Date(row.value);
  if (Number.isNaN(at.getTime())) return { lastRunAt: null, ageMinutes: null, stale: true };
  const ageMinutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  return { lastRunAt: row.value, ageMinutes, stale: ageMinutes > WORKER_STALE_MINUTES };
}
