import { requireSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, readJson, route } from '@/lib/http';
import { cancelReminder, countReminders, createReminder, listReminders } from '@/lib/reminders';

const MAX_PAGE = 200;

/**
 * Scheduling a reminder.
 *
 * The body is a time, a channel and optionally a word. There is no field for a
 * date, a name, an occasion or a person: the app sends `{ fireAt: '2026-03-12T08:00:00Z',
 * label: 'Mum', dedupeKey: 'personal:abc' }` and this server knows *when* to
 * speak, to whom, and — only because it was typed for the notification — what
 * to call it.
 */
export async function GET(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const url = new URL(request.url);
    const requested = Number(url.searchParams.get('limit') ?? MAX_PAGE);
    const limit = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), MAX_PAGE) : MAX_PAGE;
    const offsetParam = Number(url.searchParams.get('offset') ?? 0);
    const offset = Number.isInteger(offsetParam) && offsetParam > 0 ? offsetParam : 0;

    const reminders = await listReminders(db, session.accountId, limit, offset);
    const total = await countReminders(db, session.accountId);
    const nextOffset = offset + reminders.length < total ? offset + reminders.length : null;
    return json({ reminders, total, limit, offset, nextOffset }, { request });
  });
}

export async function POST(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const body = await readJson<{ channel?: unknown; fireAt?: unknown; label?: unknown; dedupeKey?: unknown }>(
      request,
      16 * 1024,
    );

    // A ceiling that is not about money: a client that schedules ten thousand
    // reminders has a bug, and a server that accepts them becomes a way to send
    // someone ten thousand notifications.
    const pending = await db.get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM reminders WHERE account_id = ? AND status = 'pending'",
      [session.accountId],
    );
    if (Number(pending?.count ?? 0) >= 500) {
      throw new HttpError(429, 'That is more pending reminders than this account can hold.', 'too_many_reminders');
    }

    const reminder = await createReminder(db, session.accountId, {
      channel: body.channel as 'push' | 'email',
      fireAt: typeof body.fireAt === 'string' ? body.fireAt : '',
      label: body.label,
      dedupeKey: body.dedupeKey,
    });
    return json({ reminder }, { status: 201, request });
  });
}

export async function DELETE(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const body = await readJson<{ id?: unknown }>(request, 8 * 1024);
    if (typeof body.id !== 'string') throw new HttpError(400, 'A reminder id is required.', 'id_required');
    const found = await cancelReminder(db, session.accountId, body.id);
    if (!found) throw new HttpError(404, 'That reminder is not here.', 'not_found');
    return json({ ok: true }, { request });
  });
}

export const OPTIONS = preflight;
