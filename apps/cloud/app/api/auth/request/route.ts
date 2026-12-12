import { createSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, rateLimit, readJson, route } from '@/lib/http';
import { magicLinkMessage, sendMail } from '@/lib/mail';
import { normaliseEmail } from '@/lib/auth';
import { randomToken, sha256 } from '@/lib/tokens';

const LINK_MINUTES = 30;
const LINKS_PER_HOUR = 5;

/** Where the emailed link lands. The API knows its own public origin. */
function callbackBase(request: Request): string {
  const configured = process.env.PUBLIC_API_ORIGIN;
  if (configured) return configured.replace(/\/$/, '');
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  return route(request, async () => {
    // Per-IP first, so a script cannot fan out across a thousand addresses.
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    rateLimit(`auth:ip:${ip}`, 20, 60 * 60 * 1000);

    const body = await readJson<{ email?: unknown }>(request, 8 * 1024);
    const email = normaliseEmail(body.email);

    const db = getDb();
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await db.get<{ count: number }>(
      'SELECT COUNT(*) AS count FROM magic_links WHERE email = ? AND created_at > ?',
      [email, hourAgo],
    );
    if (Number(recent?.count ?? 0) >= LINKS_PER_HOUR) {
      throw new HttpError(429, 'That address has had several links already. Try again in an hour.', 'too_many_links');
    }

    const token = randomToken(32);
    const now = new Date();
    await db.run(
      'INSERT INTO magic_links (id, email, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
      [randomToken(16), email, sha256(token), new Date(now.getTime() + LINK_MINUTES * 60_000).toISOString(), now.toISOString()],
    );

    const link = `${callbackBase(request)}/api/auth/callback?token=${encodeURIComponent(token)}`;
    const sent = await sendMail(magicLinkMessage(email, link, LINK_MINUTES));
    if (!sent.ok) throw new HttpError(502, 'The sign-in email could not be sent.', 'mail_failed');

    // The same answer whether or not this address has ever been here: an
    // endpoint that reveals which addresses have accounts is an account
    // enumeration oracle, and this product does not need one.
    return json({ ok: true, sent: true, expiresInMinutes: LINK_MINUTES }, { request });
  });
}

export const OPTIONS = preflight;
