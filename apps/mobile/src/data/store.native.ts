/**
 * SQLite store — the product's store on iOS and Android.
 *
 * Migrations are applied once, tracked by SQLite's own `user_version`, and each
 * migration runs inside a transaction so a failure leaves the database at the
 * version it started from rather than half-migrated.
 *
 * The statements here are exactly the ones `scripts/verify-schema.mjs` runs
 * against a real SQLite engine, so a schema change that breaks a query fails in
 * the check, not in a user's hands.
 */
import * as SQLite from 'expo-sqlite';
import type { PersonalDate } from '../domain/personalDate';
import type { PersonalDateStore } from './personalDateStore';
import { MIGRATIONS, SCHEMA_VERSION, SQL } from './schema';

type Row = {
  id: string;
  name: string;
  relationship: string | null;
  category: PersonalDate['category'];
  anchor: string;
  rule: PersonalDate['rule'];
  reminder_days_before: number | null;
  note: string | null;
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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const DB_NAME = 'mark-the-date.db';

let connection: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  if (!connection) {
    connection = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await migrate(db);
      return db;
    })().catch((error) => {
      connection = null; // let the next call retry instead of caching a failure
      throw error;
    });
  }
  return connection;
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  if (version > SCHEMA_VERSION) {
    // A newer build wrote this database. Do not guess: fail loudly, keep the data.
    throw new Error(
      `This database was written by a newer version of the app (schema ${version}, this build supports ${SCHEMA_VERSION}).`,
    );
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
    });
    await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    version = migration.version;
  }
}

const store: PersonalDateStore = {
  async list() {
    const db = await open();
    const rows = await db.getAllAsync<Row>(SQL.list);
    return rows.map(toRecord);
  },

  async get(id) {
    const db = await open();
    const row = await db.getFirstAsync<Row>(SQL.get, id);
    return row ? toRecord(row) : null;
  },

  async insert(record) {
    const db = await open();
    await db.runAsync(
      SQL.insert,
      record.id,
      record.name,
      record.relationship,
      record.category,
      record.anchor,
      record.rule,
      record.reminderDaysBefore,
      record.note,
      record.createdAt,
      record.updatedAt,
    );
  },

  async update(record) {
    const db = await open();
    await db.runAsync(
      SQL.update,
      record.name,
      record.relationship,
      record.category,
      record.anchor,
      record.rule,
      record.reminderDaysBefore,
      record.note,
      record.updatedAt,
      record.id,
    );
  },

  async remove(id) {
    const db = await open();
    await db.runAsync(SQL.remove, id);
  },

  async wipe() {
    const db = await open();
    await db.runAsync(SQL.wipe);
  },

  async getFlag(key) {
    const db = await open();
    const row = await db.getFirstAsync<{ value: string }>(SQL.getMeta, key);
    return row?.value ?? null;
  },

  async setFlag(key, value) {
    const db = await open();
    await db.runAsync(SQL.setMeta, key, value);
  },
};

export function getStore(): PersonalDateStore {
  return store;
}

/** Escape hatch for tests and a future "reset everything" action. */
export async function closeStore(): Promise<void> {
  if (!connection) return;
  const db = await connection;
  await db.closeAsync();
  connection = null;
}
