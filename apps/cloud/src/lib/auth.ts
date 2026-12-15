/**
 * Sessions, and the one-time link that creates them.
 *
 * The token that reaches the client is random and opaque; the database holds
 * only its hash. Two carriers are accepted on the way back in, because the
 * product has two clients: an `Authorization: Bearer` header (the app, which is
 * not a website and has no cookie jar) and an httpOnly cookie (the console,
 * which is a set of server-rendered pages and should never touch a token in
 * JavaScript).
 */
import { getDb, type Db } from './db';
import { HttpError } from './http';
import { randomToken, sha256 } from './tokens';

export const SESSION_COOKIE = 'mtd_session';
const SESSION_DAYS = 60;

export interface Account {
  id: string;
  email: string;
  isOwner: boolean;
}

export interface SessionRef {
  accountId: string;
  sessionId: string;
}

export function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    out[name] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

/**
 * The console's cookie. `HttpOnly` so a script cannot read it, `SameSite=Lax` so
 * a form post from another site cannot ride it, `Secure` in production only —
 * a development server on http://localhost would otherwise never receive it.
 */
export function sessionCookie(token: string, secure: boolean, maxAgeSeconds = SESSION_DAYS * 86_400): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(secure: boolean): string {
  return sessionCookie('', secure, 0);
}

export function normaliseEmail(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'An email address is required.', 'email_required');
  const email = value.trim().toLowerCase();
  // Deliberately loose: the only address that matters is one that receives mail,
  // and the link proves that. Rejecting exotic-but-valid addresses helps nobody.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    throw new HttpError(400, 'That does not look like an email address.', 'email_invalid');
  }
  return email;
}

export async function createSession(
  db: Db,
  accountId: string,
  userAgent: string | null,
): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString();
  await db.run(
    'INSERT INTO sessions (id, account_id, token_hash, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)',
    [randomToken(16), accountId, sha256(token), now.toISOString(), expiresAt, userAgent],
  );
  return { token, expiresAt };
}

/** Reads a bearer token or the console cookie and resolves it to a live session. */
export async function sessionFrom(request: Request, db: Db = getDb()): Promise<SessionRef | null> {
  const header = request.headers.get('authorization');
  const bearer = header?.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
  const cookie = parseCookies(request.headers.get('cookie'))[SESSION_COOKIE] ?? null;
  const token = bearer ?? cookie;
  if (!token) return null;

  const row = await db.get<{ id: string; account_id: string; expires_at: string; revoked_at: string | null }>(
    'SELECT id, account_id, expires_at, revoked_at FROM sessions WHERE token_hash = ?',
    [sha256(token)],
  );
  if (!row || row.revoked_at) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;
  return { accountId: row.account_id, sessionId: row.id };
}

export async function requireSession(request: Request, db: Db = getDb()): Promise<SessionRef> {
  const session = await sessionFrom(request, db);
  if (!session) throw new HttpError(401, 'Sign in to continue.', 'unauthenticated');
  return session;
}

export async function accountById(db: Db, id: string): Promise<Account | null> {
  const row = await db.get<{ id: string; email: string; is_owner: number }>(
    'SELECT id, email, is_owner FROM accounts WHERE id = ?',
    [id],
  );
  return row ? { id: row.id, email: row.email, isOwner: row.is_owner === 1 } : null;
}

export async function requireOwner(request: Request, db: Db = getDb()): Promise<Account> {
  const session = await requireSession(request, db);
  const account = await accountById(db, session.accountId);
  if (!account) throw new HttpError(401, 'Sign in to continue.', 'unauthenticated');
  if (!account.isOwner) throw new HttpError(403, 'This console belongs to the owner of the catalogue.', 'forbidden');
  return account;
}

export async function revokeSession(db: Db, sessionId: string): Promise<void> {
  await db.run('UPDATE sessions SET revoked_at = ? WHERE id = ?', [new Date().toISOString(), sessionId]);
}

export async function revokeAllSessions(db: Db, accountId: string): Promise<void> {
  await db.run('UPDATE sessions SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL', [
    new Date().toISOString(),
    accountId,
  ]);
}
