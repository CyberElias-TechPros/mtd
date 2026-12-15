# 17 — What is still missing, in the order it should be built

The question was: *what does this app need in every area before it works right
for everybody?* This is the answer, ordered by what blocks the most users for the
least work. Everything not marked **(owner)** can be built in this repository.

The test applied to each item: **can a real person finish the job they came for,
and is the app honest about it when it cannot?** A missing feature is a gap; a
feature that pretends is a bug.

---

## 0. The five that actually matter

| # | Gap | Who it hurts | Why it is first |
|---|---|---|---|
| 1 | **1,007 of 1,052 catalogue records are machine-imported and unreviewed** | Anyone relying on a date a person has not checked | **Narrowed on 2026-12-10**: the count is now 243 of 249 countries (1,051 records) after the offline import from `python-holidays` (MIT) — the breadth gap that made this row #1 is closed. What remains is depth: the imported half is `provisional`, the app says so on each record, and reviewing it is per-record work in §C |
| 2 | **No way in or out of another calendar** — *ICS* | Everyone who already keeps birthdays somewhere | Nobody retypes 40 birthdays to try an app, and nobody stores them in a place they cannot leave. **Built** — see §1 |
| 3 | ~~The encrypted backup has no client~~ **Built** | — | A server feature with no way to use it is a claim, not a feature |
| 4 | **Reminders have no snooze or "done"** | Everyone, on the day | A reminder you cannot dismiss is a notification you learn to ignore |
| 5 | **Nobody has run it on a real phone** (owner) | Everyone | Scheduler, channels, permission dialogs and tap targets are the four things code review cannot see |

---

## 1. Built in this pass: iCalendar, both directions

`src/domain/ics.ts`, 10 tests, wired into Settings.

- **Import**: a Google/Apple/Outlook `.ics` pasted into *Settings → Add from a
  file*. Events become dates; a date with no recurrence that is already in the
  past becomes yearly (a 1988 `DTSTART` means a birthday, not a one-off), and the
  screen counts what it could not read rather than losing it silently.
- **Export**: *Settings → Export → Add these to another calendar* writes an
  `.ics` that any calendar opens. Yearly for birthdays, `TRANSP:TRANSPARENT` so
  nobody is marked busy, **no `VALARM`** so reminders are not delivered twice.
- **Deliberately not done**: `EXDATE`, `BYDAY`, `UNTIL` are recognised and
  simplified, and the event is flagged `complexRule` so the UI can say so. Half a
  rule is a date that is wrong once a year.

This is the single largest onboarding change available without data: it turns
"start from nothing" into "paste your calendar".

---

## 2. Next, in order

### A. The vault client — **done**
`src/platform/vault.ts` + `getCloudVault`/`putCloudVault` + the Settings section.
PBKDF2-SHA256 (600,000 iterations, 16-byte salt) → AES-256-GCM (12-byte IV), the
parameters travelling inside the envelope so a future increase never orphans an
old file. The server's version claim is respected: a `409` is reported as "another
device saved a newer copy; nothing was overwritten", never silently retried.
Restore merges through the same `importDates` path as a pasted backup, so it
cannot duplicate what is already on the device.

Two things this deliberately does not fix: **the passphrase is not recoverable**
(no escrow, by design — and the field says so), and **Android still has no client**
(`cloudAvailable()` is false there, and a switch that cannot keep its word is
worse than no switch).

### B. Reminder actions: snooze and done
Android notification actions ("Done", "Snooze 1 day"), a `reminderResponse`
handler that cancels or re-fires, and a row in My Dates showing what was done.
Needs a device to prove (O4). The domain part — `snoozeUntil(plan, now)` — is
testable here today.

### C. The catalogue, honestly (owner for network)
`catalogue:sync --all` needs `date.nager.at`; the sandbox cannot reach it — which
is why `npm run catalogue:import` now computes the same two years offline from
`python-holidays` (§2a of `docs/06`). Nager remains the source whenever it is
reachable; the two produce the same shape and the same provisional review status.
What
*can* be built here: the import queue UI, the per-country coverage screen ("Japan:
4 records, provisional: 0"), and the review console's bulk actions — so that when
the sync runs, 100 countries are reviewable rather than dumped.

### D. Onboarding asks the country (M2-07)
One optional question on first run: "Which countries' holidays do you want?" →
filters the catalogue and the Explore screen. It is the difference between 48
dates and the 6 a person cares about.

### E. Deletion without the app (M4-13)
`POST /api/account/delete` with an email → a single-use token → a page whose
button deletes. Needs a `purpose` column on `magic_links` so a deletion token
cannot be spent on sign-in; that is the reason it was not rushed.

### F. The operational floor (owner, cheap)
O7 (`db/cron.sql` in Supabase), O8 (Search Console + Bing), M7-01 (an external
monitor on `/api/health`), M7-04 (a rehearsed restore). Every one is a
dashboard step, and without them nobody finds out the app is broken before a user
says so.

### G. Localisation
`en-GB` hardcoded is a 20-country ceiling on a product that wants 249. Strings,
date formats and the first-run language question. Large, mechanical, and best
done after the catalogue widens.

---

## 3. By user story — the flows, end to end

| Story | Works today | Where it stops |
|---|---|---|
| "I have 40 birthdays in my phone's calendar" | Paste the `.ics`, preview, merge, undo by deleting | Nothing — this is the new path |
| "I want my birthdays in Google Calendar" | Export → `.ics` → import there | Nothing |
| "Remind me two days before" | Per date, at a chosen hour, on the device | No snooze/done (§2B) |
| "My phone was stolen" | The dates were only on the phone | Vault client (§2A), or an export kept elsewhere |
| "I'm moving to a new phone" | Export → paste on the new one | No device-to-device transfer (deliberate: no accounts by default) |
| "I don't want it any more" | Delete all dates; delete the account | Self-serve deletion without the app (§2E) |
| "When is Eid?" | The record says "not computed", with its source | A lunar source (§M9-07); guessing is worse |
| "My country isn't there" | The app says 243 of 249 countries, not "the world" | The catalogue (§0.1), and the four codes with no record at all |
| "I can't see the screen" | Screen-reader labels, 200% text, AA contrast, focus rings | A device pass with TalkBack (O4) |

---

## 4. What is *not* missing, and should stay missing

- **A feed, a streak, a share button.** This is a calendar for dates people
  already care about; engagement mechanics would make it worse.
- **An AI assistant.** The app stores names and dates on a device and promises
  nobody else sees them. A model call breaks that promise for a feature nobody
  asked for. If it ever earns its place, it gets its own document first
  (`docs/16` §6).
- **A cloud-first rewrite.** The local-first design is the product, not a
  limitation of the prototype.

---

## 5. The order, as one line each

1. ICS both ways — **done**
2. Vault client, so the backup is real
3. Reminder snooze/done, so notifications stay useful
4. Owner's four dashboard steps, so failures are visible
5. Country onboarding, so 48 dates become the 6 that matter
6. Catalogue breadth, as the network allows
7. Deletion without the app, with the token purpose column
8. Localisation, once there is something to localise for
