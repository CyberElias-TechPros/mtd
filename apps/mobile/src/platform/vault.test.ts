/**
 * The encrypted backup, tested against the two failures that would matter.
 *
 * 1. **A wrong passphrase that opens anyway** would mean the encryption is
 *    decorative. It is not: AES-GCM authenticates, and the test proves a
 *    one-character change is rejected rather than silently producing nonsense.
 * 2. **A backup only this build can read** is not a backup. The envelope carries
 *    its own KDF parameters, and the test asserts they are recorded, strong, and
 *    honoured on the way back in.
 *
 * No network: the server's half of this contract is tested in
 * `apps/cloud/test/claims.test.ts` (the version claim and the 409), and the two
 * halves are joined by the shape asserted at the bottom of this file.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PBKDF2_ITERATIONS, VaultError, openVault, sealVault, vaultStrength } from './vault.ts';
import type { PersonalDate } from '../domain/personalDate.ts';

function record(name: string, anchor: string): PersonalDate {
  return {
    id: `pd_${name.toLowerCase()}`,
    name,
    relationship: null,
    category: 'birthday',
    rule: 'annual',
    anchor,
    reminderDaysBefore: 7,
    note: null,
    observanceId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const RECORDS = [record('Ada', '1990-12-10'), record('Grace', '1906-12-09')];
const PASSPHRASE = 'correct horse battery staple';
const NOW = new Date('2026-12-10T13:00:00.000Z');

/** Fast iterations for the tests that are not about strength. */
const FAST = { iterations: 1_000, now: NOW };

test('a sealed vault opens with the passphrase and returns the same dates', async () => {
  const sealed = await sealVault(PASSPHRASE, RECORDS, FAST);
  const payload = await openVault(PASSPHRASE, sealed);

  assert.equal(payload.format, 1);
  assert.equal(payload.savedAt, NOW.toISOString());
  assert.deepEqual(
    payload.records.map((entry) => entry.name),
    ['Ada', 'Grace'],
  );
});

test('the sealed string is what the server accepts, and carries its own parameters', async () => {
  const sealed = await sealVault(PASSPHRASE, RECORDS, FAST);

  // The server's shape check is `/^[A-Za-z0-9+/=_-]+$/`; anything else is a 400.
  assert.match(sealed, /^[A-Za-z0-9+/=_-]+$/);
  assert.equal(vaultStrength(sealed), 1_000);

  const envelope = JSON.parse(Buffer.from(sealed, 'base64').toString('utf8')) as Record<string, unknown>;
  assert.equal(envelope['v'], 1);
  assert.equal(envelope['kdf'], 'PBKDF2-SHA256');
  assert.equal(typeof envelope['salt'], 'string');
  assert.equal(typeof envelope['iv'], 'string');
  assert.equal(typeof envelope['data'], 'string');

  // The plaintext must not be in the envelope in any form.
  assert.equal(sealed.toLowerCase().includes(Buffer.from('Ada').toString('base64').toLowerCase()), false);
});

test('the default key derivation is the documented strength, not whatever felt big', async () => {
  assert.ok(PBKDF2_ITERATIONS >= 600_000);

  const sealed = await sealVault(PASSPHRASE, [], { now: NOW });
  assert.equal(vaultStrength(sealed), PBKDF2_ITERATIONS);
});

test('a wrong passphrase is refused, with a sentence a person can act on', async () => {
  const sealed = await sealVault(PASSPHRASE, RECORDS, FAST);

  await assert.rejects(
    () => openVault('correct horse battery stapler', sealed),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'wrong_passphrase');
      assert.match(error.message, /does not open/);
      return true;
    },
  );
});

test('a tampered ciphertext does not decrypt into something plausible', async () => {
  const sealed = await sealVault(PASSPHRASE, RECORDS, FAST);
  const envelope = JSON.parse(Buffer.from(sealed, 'base64').toString('utf8')) as Record<string, string>;

  // Flip one character of the ciphertext, keeping it base64 and the same length.
  const data = envelope['data'] ?? '';
  const flipped = (data[0] === 'A' ? 'B' : 'A') + data.slice(1);
  envelope['data'] = flipped;
  const tampered = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64');

  await assert.rejects(
    () => openVault(PASSPHRASE, tampered),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'wrong_passphrase');
      return true;
    },
  );
});

test('something that is not a vault at all is reported as corrupt, not as a bad passphrase', async () => {
  await assert.rejects(
    () => openVault(PASSPHRASE, 'not-a-vault'),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'corrupt');
      return true;
    },
  );

  const validBase64ButNotJson = Buffer.from('hello', 'utf8').toString('base64');
  await assert.rejects(
    () => openVault(PASSPHRASE, validBase64ButNotJson),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'corrupt');
      return true;
    },
  );
});

test('a passphrase too short to be worth deriving is refused before anything is encrypted', async () => {
  await assert.rejects(
    () => sealVault('short', RECORDS, FAST),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'wrong_passphrase');
      return true;
    },
  );
});

test('a backup that would exceed the quota is refused here, where the sentence is useful', async () => {
  // ~4 MB of names: over the client's limit, under the server's 8 MB account
  // quota, which is exactly the gap where a 413 would arrive after a slow upload.
  const many = Array.from({ length: 3_000 }, (_, index) =>
    record(`Person ${index} ${'x'.repeat(700)}`, '1990-01-01'),
  );

  await assert.rejects(
    () => sealVault(PASSPHRASE, many, FAST),
    (error: unknown) => {
      assert.ok(error instanceof VaultError);
      assert.equal(error.kind, 'too_large');
      return true;
    },
  );
});

test('a second save of the same dates produces a different ciphertext', async () => {
  // Random salt and IV per seal: two identical backups must not look identical
  // on the server, or the operator learns "nothing changed since Tuesday".
  const first = await sealVault(PASSPHRASE, RECORDS, FAST);
  const second = await sealVault(PASSPHRASE, RECORDS, FAST);
  assert.notEqual(first, second);

  // …and both still open, because the parameters travel with the file.
  assert.equal((await openVault(PASSPHRASE, first)).records.length, 2);
  assert.equal((await openVault(PASSPHRASE, second)).records.length, 2);
});
