import { accountById, clearSessionCookie, requireSession, revokeSession, sessionFrom } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { json, preflight, route } from '@/lib/http';

/** Who is signed in, if anyone — the first call the app makes on boot. */
export async function GET(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await sessionFrom(request, db);
    if (!session) return json({ signedIn: false }, { request });
    const account = await accountById(db, session.accountId);
    if (!account) return json({ signedIn: false }, { request });
    return json({ signedIn: true, account: { id: account.id, email: account.email, owner: account.isOwner } }, { request });
  });
}

export async function DELETE(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    await revokeSession(db, session.sessionId);
    return json(
      { ok: true },
      {
        request,
        headers: { 'set-cookie': clearSessionCookie(process.env.NODE_ENV === 'production') },
      },
    );
  });
}

export const OPTIONS = preflight;
