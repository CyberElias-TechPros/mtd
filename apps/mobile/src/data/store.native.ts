/**
 * SQLite store — the product's store on iOS and Android.
 *
 * This file is only the adapter: it hands `createSqliteStore` an engine built
 * from `expo-sqlite`, plus the platform pragmas (WAL, foreign keys). Every query
 * and the migration walk live in `sqliteStore.ts`, which is covered by tests
 * against a real SQLite engine — the same statements `scripts/verify-schema.mjs`
 * proves in CI.
 */
import * as SQLite from 'expo-sqlite';
import type { PersonalDateStore } from './personalDateStore';
import { createSqliteStore, type SqlEngine } from './sqliteStore';

const DB_NAME = 'mark-the-date.db';

let connection: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  if (!connection) {
    connection = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      return db;
    })().catch((error: unknown) => {
      connection = null; // let the next call retry instead of caching a failure
      throw error;
    });
  }
  return connection;
}

const engine: SqlEngine = {
  async exec(sql) {
    const db = await open();
    await db.execAsync(sql);
  },
  async run(sql, params) {
    const db = await open();
    await db.runAsync(sql, params as SQLite.SQLiteBindParams);
  },
  async get<T>(sql: string, params: readonly unknown[]) {
    const db = await open();
    return (await db.getFirstAsync<T>(sql, params as SQLite.SQLiteBindParams)) ?? null;
  },
  async all<T>(sql: string, params: readonly unknown[]) {
    const db = await open();
    return db.getAllAsync<T>(sql, params as SQLite.SQLiteBindParams);
  },
  async transaction(fn) {
    const db = await open();
    await db.withTransactionAsync(fn);
  },
};

const store: PersonalDateStore = createSqliteStore(engine);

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
