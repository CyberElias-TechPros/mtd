import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bearer, bodyOf, del, freshDb, get, post, signIn } from './helpers.ts';
import { GET as readVault, PUT as writeVault, DELETE as deleteVault } from '../app/api/vault/route.ts';
import { getDb } from '../src/lib/db.ts';

const cipher = (seed: string) => Buffer.from(`iv:${seed}:payload`).toString('base64');

describe('the vault', () => {
  beforeEach(async () => {
    await freshDb();
  });

  it('refuses to be read or written without a session', async () => {
    assert.equal((await readVault(get('/api/vault'))).status, 401);
    assert.equal((await writeVault(post('/api/vault', { ciphertext: cipher('a'), baseVersion: 0 }))).status, 401);
  });

  it('stores what it cannot read, and returns exactly that', async () => {
    const { token } = await signIn();
    const put = await writeVault(
      post('/api/vault', { ciphertext: cipher('a'), baseVersion: 0, deviceId: 'laptop' }, bearer(token)),
    );
    assert.equal(put.status, 200);
    assert.equal((await bodyOf<{ version: number }>(put)).version, 1);

    const got = await readVault(get('/api/vault', bearer(token)));
    const body = await bodyOf<{ ciphertext: string; version: number }>(got);
    assert.equal(body.ciphertext, cipher('a'));
    assert.equal(body.version, 1);
  });

  it('hands back the newer copy instead of overwriting it', async () => {
    const { token } = await signIn();
    await writeVault(post('/api/vault', { ciphertext: cipher('first'), baseVersion: 0 }, bearer(token)));
    const stale = await writeVault(
      post('/api/vault', { ciphertext: cipher('second'), baseVersion: 0 }, bearer(token)),
    );
    assert.equal(stale.status, 409);
    const conflict = await bodyOf<{ code: string; version: number; ciphertext: string }>(stale);
    assert.equal(conflict.code, 'conflict');
    assert.equal(conflict.version, 1);
    assert.equal(conflict.ciphertext, cipher('first'), 'the client is told what the other device wrote');

    const fresh = await writeVault(
      post('/api/vault', { ciphertext: cipher('third'), baseVersion: 1 }, bearer(token)),
    );
    assert.equal((await bodyOf<{ version: number }>(fresh)).version, 2);
  });

  it('keeps one account out of another account’s vault', async () => {
    const mine = await signIn('mine@example.com');
    const theirs = await signIn('theirs@example.com');
    await writeVault(post('/api/vault', { ciphertext: cipher('mine'), baseVersion: 0 }, bearer(mine.token)));
    const peek = await readVault(get('/api/vault', bearer(theirs.token)));
    assert.deepEqual(await bodyOf(peek), { empty: true, version: 0 });
  });

  it('rejects a payload that is not base64, and one that is too large', async () => {
    const { token } = await signIn();
    const bad = await writeVault(post('/api/vault', { ciphertext: 'not base64!!!', baseVersion: 0 }, bearer(token)));
    assert.equal(bad.status, 400);
    const huge = await writeVault(
      post('/api/vault', { ciphertext: 'A'.repeat(2 * 1024 * 1024 + 1), baseVersion: 0 }, bearer(token)),
    );
    assert.equal(huge.status, 413);
  });

  it('keeps the last five snapshots and no more', async () => {
    const { token } = await signIn();
    for (let version = 0; version < 8; version += 1) {
      const response = await writeVault(
        post('/api/vault', { ciphertext: cipher(`v${version}`), baseVersion: version }, bearer(token)),
      );
      assert.equal(response.status, 200);
    }
    const rows = await getDb().all<{ version: number }>('SELECT version FROM vault_history ORDER BY version ASC');
    assert.deepEqual(
      rows.map((row) => Number(row.version)),
      [4, 5, 6, 7, 8],
    );
  });

  it('deletes, and says so in the audit log', async () => {
    const { token, accountId } = await signIn();
    await writeVault(post('/api/vault', { ciphertext: cipher('x'), baseVersion: 0 }, bearer(token)));
    const gone = await deleteVault(new Request('http://localhost/api/vault', { method: 'DELETE', headers: bearer(token) }));
    assert.equal(gone.status, 200);
    const empty = await readVault(get('/api/vault', bearer(token)));
    assert.equal((await bodyOf<{ empty: boolean }>(empty)).empty, true);
    const audit = await getDb().all('SELECT action FROM audit_log WHERE account_id = ?', [accountId]);
    assert.equal(audit.length, 1);
  });
});
