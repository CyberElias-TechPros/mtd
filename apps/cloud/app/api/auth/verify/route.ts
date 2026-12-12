import { accountById, createSession, sessionCookie } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, rateLimit, readJson, route } from '@/lib/http';
import { consumeMagicLink } from '@/lib/magicLinks';

/** Turns a link into a session — one use, thirty minutes, single purpose. */
export async function POST(request: Request) {
  return route(request, async () => {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    rateLimit(`verify:ip:${ip}`, 60, 60 * 60 * 1000);

    const body = await readJson<{ token?: unknown }>(request, 8 * 1024);
    if (typeof body.token !== 'string' || body.token.length < 10) {
      throw new HttpError(400, 'That link is not valid any more.', 'link_invalid');
    }

    const db = getDb();
    const { accountId } = await consumeMagicLink(db, body.token);
    const session = await createSession(db, accountId, request.headers.get('user-agent'));
    const account = await accountById(db, accountId);

    return json(
      {
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        account: account ? { id: account.id, email: account.email, owner: account.isOwner } : null,
      },
      {
        request,
        // The console needs a cookie; the app only needs the token in the body.
        headers: { 'set-cookie': sessionCookie(session.token, process.env.NODE_ENV === 'production') },
      },
    );
  });
}

export const OPTIONS = preflight;
