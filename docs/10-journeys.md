# Journeys

Every screen is in [docs/02](02-screens.md). This file is the other half: what a
person is *trying to do*, in the order they try to do it, and where that
sequence lives in code. A screen can exist and a journey still be broken — the
reminder notice in `MyDatesScreen` exists because the screens were all there and
a saved reminder could still silently never arrive.

Each journey states the story, the flow, where it lives, and what the code does
when the flow fails. The last section is the honest register: what is still
missing for a real release, and which of it is not code at all.

---

## 1. First run

> *As someone who just installed this, I want to know what it is and get one date
> in, before it asks me for anything.*

1. Splash holds until the fonts and the appearance preference are known
   (`App.tsx`, `FontGate`, `AppearanceGate`).
2. `resolveFirstRun()` reads one flag and whether the store holds anything
   (`data/firstRun.ts`). `unknown` paints paper, never a flash of the tab bar.
3. Three steps (`screens/OnboardingScreen.tsx`): what it keeps → may it notify →
   where the dates live. Announced to screen readers as *"Step 2 of 3"*, skippable
   at every step, one flag for both finishing and skipping.
4. The permission dialog appears **only** when *Turn on reminders* is pressed.
   Denied gets the explanation and a route to system settings, in place.
5. *Add my first date* finishes the flow and hands over to the form
   (`MyDatesScreen`, opened by the `add` route param once the navigator reports
   ready — `App.tsx` waits for `onReady`, not a timer).

**Fails how:** the flag cannot be read → say `app` and let them in; a broken
database is a worse problem than a missing introduction (`firstRun.ts`, tested in
`domain/firstRun.test.ts`). Existing users with dates but no flag are never
interrupted.

---

## 2. Remembering one of yours

> *As someone with a birthday I keep forgetting, I want it saved with a reminder
> that arrives before the day.*

1. Add — from Home's header, Home's empty cover, My Dates, or a template chip.
2. The form is one sheet: name, when, kind, repeats, remind me, relationship,
   note (`screens/MyDatesScreen.tsx`). Dates accept `DD/MM/YYYY`, `DD.MM.YYYY` and
   `YYYY-MM-DD` and are stored as ISO.
3. Validation is inline and per-field, with warnings for things that are odd but
   allowed (`domain/personalDate.ts`, tested in `personalDate.test.ts`).
4. Save → `data/personalDatesRepository.ts` → the store (SQLite on a phone,
   `localStorage` in a browser) → the list, Home, Calendar and the reminder
   planner all subscribe to the same snapshot.
5. If the date carries a reminder and reminders are off, refused, or impossible
   in a browser, the saved date stays and a notice says plainly that no
   notification will arrive — with *Turn on* or *Open settings* as the next step.

**Fails how:** write failure surfaces `saveError` in the sheet's footer and
nothing is lost; a read failure banners the list without hiding it.

---

## 3. A day that is not annual

> *As someone marking a memorial, or a one-off, I want the repeat rule and the
> date to mean exactly what they say.*

- `annual` repeats on the month and day; `monthly` and `weekly` count from the
  anchor; `once` happens once and then stays in the list, uneditable-in-the-past
  but visible (`domain/occurrence.ts`, `occurrence.test.ts`).
- 29 February is handled: in a common year it is observed on the 28th, and the
  rule is stated rather than guessed (`domain/occurrence.ts`).
- The list is built from **records, not occurrences**, so a `once` date two years
  out cannot vanish from the screen while still being in the store.
- Categories carry tone: a memorial is never rendered with celebration framing
  (`components/OccasionCard.tsx`).

---

## 4. The world's half

> *As someone who wants to know when Water Day is, I want the date and a source I
> can check, and a way to keep it.*

1. Explore: search over a bundled index, category filter, coverage panel
   (`screens/ExploreScreen.tsx`, `content/catalogue.ts` — 48 records, 20
   countries, each with a source URL and a review date).
2. Detail: the date rule, the source links, and *Remember this day*
   (`screens/ObservanceDetailScreen.tsx`).
3. *Remember this day* opens the same form pre-filled, with `observanceId` set —
   the join between the two halves (`domain/personalDate.ts`).
4. The catalogue is cached with the date it was fetched; a stale copy is labelled
   with its age and a *Refresh* action, never silently trusted (`hooks/useContent.ts`).

---

## 5. Being reminded

> *As someone who chose a 3-day lead, I want the notification to arrive, and to
> know why if it does not.*

1. Reminders are **off until asked** (`notifications/reminderService.ts`).
2. Turning them on asks for permission; anything but `granted` turns them back
   off and reports why.
3. Every sync **reconciles**: cancel ours, schedule the missing ones, so edits,
   deletions and restarts cannot leave duplicates (`domain/reminders.ts`).
4. A 180-day horizon, five a day at most, past moments skipped, and the
   60-notification OS cap surfaced in Settings as a count, not swallowed
   (`reminders.test.ts`, `SettingsScreen`).
5. A tap on the notification opens the date (`useNotificationTap`), including
   from a cold start.

**Fails how:** denied is a supported state with a route to settings; `unsupported`
(in a browser) says so and points at the phone; a scheduling failure shows in
Settings with the reason.

**Not verified — device only:** channel creation, permission timing, delivery
after a reboot or Doze, cold-start routing, exact-alarm behaviour on Android 12+.
See docs/07 §7.

---

## 6. Carrying your dates to a new phone

> *As someone replacing a phone, I want to take my dates with me without an
> account.*

1. Settings → *Export* produces the same JSON the store uses, versioned
   (`data/export.ts`, `domain/recordCodec.ts`).
2. On the new phone: Settings → *Restore* → paste. A preview states how many
   entries will be added, how many are already here, and how many could not be
   read, before anything is written (`domain/import.ts`, `import.test.ts`).
3. Corrupt or partial input is rejected per record, never wholesale, and the
   import is idempotent by id.

This is the only "sync" that exists. It is stated on the website, in Settings and
in the policy, because pretending otherwise is the one lie this product cannot
afford.

---

## 7. Erasing everything

> *As someone who is done, I want everything gone, and to be sure.*

Settings → *Delete everything* asks once, in place, with what will be lost named
(`SettingsScreen`, `confirmWipe`). The store's `wipe()` empties records and keeps
the schema (`sqliteStore.ts`, covered by the schema checks). Settings themselves —
appearance, the reminders flag, the onboarding flag — survive a date wipe, because
"erase my dates" is not "reset the app" (docs/05 §6).

---

## 8. Using it in a browser

> *As someone who will not install an app to look at one, I want the thing itself
> at mtd.name.ng.*

The same components render at `/` (`apps/mobile/scripts/build-web.mjs`). Two
differences are stated where they matter rather than hidden:

| | Phone | Browser |
| --- | --- | --- |
| Storage | SQLite | `localStorage` — Settings says so |
| Reminders | scheduled by the OS | `unsupported` — a tab cannot outlive a closed browser |
| Moving data | export / restore | export / restore (the same block) |
| Offline | the app is the device | works after the first visit — `sw.js` caches the app, the pages, the fonts and the icons |
| Installing | Play, then an APK | *Add to Home Screen*, from `manifest.webmanifest` — standalone, own icon, three long-press shortcuts |
| Layout | one column, a dock | 1024 px and up: a rail, two columns, the calendar split into month + day |
| Taking a copy out | the copyable block | the block **and** a downloaded `.json`; restore reads the same file back |
| Sharing | the system sheet | `navigator.share`, falling back to the clipboard |
| Finding it again | — | Explore's search lives in the URL: `?q=lights&category=cultural` |
| A reminder with the app closed | the phone schedules it | opt in with an emailed link; the email carries the date's name and the time, nothing else (docs/11) |

A reload on the train is the test that matters: with the network off, `/`,
`/calendar`, `/privacy` and the rest still open, because the worker serves the
shell and the cached pages. `npm run test:web` is that test, run against the
built output with the network pulled out from under it.

---

## The register: what is still missing, and whose it is

Nothing below is hidden in the code; each is either blocked on hardware, blocked
on an owner decision, or deliberately deferred with a condition.

| Missing | Why it is not done | Where it is tracked |
| --- | --- | --- |
| Delivery verified on a real device | No Android device in this workspace | docs/07 §7 |
| Play listing: icon set, feature graphic, five screenshots | Needs the device shots | docs/09 |
| Data-safety answers, IARC questionnaire | Needs the publisher identity | docs/08 §1 |
| `LICENSE` choice | Owner decision, asked for twice | docs/08 §1 |
| `support@mtd.name.ng` mailbox | Owner action at the registrar | docs/08 §1 |
| Vercel project + DNS | Owner action, values ready | docs/08 §0b, `site/README.md` |
| `eas init`, first `.aab`, first upload | Needs an Expo/Play account | docs/07 |
| Editorial review cadence for the catalogue | A person, not code | docs/06 |
| Wide desktop layout, editorial console | Deferred with conditions | docs/03 §7 |
| Accounts and sync | Refused by design; would undo the product's claim | docs/01 §3 |
| Screen-reader pass on a real device | Simulator is not evidence | docs/03 §4 |
