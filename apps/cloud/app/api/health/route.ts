import { dbFailure, getDb } from '@/lib/db';
import { json, route } from '@/lib/http';
import { mailTransport } from '@/lib/mail';
import { pushConfigured } from '@/lib/push';
import { workerHeartbeat } from '@/lib/runtime';
import { safeEqual } from '@/lib/tokens';

/**
 * What is actually running, without saying anything worth knowing to a stranger.
 *
 * A deployment that has lost its mail key should say so here rather than by
 * silently logging reminder emails nobody receives.
 */
export async function GET(request: Request) {
  return route(request, async () => {
    const db = getDb();
    let database = 'ok';
    try {
      await db.get('SELECT 1 AS ok');
    } catch {
      database = 'unreachable';
    }

    // A stranger gets "unreachable". Whoever holds the cron secret gets the
    // reason: the driver's error code, the hosts that were tried, and the
    // driver's own sentence. It is the difference between an afternoon of
    // guessing and one line of reading.
    const asked = new URL(request.url).searchParams.get('diagnose');
    const secret = process.env.CRON_SECRET;
    const trusted = Boolean(asked && secret && safeEqual(asked, secret));

    let heartbeat: Awaited<ReturnType<typeof workerHeartbeat>> | null = null;
    if (database === 'ok') {
      try {
        heartbeat = await workerHeartbeat(db);
      } catch {
        heartbeat = null;
      }
    }

    // Two independent failures decide the status: the database, and the clock.
    // A deployment whose worker stopped an hour ago is down even though every
    // query still answers, and saying `ok: true` there is how a reminder
    // outage goes unnoticed until somebody misses a birthday.
    // A worker that has *never* run is unknown, not down: a fresh deployment is
    // red until its first tick, and an alarm that fires on every first boot is an
    // alarm people learn to ignore. Stale after a successful run is the real
    // signal.
    const workerDown = heartbeat !== null && heartbeat.lastRunAt !== null && heartbeat.stale;
    const ok = database === 'ok' && !workerDown;

    return json(
      {
        ok,
        service: 'mark-the-date-cloud',
        // The commit, not a hand-maintained semver: `version: '0.1.0'` was a
        // constant that no release ever updated, and the question an operator
        // asks is "what is deployed", which only the commit can answer.
        release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'dev',
        database: {
          status: database,
          driver: db.driver,
          // The pooler host is a small map of the infrastructure. Whoever holds
          // the cron secret still gets it, because that is the person debugging.
          ...(trusted ? { host: 'chosenHost' in db ? db.chosenHost : null } : {}),
          ...(trusted && database !== 'ok' ? { failure: dbFailure() } : {}),
        },
        /**
         * "Is anything actually sending?" An age of `null` means the worker has
         * never run on this database — which is the truth on a fresh deployment
         * until the first cron tick, so it is reported rather than hidden.
         */
        worker: heartbeat
          ? { lastRunAt: heartbeat.lastRunAt, ageMinutes: heartbeat.ageMinutes, stale: heartbeat.stale }
          : { lastRunAt: null, ageMinutes: null, stale: true },
        mail: mailTransport(),
        // A link that cannot be signed cannot be trusted, so mail is off even
        // when Resend is configured. Reported, not silently degraded.
        unsubscribeSigning: process.env.SESSION_SECRET ? 'configured' : 'missing',
        push: pushConfigured() ? 'configured' : 'off',
        time: new Date().toISOString(),
      },
      { status: ok ? 200 : 503, request },
    );
  });
}

export { preflight as OPTIONS } from '@/lib/http';
