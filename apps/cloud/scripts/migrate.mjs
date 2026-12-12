/**
 * Applies db/schema.sql to whatever DATABASE_URL points at.
 *
 * Run by hand, or from a deploy step; it is idempotent, so running it twice is
 * the same as running it once.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schema = readFileSync(resolve(root, 'db/schema.sql'), 'utf8');
const url = process.env.DATABASE_URL;

if (url && url.startsWith('postgres')) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: 1 });
  await pool.query(schema);
  await pool.end();
  console.log('[mtd] schema applied to Postgres');
} else {
  const { DatabaseSync } = await import('node:sqlite');
  const path = process.env.MTD_DB_PATH ?? '.data/dev.db';
  const { mkdirSync } = await import('node:fs');
  mkdirSync(dirname(resolve(root, path)), { recursive: true });
  const db = new DatabaseSync(resolve(root, path));
  db.exec(schema);
  db.close();
  console.log(`[mtd] schema applied to SQLite at ${path}`);
}
