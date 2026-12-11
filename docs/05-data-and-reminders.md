# Data and reminders

The store, its constraints, and the notification engine. This replaces `11` and
`12` and catches up with the two changes made since: schema v2 and the link from
a personal date back to the public observance it came from.

---

## 1. The record

```ts
type PersonalDate = {
  id: string;
  name: string;                    // 1..60 characters
  relationship: string | null;     // "Sister", "Mother", "Work"
  category: 'birthday' | 'anniversary' | 'milestone' | 'memorial' | 'custom';
  anchor: ISODate;                 // YYYY-MM-DD
  rule: 'annual' | 'monthly' | 'weekly' | 'once';
  reminderDaysBefore: number | null;   // 0..365, null = no reminder
  note: string | null;             // ≤ 280 characters
  observanceId: string | null;     // e.g. "obs-christmas" — v2
  createdAt: string;
  updatedAt: string;
};
```

**Occurrences are computed, never stored.** A rule plus an anchor covers
birthdays, anniversaries, monthly bills and weekly runs; expanding them into rows
would rewrite history every time a rule changed, and a stored date is a date that
can go stale.

`observanceId` is the join between the two halves: *Remember this day* on a
public record creates a personal date with a reminder and keeps the link, so the
detail page can say "In your dates" and the idea layer can offer something
relevant. Editing the words of a date never unlinks it; a hand-typed date is
always `null`.

## 2. One interface, two stores

`PersonalDateStore` is the contract. Two implementations, one behaviour:

| File | Platform | Notes |
| --- | --- | --- |
| `sqliteStore.ts` | iOS, Android | The real one. Written against a tiny `SqlEngine` interface, so the same code runs in tests on `node:sqlite` |
| `store.native.ts` | iOS, Android | Adapter only: expo-sqlite + WAL + foreign keys |
| `store.ts` | web preview | `localStorage`, so the browser preview survives a reload. Not a shipping store |

The engine seam exists because the shipping store used to be the only part of the
app no test could reach. Now `storeContract.ts` holds the behaviour once and both
stores run it (11 cases each), and `sqliteStore.test.ts` adds the SQL-specific
ones: idempotent migrations, a database from a newer build refused, CHECK
constraints that reject what the domain would refuse, and a failing migration
that rolls back cleanly.

## 3. Schema, and why each constraint exists

```sql
CREATE TABLE personal_dates (
  id                   TEXT PRIMARY KEY NOT NULL,
  name                 TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  relationship         TEXT,
  category             TEXT NOT NULL CHECK (category IN ('birthday','anniversary','milestone','memorial','custom')),
  anchor               TEXT NOT NULL CHECK (anchor GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  rule                 TEXT NOT NULL CHECK (rule IN ('annual','monthly','weekly','once')),
  reminder_days_before INTEGER CHECK (reminder_days_before IS NULL
                           OR (reminder_days_before >= 0 AND reminder_days_before <= 365)),
  note                 TEXT CHECK (note IS NULL OR length(note) <= 280),
  observance_id        TEXT,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
);
```

Dates are TEXT because SQLite has no date type and a date is not an instant; text
keeps date-only semantics end to end and sorts lexicographically. The CHECK
clauses are a last line of defence: a bug in the app cannot write a row the
domain cannot read. `scripts/verify-schema.mjs` runs every statement in `SQL`
against a real SQLite engine — 16 checks, including the rejections.

## 4. Migrations

Tracked by SQLite's own `user_version`, each migration inside a transaction, so a
failure leaves the database where it started rather than half-migrated. A
database written by a *newer* build throws `SchemaTooNewError` and keeps its
data: guessing at a future schema is worse than refusing to open it.

| Version | Change |
| ---: | --- |
| 1 | `app_meta`, `personal_dates`, two indexes |
| 2 | `observance_id` — additive and nullable; existing rows stay valid |

The rule for personal data: **only additive, backwards-compatible migrations.**
Nothing here will ever rewrite or drop a column that holds a user's dates.

## 5. Reading data back: validation, export, import

Anything that is not the app is untrusted — a file on disk, a paste, a record
written by an older build — so there is exactly one parser for it,
`src/domain/recordCodec.ts`. It enforces the same rules as the SQL schema (name
1–60, a real `YYYY-MM-DD` anchor, a known category and rule, a lead of 0–365)
and drops what fails rather than letting a half-record reach a screen. The web
store used to cast parsed JSON `as PersonalDate[]`, which is a promise the
compiler cannot keep about a file; it now validates.

**Export and import are a pair.** `buildExport` writes a pretty-printed JSON
block a person can read and copy; `parseImport` reads it back, accepts the
envelope or a bare array, reports how many entries it refused and why, and caps
a single paste at 2,000 records. `mergeImport` then adds only what is missing,
matching on id **and** on name + date + kind — so a backup whose ids were
regenerated does not duplicate anything — and never overwrites a stored record.
An export you cannot restore is a screenshot, not a backup.

Both directions are paste-based on purpose: no file picker, no permission, no
native module, and it works in the browser preview, which is where an export is
most likely to be needed.

## 6. Nothing is seeded

A first run is empty. The old build inserted three sample dates ("Ada's
birthday"); a stranger opening the app found someone else's family in it. Empty
state plus templates (`DATE_TEMPLATES`: birthday, anniversary, memorial, one-off)
fills the form's *shape* and nothing else — no name, no date, nothing saved until
the user does.

`app_meta` carries the catalogue cache (docs/06 §4) and flags that survive a wipe
(onboarding seen, reminder permission asked). Wiping dates is not wiping settings.

## 7. Reminders

**Plan, then schedule.** Planning is pure and tested; scheduling talks to the OS.

- Fire moment: `next occurrence − reminderDaysBefore` at **09:00 local**.
- Identifier: `mtd:<recordId>:<occurrenceDate>` — stable, so reconcile can cancel
  exactly what it created and nothing else. Notifications not starting `mtd:` are
  never touched.
- Horizon: the next **180 days**; at most **60** scheduled at once (iOS caps pending
  local notifications near 64, and starving the newest for the oldest is the wrong
  trade).
- Channel: `personal-dates`, importance **HIGH** — a timed reminder the user
  switched on earns a heads-up. The constants live in
  `src/notifications/androidChannels.ts` and `channels.test.ts` asserts them
  against the SDK's own enum, because the first version passed `3` believing it
  meant DEFAULT when it meant MIN (delivered, silent, unseen). See docs/07 §3.

| Situation | Behaviour |
| --- | --- |
| No lead time | No notification; the date still appears |
| Fire moment already passed today | Skipped, reported `past` |
| Exactly 09:00 today | Still scheduled |
| One-off date in the past | Skipped as `once-passed` |
| Monthly, 12 months out | One notification per occurrence |
| More than 60 plans | Soonest 60 kept, the rest reported as `cap` |

Copy is a sentence: *"Ada's birthday is tomorrow"*, *"Mum's birthday is in 14
days"*. No "Reminder:" prefix — the notification already is one.

## 8. Reconciliation

`reconcileReminders()` makes the OS match the store; it never appends. It cancels
our notifications that are no longer wanted and schedules the missing ones. It
runs on launch (once per session), on return to foreground (throttled to 30 s), on
any date write (debounced 400 ms), on the settings toggle (immediately, including
cancelling everything), and from a manual *Reschedule now*. Overlapping calls
share one run instead of racing.

## 9. What cannot be verified in this environment

No device, no simulator, no notification permission dialog: the scheduling code
and its planning are tested, the delivery is not. What a reviewer should check on
a phone: a reminder fires at 09:00 local across a DST change; a refused
permission leaves the date intact and the Settings row explains it; a wipe
cancels every `mtd:` notification; and a reinstall does not resurrect cancelled
ones.

## 10. Deliberately not built

Snooze, per-reminder times, repeating-ring alarms, ICS/calendar import and
export, attachments, and server-side push (which would mean shipping device
tokens off the device). Each is a real feature; none is on the path to the first
metric.
