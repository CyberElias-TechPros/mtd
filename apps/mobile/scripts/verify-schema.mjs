/**
 * Executes the real schema and the real statements against a real SQLite engine.
 *
 *   node --experimental-sqlite scripts/verify-schema.mjs
 *
 * Why this exists: the SQLite store only runs on a device, and this environment
 * has no device. Without this check, `schema.ts` would be text nobody had ever
 * run. With it, the migrations, the CHECK constraints, and every query the store
 * issues are proven — including the failures, which is the point of constraints.
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS, SCHEMA_VERSION, SQL } from '../src/data/schema.ts';

const db = new DatabaseSync(':memory:');

function migrate() {
  const { user_version: version = 0 } = db.prepare('PRAGMA user_version').get() ?? {};
  assert.ok(version <= SCHEMA_VERSION, 'database is newer than this build');

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    db.exec('BEGIN');
    try {
      for (const statement of migration.statements) db.exec(statement);
      db.exec(`PRAGMA user_version = ${migration.version}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return db.prepare('PRAGMA user_version').get().user_version;
}

const inserted = [
  [
    'pd_ada',
    "Ada's birthday",
    'Sister',
    'birthday',
    '1998-12-14',
    'annual',
    7,
    'She prefers a call to a gift.',
    null,
    '2026-12-10T09:00:00.000Z',
    '2026-12-10T09:00:00.000Z',
  ],
  [
    'pd_mum',
    "Mum's birthday",
    'Mother',
    'birthday',
    '1962-12-25',
    'annual',
    14,
    null,
    'obs-christmas',
    '2026-12-10T09:00:00.000Z',
    '2026-12-10T09:00:00.000Z',
  ],
  [
    'pd_leap',
    'Leap-day anniversary',
    null,
    'anniversary',
    '2024-02-29',
    'annual',
    3,
    null,
    null,
    '2026-12-10T09:00:00.000Z',
    '2026-12-10T09:00:00.000Z',
  ],
];

let checks = 0;
const ok = (label) => {
  checks += 1;
  console.log(`  ok  ${label}`);
};

console.log(`schema v${SCHEMA_VERSION}`);

// 1. Migrations apply, and are idempotent.
assert.equal(migrate(), SCHEMA_VERSION);
assert.equal(migrate(), SCHEMA_VERSION);
ok('migrations apply and re-run without error');

// 2. Insert through the store's own statement.
const insert = db.prepare(SQL.insert);
for (const row of inserted) insert.run(...row);
assert.equal(db.prepare(SQL.count).get().count, 3);
ok('insert + count');

// 3. List returns every record, ordered by name, case-insensitively.
const listed = db.prepare(SQL.list).all();
assert.deepEqual(
  listed.map((r) => r.name),
  ["Ada's birthday", 'Leap-day anniversary', "Mum's birthday"],
);
ok('list ordering');

// 4. Nulls survive a round trip: a null relationship is not an empty string, and
//    a zero-day reminder is not null.
const leap = db.prepare(SQL.get).get('pd_leap');
assert.equal(leap.relationship, null);
assert.equal(leap.observance_id, null, 'a hand-typed date has no observance');
assert.equal(
  db.prepare(SQL.get).get('pd_mum').observance_id,
  'obs-christmas',
  'a date started from a public observance keeps the link',
);
assert.equal(leap.note, null);
assert.equal(leap.reminder_days_before, 3);
assert.equal(leap.anchor, '2024-02-29');
ok('nullable columns round-trip');

// 5. Update only touches the row it names.
db.prepare(SQL.update).run(
  "Ada's birthday (edited)",
  'Sister',
  'birthday',
  '1998-12-14',
  'annual',
  30,
  'She prefers a call to a gift.',
  null,
  '2026-12-11T08:00:00.000Z',
  'pd_ada',
);
const updated = db.prepare(SQL.get).get('pd_ada');
assert.equal(updated.name, "Ada's birthday (edited)");
assert.equal(updated.reminder_days_before, 30);
assert.equal(updated.created_at, '2026-12-10T09:00:00.000Z', 'created_at is not rewritten');
assert.equal(updated.updated_at, '2026-12-11T08:00:00.000Z');
assert.equal(db.prepare(SQL.count).get().count, 3);
ok('update preserves created_at and row count');

// 6. Meta upsert — used for the seed flag.
db.prepare(SQL.setMeta).run('personal_dates_seeded', 'true');
db.prepare(SQL.setMeta).run('personal_dates_seeded', 'true');
assert.equal(db.prepare(SQL.getMeta).get('personal_dates_seeded').value, 'true');
assert.equal(db.prepare('SELECT COUNT(*) AS c FROM app_meta').get().c, 1);
ok('meta upsert is idempotent');

// 7. The constraints reject what the domain would reject. Each of these must throw.
const rejects = [
  ['unknown category', ['x', 'Bad category', null, 'party', '1990-01-01', 'annual', null, null, 't', 't']],
  ['unknown rule', ['x', 'Bad rule', null, 'birthday', '1990-01-01', 'hourly', null, null, 't', 't']],
  ['impossible date shape', ['x', 'Bad date', null, 'birthday', '1990-2-1', 'annual', null, null, 't', 't']],
  ['empty name', ['x', '   ', null, 'birthday', '1990-01-01', 'annual', null, null, 't', 't']],
  [
    'reminder beyond a year',
    ['x', 'Long lead', null, 'birthday', '1990-01-01', 'annual', 400, null, 't', 't'],
  ],
  ['negative reminder', ['x', 'Negative', null, 'birthday', '1990-01-01', 'annual', -1, null, 't', 't']],
  [
    'note over 280 characters',
    ['x', 'Long note', null, 'birthday', '1990-01-01', 'annual', null, 'x'.repeat(281), 't', 't'],
  ],
  [
    'duplicate primary key',
    ['pd_mum', 'Duplicate', null, 'birthday', '1990-01-01', 'annual', null, null, 't', 't'],
  ],
];
for (const [label, params] of rejects) {
  assert.throws(() => insert.run(...params), undefined, `${label} should be rejected`);
  checks += 1;
  console.log(`  ok  rejects ${label}`);
}

// 8. Delete is scoped to one row.
db.prepare(SQL.remove).run('pd_leap');
assert.equal(db.prepare(SQL.count).get().count, 2);
assert.equal(db.prepare(SQL.get).get('pd_leap'), undefined);
ok('delete is scoped');

// 9. Wipe leaves an empty, still-valid table.
db.exec(SQL.wipe);
assert.equal(db.prepare(SQL.count).get().count, 0);
assert.equal(db.prepare('PRAGMA user_version').get().user_version, SCHEMA_VERSION);
ok('wipe keeps the schema');

console.log(`\n${checks} checks passed against SQLite ${db.prepare('SELECT sqlite_version() AS v').get().v}`);
