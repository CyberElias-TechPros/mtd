/**
 * The shipping store, on a real SQLite engine.
 *
 * `store.native.ts` runs on a device; `createSqliteStore` is the same code with
 * the engine swapped for `node:sqlite`, so everything below is the store a user
 * actually gets — including the CHECK constraints, which is where a bad record
 * should die rather than at render time.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteStore, migrate, SchemaTooNewError, type SqlEngine } from './sqliteStore.ts';
import { contractCases } from './storeContract.ts';
import { createRecord } from '../domain/personalDate.ts';

function nodeEngine(db: DatabaseSync): SqlEngine {
  return {
    async exec(sql) {
      db.exec(sql);
    },
    async run(sql, params) {
      db.prepare(sql).run(...(params as never[]));
    },
    async get<T>(sql: string, params: readonly unknown[]) {
      return (db.prepare(sql).get(...(params as never[])) as T | undefined) ?? null;
    },
    async all<T>(sql: string, params: readonly unknown[]) {
      return db.prepare(sql).all(...(params as never[])) as T[];
    },
    async transaction(fn) {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const freshStore = async () => createSqliteStore(nodeEngine(new DatabaseSync(':memory:')));

for (const contractCase of contractCases) {
  test(`[sqlite] ${contractCase.name}`, async () => {
    await contractCase.run(freshStore);
  });
}

test('[sqlite] migrations are idempotent and land on the current version', async () => {
  const db = new DatabaseSync(':memory:');
  const engine = nodeEngine(db);

  assert.equal(await migrate(engine), 2);
  assert.equal(await migrate(engine), 2, 'running it twice changes nothing');
  assert.equal((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 2);
});

test('[sqlite] a database from a newer build is refused, not guessed', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA user_version = 99');
  await assert.rejects(() => migrate(nodeEngine(db)), SchemaTooNewError);
  assert.equal((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 99);
});

test('[sqlite] the database itself rejects records the domain would refuse', async () => {
  const db = new DatabaseSync(':memory:');
  const store = createSqliteStore(nodeEngine(db));
  const record = createRecord(
    {
      name: 'Ada',
      relationship: null,
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: null,
    },
    { now: new Date('2026-12-10T09:00:00.000Z') },
  );
  await store.insert(record);

  // Bypass the domain on purpose: this is the last line of defence.
  assert.throws(() => db.exec(`UPDATE personal_dates SET anchor = '14/12/1998'`), /CHECK/i);
  assert.throws(() => db.exec(`UPDATE personal_dates SET category = 'anniversary-ish'`), /CHECK/i);
  assert.throws(() => db.exec(`UPDATE personal_dates SET reminder_days_before = 400`), /CHECK/i);
  assert.throws(() => db.exec(`UPDATE personal_dates SET name = '   '`), /CHECK/i);
  assert.throws(() => db.exec(`UPDATE personal_dates SET note = '${'x'.repeat(281)}'`), /CHECK/i);

  assert.equal((await store.list())[0]?.name, 'Ada', 'every rejected write left the row intact');
});

test('[sqlite] a failing migration rolls back instead of half-applying', async () => {
  const db = new DatabaseSync(':memory:');
  const engine = nodeEngine(db);
  const broken: SqlEngine = {
    ...engine,
    async exec(sql) {
      if (sql.includes('CREATE INDEX')) throw new Error('disk full');
      await engine.exec(sql);
    },
  };

  await assert.rejects(() => migrate(broken), /disk full/);
  const version = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  assert.equal(version, 0, 'the version stays where it was');
  const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as {
    name: string;
  }[];
  assert.deepEqual(tables, [], 'and so does the schema');
});
