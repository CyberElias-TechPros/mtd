import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bearer, bodyOf, del, freshDb, get, post, signIn } from './helpers.ts';
import { POST as verifyLink } from '../app/api/auth/verify/route.ts';
import { PUT as writeVault } from '../app/api/vault/route.ts';
import { DELETE as deleteAccount } from '../app/api/account/route.ts';
import { GET as cron } from '../app/api/cron/reminders/route.ts';
import { GET as health } from '../app/api/health/route.ts';
import { GET as listReminders } from '../app/api/reminders/route.ts';
import { getDb } from '../src/lib/db.ts';
import { randomToken, sha256 } from '../src/lib/tokens.ts';

const cipher = (seed: string) => Buffer.from(`iv:${seed}:payload`).toString('base64');

describe('claims, not checks', () => {
  beforeEach(async () => {
    await freshDb();
    process.env.CRON_SECRET = 'test-secret';
    delete process.env.RESEND_API_KEY;
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
  });

  /**
   * The bug this replaces: the claim was `UPDATE … SET used_at = ?` followed by a
   * read-back compared with this request's timestamp. Two requests inside the
   * same millisecond wrote the same ISO string, both read-backs matched, and one
   * link produced two sessions. The row count cannot tie.
   */
  it('gives one session to two verify calls that arrive together', async () => {
    const db = getDb();
    const token = randomToken(32);
    await db.run('INSERT INTO magic_links (id, email, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)', [
      randomToken(16),
      'race@example.com',
      sha256(token),
      new Date(Date.now() + 60_000).toISOString(),
      new Date().toISOString(),
    ]);

    const [first, second] = await Promise.all([
      verifyLink(post('/api/auth/verify', { token })),
      verifyLink(post('/api/auth/verify', { token })),
    ]);

    const statuses = [first.status, second.status].sort();
    assert.deepEqual(statuses, [200, 400], 'exactly one of the two may sign in');

    const sessions = await db.all('SELECT * FROM sessions');
    assert.equal(sessions.length, 1, 'one link, one session');
  });

  /**
   * The bug this replaces: read version, compare, then write unconditionally.
   * Two devices holding the same `baseVersion` both passed the check, both wrote
   * N+1, and the second history insert broke the primary key — a 500 with one
   * write lost.
   */
  it('gives the vault to one of two writers holding the same version', async () => {
    const { token } = await signIn('devices@example.com');

    const [a, b] = await Promise.all([
      writeVault(post('/api/vault', { ciphertext: cipher('laptop'), baseVersion: 0, deviceId: 'laptop' }, bearer(token))),
      writeVault(post('/api/vault', { ciphertext: cipher('phone'), baseVersion: 0, deviceId: 'phone' }, bearer(token))),
    ]);

    const statuses = [a.status, b.status].sort();
    assert.deepEqual(statuses, [200, 409], 'one writes, the other is told to look');

    const loser = a.status === 409 ? a : b;
    const conflict = await bodyOf<{ code: string; version: number; ciphertext: string }>(loser);
    assert.equal(conflict.code, 'conflict');
    assert.equal(conflict.version, 1, 'the loser is given the winner’s version');

    const history = await getDb().all<{ version: number }>('SELECT version FROM vault_history');
    assert.deepEqual(history.map((row) => Number(row.version)), [1], 'one version, one history row');
  });

  it('deletes an account and everything hanging off it', async () => {
    const db = getDb();
    const { token, accountId } = await signIn('leaving@example.com');
    await writeVault(post('/api/vault', { ciphertext: cipher('a'), baseVersion: 0 }, bearer(token)));
    await db.run(
      "INSERT INTO reminders (id, account_id, channel, fire_at, status, attempts, created_at) VALUES (?, ?, 'email', ?, 'pending', 0, ?)",
      [randomToken(16), accountId, new Date(Date.now() + 86_400_000).toISOString(), new Date().toISOString()],
    );
    await db.run(
      "INSERT INTO push_subscriptions (id, account_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [randomToken(16), accountId, 'https://push.example/1', 'p'.repeat(30), 'a'.repeat(10), new Date().toISOString()],
    );

    const response = await deleteAccount(del('/api/account', {}, bearer(token)));
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie') ?? '', /mtd_session=;/, 'the cookie is cleared');

    for (const table of ['accounts', 'sessions', 'vaults', 'vault_history', 'reminders', 'push_subscriptions']) {
      const rows = await db.all(`SELECT * FROM ${table}`);
      assert.equal(rows.length, 0, `${table} kept a row for a deleted account`);
    }

    const after = await deleteAccount(del('/api/account', {}, bearer(token)));
    assert.equal(after.status, 401, 'the session is gone with the account');
  });

  it('reports a worker heartbeat, and hides the database host from strangers', async () => {
    const db = getDb();
    await signIn('owner@example.com');
    // Nothing due: the point is that a run is recorded even when nothing is sent.
    await cron(get('/api/cron/reminders', { authorization: 'Bearer test-secret' }));

    const open = await health(get('/api/health'));
    const body = await bodyOf<{
      ok: boolean;
      worker: { lastRunAt: string | null; stale: boolean };
      database: { host?: string };
    }>(open);
    assert.equal(body.ok, true);
    assert.ok(body.worker.lastRunAt, 'the last run is recorded');
    assert.equal(body.worker.stale, false);
    assert.equal(body.database.host, undefined, 'a stranger learns nothing about the network');

    const trusted = await health(get('/api/health?diagnose=test-secret'));
    const trustedBody = await bodyOf<{ database: { host?: string | null } }>(trusted);
    assert.ok('host' in trustedBody.database, 'the secret holder can see what was tried');
    assert.ok(db);
  });

  it('pages reminders so a client can see past the first page', async () => {
    const db = getDb();
    const { token, accountId } = await signIn('paged@example.com');
    for (let index = 0; index < 5; index += 1) {
      await db.run(
        "INSERT INTO reminders (id, account_id, channel, fire_at, status, attempts, created_at) VALUES (?, ?, 'email', ?, 'pending', 0, ?)",
        [
          randomToken(16),
          accountId,
          new Date(Date.now() + (index + 1) * 86_400_000).toISOString(),
          new Date().toISOString(),
        ],
      );
    }

    const first = await listReminders(get('/api/reminders?limit=2', bearer(token)));
    const firstBody = await bodyOf<{ reminders: unknown[]; total: number; nextOffset: number | null }>(first);
    assert.equal(firstBody.reminders.length, 2);
    assert.equal(firstBody.total, 5);
    assert.equal(firstBody.nextOffset, 2);

    const third = await listReminders(get('/api/reminders?limit=2&offset=4', bearer(token)));
    const thirdBody = await bodyOf<{ reminders: unknown[]; nextOffset: number | null }>(third);
    assert.equal(thirdBody.reminders.length, 1);
    assert.equal(thirdBody.nextOffset, null, 'the last page says so');
    assert.ok(db);
  });
});
