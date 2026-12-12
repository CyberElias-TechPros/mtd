# Screens

The full surface, and how much of it exists in code. This replaces `04` and its
appendix `04a`, which listed the same screens twice with different wording and
two different totals.

---

## 1. What is built, today

**Ten screens are built**, all of them real components in
`apps/mobile/src/screens`: first run, five tabs (Home, Calendar, Explore, My
Dates, Ideas) and a stack with four routes (Settings, Privacy, System states,
Observance detail). Saying a bare total without that qualifier is what made this
document contradict itself two paragraphs later; the total is now complete for
the MVP surface, and what remains is depth rather than absence.

| Screen | Where | State |
| --- | --- | --- |
| Home | Tab 1 | Built: dark cover with today, merged timeline, intersections, an idea |
| Calendar | Tab 2 | Built: month grid with event marks, selected day, both halves on one grid |
| Explore | Tab 3 | Built: search, category filter, coverage panel |
| Observance detail | Stack | Built: date rule, source links, *Remember this day* |
| My Dates | Tab 4 | Built: list, add/edit sheet, templates, delete |
| Ideas | Tab 5 (from My Dates) | Built: eight curated actions, no-cost option on each |
| Settings | Stack | Built: appearance, reminders, export, reset, internal states |
| Privacy | Stack | Built: the whole policy, offline, rendered from `content/legal.ts` |
| System states | Stack | Built: offline, stale cache, empty, error, permission |
| Onboarding | Before the tabs | Built: three steps — what it keeps, may it notify, where the dates live. Skippable, asked once, permission only on a button press |

Two things are deliberately shallow: search runs over a bundled index rather
than a server, and Ideas is a fixed list rather than a recommendation feed.

Every screen is wrapped in its own error boundary (`navigation/ScreenBoundary`),
so a render failure costs one screen and leaves the tab bar — the way out —
working.

## 2. The full inventory, by area

127 in-app screens and states, plus 7 internal editorial screens that do not
ship in the app.

| Area | MVP | V1 | V2 | Total |
| --- | ---: | ---: | ---: | ---: |
| Launch and onboarding | 8 | 2 | 0 | 10 |
| Home | 2 | 2 | 0 | 4 |
| Observance discovery | 10 | 3 | 1 | 14 |
| Calendar | 4 | 3 | 1 | 8 |
| Personal dates | 7 | 6 | 2 | 15 |
| Ideas, gifts, and action | 7 | 2 | 3 | 12 |
| Saved items | 1 | 2 | 0 | 3 |
| Reminders and notifications | 4 | 3 | 0 | 7 |
| Accounts and synchronization | 0 | 12 | 0 | 12 |
| Settings and preferences | 10 | 1 | 0 | 11 |
| Privacy, data, and legal | 7 | 3 | 1 | 11 |
| Support and feedback | 6 | 2 | 0 | 8 |
| System and edge states | 7 | 5 | 0 | 12 |
| **Total** | **73** | **46** | **8** | **127** |

### The count is not a plan

Seventy-three "MVP" entries is the complete surface a mature MVP eventually
needs, not a first release. Of that 73: six are bottom sheets rather than
destinations, seven are system states that ship as components, and eight are
steps inside one onboarding flow.

A defensible first build is **about 30 routes**:

- onboarding 3 · Home 1 · Explore and detail 5 · Calendar 2 · My Dates and form 3
- Ideas hub and detail 3 · Saved 1 · Settings 3 · privacy and legal 4 · support 2
- system states as components, 0 routes

The merges that get from 73 to that number without losing capability: onboarding
steps 3–5 become one preferences step; Explore's three list screens become one
with a segmented control; the agenda is a toggle on the month; recurrence and
reminder fields are sections of the add/edit form; Settings' nine screens become
three; the four report screens become one form with a reason selector.

## 3. Navigation

```
Tabs (bottom, 5)
  Home ──────────► Personal date detail / Observance detail
  Calendar ──────► Day sheet ──► Personal date detail / Observance detail
  Explore ───────► Observance detail ──► *Remember this day* (writes a personal date)
  My Dates ──────► Add/edit sheet
              └──► Ideas ──► Idea detail
  Settings (from Home header) ──► Reminders, export, reset, system states
```

Rules the shell holds:

- A tab never hides the other half: Home and Calendar show both public and
  personal entries, marked by icon *and* word, never by colour alone.
- Detail screens are pushed on a native stack so the back gesture works, and
  because a tab that swaps content in place loses the user's place.
- Every empty state has one action and one sentence explaining what will happen.
- Nothing is behind a permission except notifications, and the app is fully
  usable if that permission is refused.

## 4. States, and what each one promises

| State | Where it appears | Copy promise |
| --- | --- | --- |
| First run, no dates | My Dates, Home | Templates offered; nothing seeded, nobody else's family |
| Loading | Every list | Skeleton, not a spinner, so layout does not jump |
| Offline / cache stale | Explore, Home | "Showing dates from 3 days ago" with the date it was cached |
| Catalogue refresh failed | Explore | The bundled copy is still readable |
| Store error | My Dates | "Nothing has been lost" |
| Render error | Whole app | Boundary: "Your dates are safe", one *Try again* |
| Notification permission refused | Settings, reminder row | The date still exists; only the notification does not |
| Date cannot be computed (lunar) | Explore, detail | Listed, not dated; the reason is stated |

## 5. The web build, and what it still lacks

**Built.** `https://mtd.name.ng` serves this app: same screens, same components,
same content, exported with `expo export --platform web`. `/about`, `/privacy`,
`/terms`, `/support` sit beside it as static pages. The deployment is described
in docs/08 §0b.

It is the same product rendering the same data, with two honest differences the
interface states rather than hides:

- the store is the browser's `localStorage`, so Settings says *"in this browser's
  storage"* and export becomes the only way a copy leaves;
- reminders report `unsupported`, because a browser cannot deliver one after the
  tab closes. The row points at the phone app instead of pretending.

**Built: Settings → Beyond this device.** The one section that talks to a
server (docs/11), and only on the web: an emailed sign-in link, then a button
that sends the next reminders with the date's name and the time — nothing else —
so an email arrives when the tab is closed. Turning it off signs out and deletes
the schedule. On Android the section does not render, because the native client's
token and encryption work is not done, and a switch that cannot keep its word is
worse than no switch.

**Built: the wide layout.** From 1024 points the app stops being a phone column
in a browser. The dock becomes a rail down the left edge (wordmark, today,
five destinations, Settings); the page's measure opens from 448 to 1024; the
calendar puts the month and the selected day side by side; Explore keeps a
persistent filter rail with the catalogue in two columns beside it; My Dates and
Ideas go to two columns; Home sets the timeline beside what is computed from it.
Narrow windows keep the phone layout exactly, and resizing swaps live.

The browser's own capabilities are part of that layout, not bolted on: a date
exports as a **file** and restores from the file picker, an observance **shares**
its `/observance/:id` link, Explore's search is in the address bar (`?q=…&category=…`,
`replaceState` so back is not an undo stack), and every route has a title.

Still not built: the editorial console for reviews. Its conditions are in
docs/03 §7.
