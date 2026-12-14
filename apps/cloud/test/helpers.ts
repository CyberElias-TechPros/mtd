/**
 * Shared setup: a clean database and a fake request for every test file.
 *
 * Each test file runs in its own process under `node --test`, and `db.ts`
 * defaults to `:memory:` when there is no `DATABASE_URL`, so a file starts with
 * nothing and cannot leak state into the next one.
 */
import { getDb, migrate, type Db } from '../src/lib/db.ts';
import { resetRateLimits } from '../src/lib/http.ts';

/**
 * Signing material for the unsubscribe link.
 *
 * The server no longer falls back to a literal when `SESSION_SECRET` is absent —
 * it refuses to sign — so the tests state a secret the way a deployment does.
 * `??=` keeps a value a test sets deliberately.
 */
process.env.SESSION_SECRET ??= 'test-session-secret';

export async function freshDb(): Promise<Db> {
  const db = getDb();
  await migrate(db);
  // Order matters: tables that nothing references first is fine, but a single
  // sweep keeps this honest when the schema grows.
  for (const table of ['audit_log', 'catalogue_reviews', 'reminders', 'push_subscriptions', 'vault_history', 'vaults', 'sessions', 'magic_links', 'accounts']) {
    await db.run(`DELETE FROM ${table}`);
  }
  resetRateLimits();
  return db;
}

export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

export function get(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, { headers });
}

export function del(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

export async function bodyOf<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

/** Creates an account the way a person does: request a link, then use it. */
export async function signIn(email = 'someone@example.com'): Promise<{ token: string; accountId: string; email: string }> {
  const db = getDb();
  const { createSession } = await import('../src/lib/auth.ts');
  const { randomToken } = await import('../src/lib/tokens.ts');
  const accountId = randomToken(16);
  await db.run('INSERT INTO accounts (id, email, is_owner, created_at) VALUES (?, ?, ?, ?)', [
    accountId,
    email,
    process.env.OWNER_EMAIL === email ? 1 : 0,
    new Date().toISOString(),
  ]);
  const session = await createSession(db, accountId, 'test');
  return { token: session.token, accountId, email };
}

export function bearer(token: string): Record<string, string> {
  return { authorization: `Bearer ${token}` };
}
