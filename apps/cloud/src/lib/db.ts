/**
 * One SQL dialect, two engines.
 *
 * Supabase is Postgres; the tests and a laptop are SQLite. Rather than keep two
 * query layers in step — the classic way a test suite stops describing
 * production — every statement is written in the subset both understand, with
 * `?` placeholders that the Postgres driver rewrites into `$1, $2, …`. If a
 * query runs in a test it runs in production, because it is the same string.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

export type Row = Record<string, unknown>;

export interface Db {
  readonly driver: 'postgres' | 'sqlite';
  all<T extends Row = Row>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  get<T extends Row = Row>(sql: string, params?: readonly unknown[]): Promise<T | null>;
  run(sql: string, params?: readonly unknown[]): Promise<void>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

export const schemaPath = resolve(dirname(fileURLToPath(import.meta.url)), '../../db/schema.sql');

/** Rewrites `?` placeholders into Postgres's numbered form. */
export function toPostgres(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

class SqliteDb implements Db {
  readonly driver = 'sqlite' as const;
  readonly #db: DatabaseSync;

  constructor(path: string) {
    this.#db = new DatabaseSync(path);
    this.#db.exec('PRAGMA foreign_keys = ON;');
    if (path !== ':memory:') this.#db.exec('PRAGMA journal_mode = WAL;');
  }

  async all<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T[]> {
    return this.#db.prepare(sql).all(...(params as never[])) as T[];
  }

  async get<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T | null> {
    const row = this.#db.prepare(sql).get(...(params as never[]));
    return (row ?? null) as T | null;
  }

  async run(sql: string, params: readonly unknown[] = []): Promise<void> {
    this.#db.prepare(sql).run(...(params as never[]));
  }

  async exec(sql: string): Promise<void> {
    this.#db.exec(sql);
  }

  async close(): Promise<void> {
    this.#db.close();
  }
}

interface PgLike {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Row[] }>;
  end: () => Promise<void>;
}

class PostgresDb implements Db {
  readonly driver = 'postgres' as const;
  // Typed structurally and loaded lazily so importing this module does not drag
  // `pg` into the test run, which never takes this branch.
  readonly #pool: PgLike;

  constructor(connectionString: string) {
    const { Pool } = pgModule();
    this.#pool = new Pool({ connectionString, max: 5 }) as PgLike;
  }

  async all<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T[]> {
    const result = await this.#pool.query(toPostgres(sql), [...params]);
    return result.rows as T[];
  }

  async get<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T | null> {
    const rows = await this.all<T>(sql, params);
    return rows[0] ?? null;
  }

  async run(sql: string, params: readonly unknown[] = []): Promise<void> {
    await this.#pool.query(toPostgres(sql), [...params]);
  }

  async exec(sql: string): Promise<void> {
    await this.#pool.query(sql);
  }

  async close(): Promise<void> {
    await this.#pool.end();
  }
}

/** `pg` is CommonJS; `createRequire` is how an ESM build loads it without a default-export guess. */
function pgModule(): { Pool: new (config: { connectionString: string; max?: number }) => unknown } {
  const load = createRequire(import.meta.url);
  return load('pg') as { Pool: new (config: { connectionString: string; max?: number }) => unknown };
}

let instance: Db | null = null;

export function getDb(): Db {
  if (instance) return instance;
  const url = process.env.DATABASE_URL;
  if (url && url.startsWith('postgres')) {
    instance = new PostgresDb(url);
  } else {
    const path = process.env.MTD_DB_PATH ?? ':memory:';
    instance = new SqliteDb(path);
  }
  return instance;
}

/** Drops the connection — used by tests, which start each file on a clean DB. */
export async function closeDb(): Promise<void> {
  if (!instance) return;
  await instance.close();
  instance = null;
}

/** Applies `db/schema.sql`. Idempotent: every statement is `IF NOT EXISTS`. */
export async function migrate(db: Db = getDb()): Promise<void> {
  await db.exec(readFileSync(schemaPath, 'utf8'));
}
