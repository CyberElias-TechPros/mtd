# Data model and local storage

**Status:** personal dates persist. This is the step the scaffold was waiting for: every screen that shows a personal date now reads from a store, and every date a user adds survives a restart.

What changed, in one line: **the sample data moved out of the source and into the database**, and recurrence became a computation rather than a fixed month and day.

## 1. Why this came before more screens

docs/01 §7 and the build order in `apps/mobile/README.md` both said it: building screens on mock data means rebuilding every screen when the data model lands. The scaffold shook that out — Home, Calendar, My Dates, and the observance detail all read sample arrays with `{ month, day }` records that could not express a leap day, a monthly bill, or a date that happened once.

The model now covers:

- A birthday that repeats annually, including a 29 February anchor.
- An anniversary that repeats monthly (a rent date on the 31st).
- A weekly commitment (Sunday service, Saturday run).
- A one-off future date (a wedding) and a one-off past date (a memorial).
- A reminder lead time of 0–365 days, or none.

## 2. The record

One shape for all occasion types, in `src/domain/personalDate.ts`:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | `pd_<time>_<random>`; the database enforces uniqueness |
| `name` | `string` | 1–60 characters, trimmed; validated and constrained |
| `relationship` | `string \| null` | Free text: "Sister", "Work", "Church". Used for grouping and labels |
| `category` | `birthday \| anniversary \| milestone \| memorial \| custom` | Decides wording and which ideas are offered; does not change behaviour |
| `anchor` | `YYYY-MM-DD` | A real calendar date. For recurring rules it fixes the month/day or weekday |
| `rule` | `annual \| monthly \| weekly \| once` | How it repeats |
| `reminderDaysBefore` | `0–365 \| null` | `null` is "no reminder", `0` is "on the day" — never the same thing |
| `note` | `string \| null` | ≤280 characters, private |
| `createdAt`, `updatedAt` | ISO instants | `createdAt` is never rewritten by an update |

Two deliberate absences:

- **No year-of-birth field.** It invites a "turning 60" feature that needs a birth year and a consent decision; the anchor's year is stored and can serve later, but nothing reads it as an age yet.
- **No time field.** A personal date is a day. Reminder time-of-day is a setting, applied at scheduling.

## 3. Storage: one interface, two implementations

```
screens ──► personalDatesRepository (single snapshot, subscribes listeners)
              │
              ├──► store.native.ts  SQLite via expo-sqlite ──► the product
              └──► store.ts         localStorage         ──► browser preview only
```

`store.native.ts` and `store.ts` satisfy `PersonalDateStore` (list, get, insert, update, remove, wipe, flags). Metro resolves the platform suffix, so no screen imports either one directly.

Why the web implementation is not SQLite: expo-sqlite's web support needs COOP/COEP headers for `SharedArrayBuffer`, which the preview environment does not set. Rather than ship a blank page, the browser gets a store it can actually run. **The record shape is identical on both sides**, which is what keeps the same screens, the same domain code, and the same tests working on both.

The web preview therefore genuinely persists — reload the page and your dates are still there — but it is a preview store, not a shipping one: when the web shell exists (docs/10 §7) it will talk to the server.

## 4. Schema and constraints

`src/data/schema.ts` holds the DDL and every statement the native store issues. Dates are `TEXT` (`YYYY-MM-DD`): SQLite has no date type, the app's semantics are date-only, and text sorts lexicographically.

```sql
CREATE TABLE personal_dates (
  id                  TEXT PRIMARY KEY NOT NULL,
  name                TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  relationship        TEXT,
  category            TEXT NOT NULL CHECK (category IN ('birthday','anniversary','milestone','memorial','custom')),
  anchor              TEXT NOT NULL CHECK (anchor GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  rule                TEXT NOT NULL CHECK (rule IN ('annual','monthly','weekly','once')),
  reminder_days_before INTEGER CHECK (reminder_days_before IS NULL OR (reminder_days_before BETWEEN 0 AND 365)),
  note                TEXT CHECK (note IS NULL OR length(note) <= 280),
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);
```

The constraints are not decoration. A bug in the UI cannot write a record the domain cannot read, and the check is proven: `scripts/verify-schema.mjs` runs this exact SQL against SQLite and asserts that eight invalid writes are **rejected** — unknown category, unknown rule, malformed date, empty name, reminder beyond a year, negative reminder, over-long note, duplicate id.

`app_meta` holds key/value flags: the schema version lives in SQLite's own `user_version`, and `personal_dates_seeded` records that the samples have been offered.

## 5. Migrations

Forward-only, transactional, and guarded:

1. `PRAGMA user_version` is read; each migration with a higher version runs inside a transaction. A failure rolls back, leaving the database at the version it started from.
2. If the database's version is **newer** than the build supports, the store refuses to open and says so. Guessing at a future schema is how data gets silently corrupted.
3. Opening is lazy and memoised, with the failed promise discarded so the next attempt retries rather than caching an error.

Adding a column later is a new entry in `MIGRATIONS` with a higher version; nothing rewrites history.

## 6. Recurrence semantics

Occurrences are **computed, not stored** (`src/domain/occurrence.ts`). A rule plus an anchor can produce a year of rows; storing them would mean rewriting rows whenever a rule changed, and would make "next occurrence" a query instead of a function.

| Rule | Behaviour | Edge case, and the decision |
| --- | --- | --- |
| `annual` | Same month and day, next year once today has passed | A 29 February anchor is observed on **28 February** in common years. It stays inside the month and keeps the reminder rhythm. 1 March is the other convention — that is a settings question, not a bug |
| `monthly` | Same day each month | Clamped to the month's last day: a 31st becomes 30 April, 28 February. Clamping beats skipping — a bill must not vanish in February |
| `weekly` | Anchor + 7-day steps | Keeps the anchor weekday without storing a weekday type |
| `once` | The anchor only | Past one-off dates return `null` and drop out of upcoming lists; they are not deleted |

All arithmetic is UTC over ISO strings, so "3 days away" is the same answer in Lagos, London, and Auckland, at any hour, and across a daylight-saving boundary. This is tested, including the century leap rules (1900, 2000).

`upcomingOccurrences(records, {from, horizonDays})` expands **every** occurrence in the window, not one per record: a year contains twelve rents and fifty-two runs. Results are sorted by date, then name.

Reminders are not scheduled yet. `reminderDate(record, occurrence)` returns the date a notification should fire, which is the correct input for a local-notification scheduler; the time of day belongs to a setting.

## 7. Seeding, and why deletes are final

Three sample dates are inserted once on a device that has never been seeded: a sister's birthday, a mother's birthday that falls on Christmas (an intersection), and a work anniversary (a different year). They exercise an intersection, a near-term reminder, and a rolling year.

The guard is a **flag**, not "is the table empty". A user who deletes all three samples must not find them again on next launch — that is the difference between a demo and a product. The test suite asserts exactly this, and Settings → Internal → *Delete all personal dates* exercises it by hand.

## 8. States that are now reachable

The states added with batch 2 were honest placeholders. Three of them are now real:

| State | Trigger |
| --- | --- |
| Loading | The store opening; skeleton cards mirroring the real card, static under reduced motion |
| Empty | No records at all, including after a wipe |
| Error | The store failing to open, with the message and a retry |

## 9. Deliberately not built

| Not built | Why |
| --- | --- |
| Notification scheduling | Needs `expo-notifications`, a permission flow, and duplicate prevention across restarts. Next step |
| Sync, accounts | Local-first until the local value is proven (docs/06) |
| Encryption at rest | The OS sandbox is the current boundary; SQLCipher is a decision for when accounts or backups exist |
| Export and backup | Arrives with accounts; a file export is the smaller half and can come earlier |
| Contacts import | Needs permission UX and deduplication, and the value is unproven |
| Birthday ages | Needs a birth-year field and a consent decision |

## 10. Verification

```bash
cd apps/mobile
npm run typecheck     # tsc --noEmit, strict
npm test              # 20 tests: occurrence maths + store behaviour
npm run verify:schema # 16 checks against a real SQLite engine
npm run check         # all three
```

The schema check runs the **same SQL constants** the store issues, so a schema change that breaks a query fails the check rather than a user's first launch. It was written because this environment has no device: without it, the SQL would be text nobody had ever executed.

## 11. Next, in order

1. **Reminders** — `expo-notifications`, permission flow with the denied state already designed, `reminderDate` as the input, and reconciliation on app start (a device that was off must not miss or duplicate).
2. **Onboarding** — country → first content → first personal date → reminder permission, in that order.
3. **Content read path** — the observance index, cached, with the stale banner that already exists.
4. **Then** the remaining MVP screens from docs/04.
