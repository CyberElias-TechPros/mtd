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
  readonly #urls: string[];
  #pool: PgLike | null = null;
  #chosen: string | null = null;

  constructor(urls: string[]) {
    this.#urls = urls;
  }

  /** Connects to the first candidate that answers, once, and remembers it. */
  async #connection(): Promise<PgLike> {
    if (this.#pool) return this.#pool;
    const { Pool } = pgModule();
    let lastError: unknown = null;

    for (const url of this.#urls) {
      const pool = new Pool({
        connectionString: url,
        max: 5,
        connectionTimeoutMillis: 8_000,
        // Supabase presents a managed certificate the public roots do not sign;
        // the connection is still TLS, and the pooler is reached by hostname.
        ssl: url.includes('localhost') ? undefined : { rejectUnauthorized: false },
      }) as PgLike;
      try {
        await pool.query('SELECT 1');
        this.#pool = pool;
        this.#chosen = url;
        return pool;
      } catch (error) {
        lastError = error;
        await pool.end().catch(() => undefined);
      }
    }
    throw new Error(
      `No database answered (${this.#urls.length} candidate${this.#urls.length === 1 ? '' : 's'} tried): ${
        lastError instanceof Error ? lastError.message : 'unknown error'
      }`,
    );
  }

  /** Which candidate is live — shown by /api/health so a wrong host is obvious. */
  get chosenHost(): string | null {
    if (!this.#chosen) return null;
    try {
      return new URL(this.#chosen).hostname;
    } catch {
      return null;
    }
  }

  async all<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T[]> {
    const pool = await this.#connection();
    const result = await pool.query(toPostgres(sql), [...params]);
    return result.rows as T[];
  }

  async get<T extends Row = Row>(sql: string, params: readonly unknown[] = []): Promise<T | null> {
    const rows = await this.all<T>(sql, params);
    return rows[0] ?? null;
  }

  async run(sql: string, params: readonly unknown[] = []): Promise<void> {
    const pool = await this.#connection();
    await pool.query(toPostgres(sql), [...params]);
  }

  async exec(sql: string): Promise<void> {
    const pool = await this.#connection();
    await pool.query(sql);
  }

  async close(): Promise<void> {
    if (this.#pool) await this.#pool.end();
    this.#pool = null;
  }
}

/** `pg` is CommonJS; `createRequire` is how an ESM build loads it without a default-export guess. */
interface PoolConfig {
  connectionString: string;
  max?: number;
  connectionTimeoutMillis?: number;
  ssl?: { rejectUnauthorized: boolean } | undefined;
}

function pgModule(): { Pool: new (config: PoolConfig) => unknown } {
  const load = createRequire(import.meta.url);
  return load('pg') as { Pool: new (config: PoolConfig) => unknown };
}

let instance: Db | null = null;

/**
 * `DATABASE_URL` may hold more than one Postgres URL, comma-separated, and the
 * first one that answers is used.
 *
 * That is not decoration: Supabase routes a project through one of several
 * pooler hosts (`aws-0-…`, `aws-1-…`), the right one is a property of the
 * project rather than the region, and getting it wrong is a five-minute outage
 * on a deployment nobody can test from a sandbox. Two candidates and a connect
 * probe turn that into a non-event.
 */
export function postgresCandidates(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith('postgres'));
}

export function getDb(): Db {
  if (instance) return instance;
  const candidates = postgresCandidates(process.env.DATABASE_URL);
  if (candidates.length > 0) {
    instance = new PostgresDb(candidates);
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
