import { requireSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, readJson, route } from '@/lib/http';
import { dropSubscription, saveSubscription, validSubscription } from '@/lib/push';

/** Registering this browser as a place a reminder can arrive. */
export async function POST(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const body = await readJson<{ subscription?: unknown }>(request, 16 * 1024);
    let subscription;
    try {
      subscription = validSubscription(body.subscription);
    } catch (error) {
      throw new HttpError(400, error instanceof Error ? error.message : 'That subscription is not valid.', 'subscription_invalid');
    }
    await saveSubscription(db, session.accountId, subscription, request.headers.get('user-agent'));
    return json({ ok: true }, { request });
  });
}

/** Forgetting it, when someone turns reminders off or clears site data. */
export async function DELETE(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const body = await readJson<{ endpoint?: unknown }>(request, 8 * 1024);
    if (typeof body.endpoint !== 'string') throw new HttpError(400, 'An endpoint is required.', 'endpoint_required');
    const row = await db.get<{ id: string }>(
      'SELECT id FROM push_subscriptions WHERE endpoint = ? AND account_id = ?',
      [body.endpoint, session.accountId],
    );
    if (row) await dropSubscription(db, row.id);
    return json({ ok: true }, { request });
  });
}

export const OPTIONS = preflight;
