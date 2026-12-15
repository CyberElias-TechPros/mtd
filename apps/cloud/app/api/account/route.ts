import { createHash } from 'node:crypto';
import { clearSessionCookie, requireSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { json, preflight, route } from '@/lib/http';

/**
 * Deleting an account, and everything on the server that belongs to it.
 *
 * This route exists because two things require it: Google Play's deletion policy
 * (a web-reachable route for any app that can create an account) and the
 * privacy policy, which says the person decides when the copy goes.
 *
 * It is not a soft delete, a tombstone or a queued job. The rows are removed in
 * one request, in dependency order, and the session cookie is cleared in the
 * same response — so the state after a `200` is "there is nothing here", which
 * is the only state a deletion can honestly promise.
 *
 * A signed-in person can delete their own account; there is no way to delete
 * somebody else's, and no id is taken from the body. The one audit row written
 * afterwards is deliberately anonymous: keeping the address of a deleted account
 * for a year would make the deletion a lie. `target` carries a hash of the id so
 * the event is countable without being an identity.
 */
export async function DELETE(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const accountId = session.accountId;

    const account = await db.get<{ email: string }>('SELECT email FROM accounts WHERE id = ?', [accountId]);

    // Order: children before parents, so a future foreign key does not turn a
    // deletion into a 500 halfway through.
    await db.run('DELETE FROM vault_history WHERE account_id = ?', [accountId]);
    await db.run('DELETE FROM vaults WHERE account_id = ?', [accountId]);
    await db.run('DELETE FROM reminders WHERE account_id = ?', [accountId]);
    await db.run('DELETE FROM push_subscriptions WHERE account_id = ?', [accountId]);
    await db.run('DELETE FROM sessions WHERE account_id = ?', [accountId]);
    if (account) await db.run('DELETE FROM magic_links WHERE email = ?', [account.email]);
    await db.run('DELETE FROM accounts WHERE id = ?', [accountId]);

    await db.run('INSERT INTO audit_log (id, account_id, action, target, created_at) VALUES (?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      null,
      'account.delete',
      hashForLog(accountId),
      new Date().toISOString(),
    ]);

    return json(
      { ok: true, deleted: true },
      {
        request,
        headers: { 'set-cookie': clearSessionCookie(process.env.NODE_ENV === 'production') },
      },
    );
  });
}

/**
 * A stable, non-reversible handle for the audit row.
 *
 * The audit log is read by a person and shows up in a table nobody expects to be
 * a list of who left. Twelve hex characters are enough to count an event and
 * useless for recovering an address.
 */
function hashForLog(accountId: string): string {
  return `account:${createHash('sha256').update(accountId).digest('hex').slice(0, 12)}`;
}

export const OPTIONS = preflight;
