/**
 * Does the schema apply, twice, to an empty database?
 *
 * `db/schema.sql` is executed by hand against production and by `scripts/migrate.mjs`
 * everywhere else. It has never been run by CI, which means the one file that
 * decides whether the product can store anything was checked by reading it.
 *
 * Two runs, not one: the file is documented as idempotent, and `CREATE TABLE IF
 * NOT EXISTS` is exactly the kind of claim that quietly stops being true when a
 * line is added without it.
 *
 * Then the tables the routes write to are counted, so a table renamed here and
 * not in `src/lib/db.ts` fails in a second rather than at three in the morning.
 */
import { readFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const schema = readFileSync(join(root, "db/schema.sql"), "utf8");
const dbPath = join(tmpdir(), `mtd-schema-${process.pid}.db`);

const problems = [];

try {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(dbPath);

  for (const pass of [1, 2]) {
    try {
      db.exec(schema);
    } catch (error) {
      problems.push(
        `pass ${pass}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const tables = new Set(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name),
  );

  const expected = [
    "accounts",
    "magic_links",
    "sessions",
    "vaults",
    "vault_history",
    "push_subscriptions",
    "reminders",
    "catalogue_reviews",
    "audit_log",
    "runtime_state",
  ];

  for (const table of expected) {
    if (!tables.has(table))
      problems.push(`table ${table} is missing after applying the schema`);
  }

  // The worker's heartbeat is the newest table and the only one with a single
  // row, which makes it the one most likely to be dropped by a careless edit.
  if (tables.has("runtime_state")) {
    const columns = db
      .prepare("PRAGMA table_info(runtime_state)")
      .all()
      .map((row) => row.name);
    for (const column of ["key", "value", "updated_at"]) {
      if (!columns.includes(column))
        problems.push(`runtime_state.${column} is missing`);
    }
  }

  db.close();
} finally {
  if (existsSync(dbPath)) rmSync(dbPath, { force: true });
}

if (problems.length > 0) {
  console.error("schema: does not apply cleanly\n");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(`schema: applies twice, idempotently; ${10} tables present`);
