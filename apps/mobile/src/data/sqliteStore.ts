/**
 * The SQLite store, written against a tiny engine interface instead of
 * `expo-sqlite` directly.
 *
 * Why the indirection: the store that ships on a phone was the only part of the
 * app that no test could reach, because `expo-sqlite` needs a device. With the
 * engine behind an interface, the same code — same queries, same migrations,
 * same error messages — runs in CI against `node:sqlite`, and the platform file
 * shrinks to forty lines of adapter.
 *
 * `src/data/store.native.ts` supplies the expo engine; `sqliteStore.test.ts`
 * supplies a Node one and runs the shared store contract against it.
 */
import type { PersonalDate } from '../domain/personalDate.ts';
import type { PersonalDateStore } from './personalDateStore.ts';
import { MIGRATIONS, SCHEMA_VERSION, SQL } from './schema.ts';

export type SqlEngine = {
  exec(sql: string): Promise<void>;
  run(sql: string, params: readonly unknown[]): Promise<void>;
  get<T>(sql: string, params: readonly unknown[]): Promise<T | null>;
  all<T>(sql: string, params: readonly unknown[]): Promise<T[]>;
  /** Runs `fn` atomically: all of it, or none of it. */
  transaction(fn: () => Promise<void>): Promise<void>;
};

type Row = {
  id: string;
  name: string;
  relationship: string | null;
  category: PersonalDate['category'];
  anchor: string;
  rule: PersonalDate['rule'];
  reminder_days_before: number | null;
  note: string | null;
  observance_id: string | null;
  created_at: string;
  updated_at: string;
};

function toRecord(row: Row): PersonalDate {
  return {
    id: row.id,
    name: row.name,
    relationship: row.relationship,
    category: row.category,
    anchor: row.anchor,
    rule: row.rule,
    reminderDaysBefore: row.reminder_days_before,
    note: row.note,
    observanceId: row.observance_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SchemaTooNewError extends Error {
  constructor(found: number) {
    super(
      `This database was written by a newer version of the app (schema ${found}, this build supports ${SCHEMA_VERSION}).`,
    );
    this.name = 'SchemaTooNewError';
  }
}

/**
 * Applies every migration the database has not seen, each inside a transaction,
 * so a failure leaves it at the version it started from rather than half-migrated.
 */
export async function migrate(engine: SqlEngine): Promise<number> {
  const row = await engine.get<{ user_version: number }>('PRAGMA user_version', []);
  let version = row?.user_version ?? 0;

  if (version > SCHEMA_VERSION) {
    // A newer build wrote this database. Do not guess: fail loudly, keep the data.
    throw new SchemaTooNewError(version);
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    await engine.transaction(async () => {
      for (const statement of migration.statements) await engine.exec(statement);
    });
    // PRAGMA does not take bound parameters, and the value is our own integer.
    await engine.exec(`PRAGMA user_version = ${migration.version}`);
    version = migration.version;
  }

  return version;
}

export function createSqliteStore(engine: SqlEngine): PersonalDateStore {
  let ready: Promise<void> | null = null;

  /** Migrate once per store instance, and retry rather than cache a failure. */
  function open(): Promise<void> {
    if (!ready) {
      ready = migrate(engine).then(
        () => undefined,
        (error: unknown) => {
          ready = null;
          throw error;
        },
      );
    }
    return ready;
  }

  return {
    async list() {
      await open();
      const rows = await engine.all<Row>(SQL.list, []);
      return rows.map(toRecord);
    },

    async get(id) {
      await open();
      const row = await engine.get<Row>(SQL.get, [id]);
      return row ? toRecord(row) : null;
    },

    async insert(record) {
      await open();
      await engine.run(SQL.insert, [
        record.id,
        record.name,
        record.relationship,
        record.category,
        record.anchor,
        record.rule,
        record.reminderDaysBefore,
        record.note,
        record.observanceId,
        record.createdAt,
        record.updatedAt,
      ]);
    },

    async update(record) {
      await open();
      await engine.run(SQL.update, [
        record.name,
        record.relationship,
        record.category,
        record.anchor,
        record.rule,
        record.reminderDaysBefore,
        record.note,
        record.observanceId,
        record.updatedAt,
        record.id,
      ]);
    },

    async remove(id) {
      await open();
      await engine.run(SQL.remove, [id]);
    },

    async wipe() {
      await open();
      await engine.run(SQL.wipe, []);
    },

    async getFlag(key) {
      await open();
      const row = await engine.get<{ value: string }>(SQL.getMeta, [key]);
      return row?.value ?? null;
    },

    async setFlag(key, value) {
      await open();
      await engine.run(SQL.setMeta, [key, value]);
    },
  };
}
