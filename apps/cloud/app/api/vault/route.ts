import { requireSession } from '@/lib/auth';
import { getDb, type Db } from '@/lib/db';
import { HttpError, json, preflight, readJson, route } from '@/lib/http';

/**
 * The encrypted blob.
 *
 * The client encrypts the whole personal-date store with a key derived from a
 * passphrase (PBKDF2-SHA256 → AES-256-GCM) and sends only the ciphertext. This
 * server cannot open it, cannot index it, cannot search it, and has no column
 * that would hold a date if it wanted to. What it *does* hold is a version
 * number, so two devices writing at once produce a conflict the app can show
 * instead of a silent overwrite.
 *
 * `baseVersion` is the optimistic-concurrency token: the client says which
 * version it started from, and a mismatch is a 409 with the server's copy
 * attached, which is everything a client needs to merge or ask.
 */
const MAX_CIPHERTEXT = 2 * 1024 * 1024; // 2 MB: ~20k dates, with air
const HISTORY = 5;
/** Five snapshots of 2 MB is the ring; this is the ceiling for the whole account. */
const MAX_ACCOUNT_BYTES = 8 * 1024 * 1024;

export async function GET(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const row = await db.get<{ ciphertext: string; version: number; updated_at: string; device_id: string | null }>(
      'SELECT ciphertext, version, updated_at, device_id FROM vaults WHERE account_id = ?',
      [session.accountId],
    );
    if (!row) return json({ empty: true, version: 0 }, { request });
    return json(
      {
        empty: false,
        ciphertext: row.ciphertext,
        version: Number(row.version),
        updatedAt: row.updated_at,
        deviceId: row.device_id,
      },
      { request },
    );
  });
}

export async function PUT(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    const body = await readJson<{ ciphertext?: unknown; baseVersion?: unknown; deviceId?: unknown }>(
      request,
      MAX_CIPHERTEXT + 16 * 1024,
    );

    if (typeof body.ciphertext !== 'string' || body.ciphertext.length === 0) {
      throw new HttpError(400, 'A vault needs its ciphertext.', 'ciphertext_required');
    }
    if (body.ciphertext.length > MAX_CIPHERTEXT) {
      throw new HttpError(413, 'That vault is larger than this server holds.', 'ciphertext_too_large');
    }
    // Shape check, not a decryption: base64 of (iv | ciphertext | tag).
    if (!/^[A-Za-z0-9+/=_-]+$/.test(body.ciphertext)) {
      throw new HttpError(400, 'The ciphertext must be base64.', 'ciphertext_invalid');
    }
    const baseVersion = Number(body.baseVersion ?? 0);
    if (!Number.isInteger(baseVersion) || baseVersion < 0) {
      throw new HttpError(400, 'baseVersion must be a whole number.', 'version_invalid');
    }
    const deviceId = typeof body.deviceId === 'string' ? body.deviceId.slice(0, 64) : null;

    // The account's whole footprint, before anything is written: the current
    // blob plus its history ring. A signed-in stranger with a loop could
    // otherwise turn this endpoint into the owner's bill.
    const used = await db.get<{ bytes: number }>(
      `SELECT COALESCE(SUM(LENGTH(ciphertext)), 0) AS bytes FROM (
         SELECT ciphertext FROM vaults WHERE account_id = ?
         UNION ALL
         SELECT ciphertext FROM vault_history WHERE account_id = ?
       ) AS footprint`,
      [session.accountId, session.accountId],
    );
    if (Number(used?.bytes ?? 0) + body.ciphertext.length > MAX_ACCOUNT_BYTES) {
      throw new HttpError(413, 'This account has reached its storage limit. Delete the vault to start again.', 'account_quota');
    }

    const existing = await db.get<{ ciphertext: string; version: number; updated_at: string }>(
      'SELECT ciphertext, version, updated_at FROM vaults WHERE account_id = ?',
      [session.accountId],
    );
    const currentVersion = existing ? Number(existing.version) : 0;

    if (baseVersion !== currentVersion) {
      // Not an error the client should retry blindly: it has to look at what the
      // other device wrote first.
      return json(
        {
          error: 'Another device wrote a newer copy.',
          code: 'conflict',
          version: currentVersion,
          ciphertext: existing?.ciphertext ?? null,
          updatedAt: existing?.updated_at ?? null,
        },
        { status: 409, request },
      );
    }

    const nextVersion = currentVersion + 1;
    const now = new Date().toISOString();

    /**
     * The write is a claim, not a read-then-write.
     *
     * Comparing `baseVersion` with a value read a moment ago is a check, and a
     * check is not a lock: two devices holding the same `baseVersion` both pass
     * it, both write version N+1, and the second history insert breaks the
     * primary key — a 500 with one of the two writes lost. Both statements below
     * are conditional on the version they read, so exactly one of the racers can
     * change a row, and `changes` says which.
     */
    const won = existing
      ? await db.run(
          `UPDATE vaults SET ciphertext = ?, version = ?, device_id = ?, updated_at = ?
           WHERE account_id = ? AND version = ?`,
          [body.ciphertext, nextVersion, deviceId, now, session.accountId, currentVersion],
        )
      : await db.run(
          `INSERT INTO vaults (account_id, ciphertext, version, device_id, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (account_id) DO NOTHING`,
          [session.accountId, body.ciphertext, nextVersion, deviceId, now],
        );

    if (won.changes !== 1) {
      // Somebody wrote between our read and our claim. Re-read so the loser gets
      // the winner's copy, which is the only thing it can act on.
      const current = await db.get<{ ciphertext: string; version: number; updated_at: string }>(
        'SELECT ciphertext, version, updated_at FROM vaults WHERE account_id = ?',
        [session.accountId],
      );
      return json(
        {
          error: 'Another device wrote a newer copy.',
          code: 'conflict',
          version: Number(current?.version ?? 0),
          ciphertext: current?.ciphertext ?? null,
          updatedAt: current?.updated_at ?? null,
        },
        { status: 409, request },
      );
    }

    // Written after the claim, so a losing writer never adds a history row.
    await db.run(
      `INSERT INTO vault_history (account_id, version, ciphertext, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (account_id, version) DO NOTHING`,
      [session.accountId, nextVersion, body.ciphertext, now],
    );
    await pruneHistory(db, session.accountId);

    return json({ ok: true, version: nextVersion, updatedAt: now }, { request });
  });
}

async function pruneHistory(db: Db, accountId: string): Promise<void> {
  // A ring buffer, not an archive: the last five snapshots exist so a mistake is
  // recoverable, not so that a server is a history of someone's life.
  await db.run(
    `DELETE FROM vault_history WHERE account_id = ? AND version < (
       SELECT MIN(version) FROM (SELECT version FROM vault_history WHERE account_id = ? ORDER BY version DESC LIMIT ?)
     )`,
    [accountId, accountId, HISTORY],
  );
}

export async function DELETE(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const session = await requireSession(request, db);
    await db.run('DELETE FROM vaults WHERE account_id = ?', [session.accountId]);
    await db.run('DELETE FROM vault_history WHERE account_id = ?', [session.accountId]);
    await db.run('INSERT INTO audit_log (id, account_id, action, created_at) VALUES (?, ?, ?, ?)', [
      crypto.randomUUID(),
      session.accountId,
      'vault.delete',
      new Date().toISOString(),
    ]);
    return json({ ok: true }, { request });
  });
}

export const OPTIONS = preflight;
