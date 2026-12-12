import { getDb } from '@/lib/db';
import { json, preflight, route } from '@/lib/http';
import { authorised, runDue } from '@/lib/worker';

/**
 * The worker.
 *
 * Vercel Cron calls this every minute; the `CRON_SECRET` it carries is the only
 * thing between the internet and a loop that emails strangers. Everything worth
 * testing lives in `lib/worker.ts`, where it can be run without a deployment.
 */
export async function GET(request: Request) {
  return route(request, async () => {
    if (!authorised(request)) {
      return json({ error: 'This worker is not open.', code: 'forbidden' }, { status: 403, request });
    }
    const report = await runDue(getDb());
    return json({ ok: true, ...report }, { request });
  });
}

export const POST = GET;
export const OPTIONS = preflight;
