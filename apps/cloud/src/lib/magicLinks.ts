/**
 * Consuming a sign-in link.
 *
 * Separate from the route because it is the part worth testing on its own: the
 * claim-then-check below is what makes "one use" true when two requests arrive
 * in the same millisecond, and that is not something a page should have to be
 * loaded to prove.
 */
import { normaliseEmail } from './auth';
import type { Db } from './db';
import { HttpError } from './http';
import { randomToken, sha256 } from './tokens';

export async function consumeMagicLink(db: Db, token: string): Promise<{ accountId: string; email: string }> {
  const row = await db.get<{ id: string; email: string; expires_at: string; used_at: string | null }>(
    'SELECT id, email, expires_at, used_at FROM magic_links WHERE token_hash = ?',
    [sha256(token)],
  );
  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
    throw new HttpError(400, 'That link is not valid any more. Ask for a new one.', 'link_invalid');
  }

  // Claim it before trusting it: two requests arriving together must not both
  // succeed with the same link, so the update is the lock.
  //
  // The proof that we won is the *row count*, not a read-back. The read-back
  // version compared `used_at` with this request's timestamp, and two requests
  // arriving inside the same millisecond wrote the same ISO string — so both
  // read-backs matched and one link produced two sessions. `changes === 1` is
  // the only answer that cannot tie.
  const now = new Date().toISOString();
  const claimed = await db.run('UPDATE magic_links SET used_at = ? WHERE id = ? AND used_at IS NULL', [now, row.id]);
  if (claimed.changes !== 1) throw new HttpError(400, 'That link is not valid any more.', 'link_invalid');

  const email = normaliseEmail(row.email);
  const existing = await db.get<{ id: string }>('SELECT id FROM accounts WHERE email = ?', [email]);
  let accountId = existing?.id;
  if (!accountId) {
    accountId = randomToken(16);
    // The owner is configured, not inferred: "the first account to sign up is
    // the owner" is a privilege escalation waiting for a race.
    const isOwner = process.env.OWNER_EMAIL && process.env.OWNER_EMAIL.trim().toLowerCase() === email ? 1 : 0;
    await db.run('INSERT INTO accounts (id, email, is_owner, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?)', [
      accountId,
      email,
      isOwner,
      now,
      now,
    ]);
  } else {
    await db.run('UPDATE accounts SET last_seen_at = ? WHERE id = ?', [now, accountId]);
  }
  return { accountId, email };
}
