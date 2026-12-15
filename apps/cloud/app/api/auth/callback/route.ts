import { createSession, sessionCookie } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, route } from '@/lib/http';
import { consumeMagicLink } from '@/lib/magicLinks';

/**
 * The link in the email, clicked.
 *
 * A GET, because it is a link: it sets the console cookie and then sends the
 * browser to the app with the session in hand. `next` is never trusted beyond a
 * single leading slash — anything else would make this an open redirect, which
 * is a phishing tool with a familiar domain on it.
 */
function safeNext(value: string | null): string {
  if (!value) return '/';
  return value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export async function GET(request: Request) {
  return route(request, async () => {
    const url = new URL(request.url);
    const token = url.searchParams.get('token') ?? '';
    if (!token) throw new HttpError(400, 'That link is missing its token.', 'link_invalid');

    const db = getDb();
    const { accountId } = await consumeMagicLink(db, token);
    const session = await createSession(db, accountId, request.headers.get('user-agent'));
    const app = (process.env.APP_URL ?? 'https://mtd.name.ng').replace(/\/$/, '');

    return new Response(null, {
      status: 303,
      headers: {
        location: `${app}${safeNext(url.searchParams.get('next'))}`,
        'set-cookie': sessionCookie(session.token, process.env.NODE_ENV === 'production'),
        'cache-control': 'no-store',
      },
    });
  });
}

/** A JSON variant, for a client that would rather have the token than a redirect. */
export async function POST(request: Request) {
  return route(request, async () => {
    const token = new URL(request.url).searchParams.get('token') ?? '';
    const db = getDb();
    const { accountId } = await consumeMagicLink(db, token);
    const session = await createSession(db, accountId, request.headers.get('user-agent'));
    return json(
      { ok: true, token: session.token, expiresAt: session.expiresAt },
      {
        request,
        headers: { 'set-cookie': sessionCookie(session.token, process.env.NODE_ENV === 'production') },
      },
    );
  });
}

export const OPTIONS = preflight;
