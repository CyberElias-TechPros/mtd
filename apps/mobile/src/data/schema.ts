/**
 * The local database, as SQL.
 *
 * One source of truth for the schema, the migrations, and every statement the
 * SQLite store runs. `scripts/verify-schema.mjs` executes this exact text
 * against a real SQLite engine in CI, so the constraints below are proven, not
 * assumed.
 *
 * Design notes (see docs/05):
 *
 *  - **Dates are TEXT `YYYY-MM-DD`.** SQLite has no date type, and a date is not
 *    an instant. Storing text keeps the app's date-only semantics intact end to
 *    end and sorts lexicographically.
 *  - **Recurrence is data, not a library.** A rule plus an anchor covers
 *    birthdays, anniversaries, monthly bills, and weekly runs. Occurrences are
 *    computed in TypeScript (`src/domain/occurrence.ts`) rather than expanded
 *    into rows, so a change of rule never rewrites history.
 *  - **Constraints are real.** The CHECK clauses reject impossible categories,
 *    malformed dates, and reminder lead times outside 0–365. A bug in the app
 *    cannot write a record the domain cannot read.
 *  - **`app_meta`** carries the cached catalogue and its fetch time, plus the
 *    flags that survive a wipe (onboarding, reminder permission).
 */

export const SCHEMA_VERSION = 2;

export const MIGRATIONS: { version: number; statements: string[] }[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS app_meta (
        key   TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS personal_dates (
        id                  TEXT PRIMARY KEY NOT NULL,
        name                TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
        relationship        TEXT,
        category            TEXT NOT NULL CHECK (category IN ('birthday','anniversary','milestone','memorial','custom')),
        anchor              TEXT NOT NULL CHECK (anchor GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        rule                TEXT NOT NULL CHECK (rule IN ('annual','monthly','weekly','once')),
        reminder_days_before INTEGER CHECK (
                              reminder_days_before IS NULL
                              OR (reminder_days_before >= 0 AND reminder_days_before <= 365)
                            ),
        note                TEXT CHECK (note IS NULL OR length(note) <= 280),
        created_at          TEXT NOT NULL,
        updated_at          TEXT NOT NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_personal_dates_anchor ON personal_dates (anchor);`,
      `CREATE INDEX IF NOT EXISTS idx_personal_dates_name ON personal_dates (name COLLATE NOCASE);`,
    ],
  },
  {
    /**
     * v2 — the link from a personal date back to the public observance it was
     * started from. Nullable, and additive: existing rows stay valid, which is
     * the only kind of migration this app will ever ship for personal data.
     */
    version: 2,
    statements: [`ALTER TABLE personal_dates ADD COLUMN observance_id TEXT;`],
  },
];

/** Every statement the store runs, so verification covers the real queries. */
export const SQL = {
  list: `SELECT * FROM personal_dates ORDER BY name COLLATE NOCASE ASC`,
  get: `SELECT * FROM personal_dates WHERE id = ?`,
  insert: `INSERT INTO personal_dates
      (id, name, relationship, category, anchor, rule, reminder_days_before, note, observance_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  update: `UPDATE personal_dates SET
      name = ?, relationship = ?, category = ?, anchor = ?, rule = ?,
      reminder_days_before = ?, note = ?, observance_id = ?, updated_at = ?
    WHERE id = ?`,
  remove: `DELETE FROM personal_dates WHERE id = ?`,
  count: `SELECT COUNT(*) AS count FROM personal_dates`,
  getMeta: `SELECT value FROM app_meta WHERE key = ?`,
  setMeta: `INSERT INTO app_meta (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  wipe: `DELETE FROM personal_dates`,
} as const;
