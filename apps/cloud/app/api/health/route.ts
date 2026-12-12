import { getDb } from '@/lib/db';
import { json, route } from '@/lib/http';
import { mailTransport } from '@/lib/mail';
import { pushConfigured } from '@/lib/push';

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
    return json(
      {
        ok: database === 'ok',
        service: 'mark-the-date-cloud',
        version: '0.1.0',
        // The host is not a secret and a wrong one is the single most likely
        // reason a fresh deployment cannot reach its database.
        database: { status: database, driver: db.driver, host: 'chosenHost' in db ? db.chosenHost : null },
        mail: mailTransport(),
        push: pushConfigured() ? 'configured' : 'off',
        time: new Date().toISOString(),
      },
      { status: database === 'ok' ? 200 : 503, request },
    );
  });
}

export { preflight as OPTIONS } from '@/lib/http';
