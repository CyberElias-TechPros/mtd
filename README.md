# Mark The Date

**A reminder that arrives before the day, for the people you would be ashamed to
forget — and something to do when it does.**

Mark The Date keeps two kinds of day in one place: the **personal** ones (birthdays,
anniversaries, memorials) with a reminder that arrives in time to act, and the
**public** ones (holidays, cultural and religious days) with a source you can open
and a way to turn it into a personal date.

It is local-first by construction. No account, no server, no analytics, and no
third-party SDKs; the dates live in SQLite on the device and leave only when the
user exports them. The same app runs in a browser at **mtd.name.ng** with
`localStorage` in SQLite's place, and says so where it matters.

---

## What exists today

| | State |
| --- | --- |
| Personal dates, add/edit/delete, templates | Built |
| Reminders: plan, schedule, reconcile | Built (delivery needs a device — docs/05 §8) |
| Public catalogue: 1,051 records, 245 countries, every one with a URL | Built, cached, searchable |
| Ideas: eight curated actions, no-cost option on each | Built |
| Home, Calendar, Explore, My Dates, Ideas, Settings, system states | Built |
| **The web build at [mtd.name.ng](https://mtd.name.ng)** | Built — same app, browser storage, no reminders, installable and offline after the first visit |
| **Onboarding** | Built — three steps, permission asked only when pressed |
| Wide desktop layout: rail, two columns, calendar split | Built — from 1024 px |
| A server: sessions, encrypted backup, push/email reminders, review console | Built — `apps/cloud`, opt-in |
| Import and export a calendar file (`.ics`) | Built — paste a Google/Apple/Outlook export in, write one out |
| Encrypted backup and restore (web) | Built — passphrase → PBKDF2 → AES-GCM on the device; the server stores base64 it cannot open |
| Accounts, sync in the app, console UI in the app | Specified, not built |

The app, the server and the pages share one gate, and the pages are also the
product's only crawlable surface: **`/dates`** lists every observance the app
ships, dated for 2027 and 2028, generated from the same rules the reminders use.

From the repository root, `npm run check` runs everything: types, lint,
formatting, 198 app tests, 60 server tests, the schema, the design tokens, the
catalogue's provenance and coverage, and the seven static pages — including the
JSON-LD every page has to carry and the `llms.txt` that has to name every route.

Ten screens are real, on a phone and in a browser, and every one of the seven
core journeys in [docs/10](docs/10-journeys.md) runs end to end. The rest of the
surface — 127 screens and states, phased across MVP/V1/V2 — is documented and
deliberately not pretended into existence: [docs/02](docs/02-screens.md) has the
table and the ~30-route first build.

## Getting it running

```bash
npm --prefix apps/mobile install
npm --prefix apps/cloud install

npm run check        # everything: both apps, the schema, the tokens, the pages
```
npm start            # Expo dev server: press i, a, or w
npm run check        # what CI runs

npm run build:web    # the deployment: app at /, pages beside it, offline layer
npm run check:web    # the output: manifest, worker, every URL resolves
npm run test:web     # the worker, run with the network pulled out
node ../../site/scripts/serve.mjs 4173 dist   # then open it as Vercel would

cd ../..
node site/scripts/check.mjs   # the five static pages, their links, and the policy
```

`npm run check` is the gate:

```
typecheck (tsc, strict + noUncheckedIndexedAccess)
  → lint (eslint, --max-warnings=0)
  → format (prettier)
  → 198 tests (node:test, no device, no simulator; includes the URL map, the
    Android channel and iOS permission-enum checks)
  → 16 schema checks against a real SQLite engine
  → design tokens (design/tokens.json must match src/theme/tokens.ts)
```

The tests cover date rules (Easter both ways), occurrence arithmetic, reminder
planning, search ranking, coverage, the data export **and import**, record
validation, the shared store view, and — since the engine seam landed — the
**shipping SQLite store itself**, run against `node:sqlite` in CI.
What they cannot cover is anything with a screen: no rendering, no screen reader,
no notification delivery. That gap is stated in the docs rather than papered over.

## The nine documents

| Doc | What it settles |
| --- | --- |
| [01 · Product](docs/01-product.md) | The wedge, the two halves, who it is for, the one metric, what we refuse |
| [02 · Screens](docs/02-screens.md) | What is built, the 127-screen inventory, navigation, states |
| [03 · Build plan](docs/03-build-plan.md) | Order, the next step, the gate, release boundaries, money |
| [04 · Design system](docs/04-design-system.md) | Tokens with measured contrast, targets (measured too), components |
| [05 · Data and reminders](docs/05-data-and-reminders.md) | Schema v2, migrations, the store contract, notification rules |
| [06 · Content and coverage](docs/06-content-and-coverage.md) | Date rules, cache, search, and coverage measured against 249 ISO codes |
| [07 · Android](docs/07-android.md) | Build profiles, manifest guarantees, notification channel, system chrome, device test list |
| [08 · Launch](docs/08-launch.md) | What is left before this can be published, and who owns each item |
| [09 · Store listing](docs/09-store-listing.md) | Play and App Store copy, measured; graphics, data-safety and rating answers |
| [10 · Journeys](docs/10-journeys.md) | Every user story end to end — flow, code, failure path — and what is still missing |
| [15 · Audit](docs/15-audit.md) · [16 · Discovery](docs/16-discovery.md) | What is wrong, with evidence · how the product is found: the dated catalogue page, JSON-LD, `llms.txt`, and what is refused |

Earlier planning ran to fifteen documents and 5,000 lines — more prose than code.
It is in the git history, not in the tree. Everything still true was folded into
these six.

## Repository map

```
site/                 the pages beside the app: no build, no JavaScript, + llms.txt
apps/mobile/          the product: Expo + React Native + SQLite
  src/domain/         pure logic: dates, occurrences, reminders, observances
  src/data/           the store contract, SQLite engine, cache, export + import
  src/content/        the curated catalogue and its read path
  src/content/legal.ts  the privacy policy, as data, rendered in the app
  src/screens/        nine screens
  src/components/     the design system, in code
design/               tokens.json, brand assets, Stitch exports
docs/                 the nine documents above
.github/workflows/    CI: typecheck, lint, format, tests, schema, tokens, both
                      exports, and the Android manifest
```

## Two claims, and what backs them

**"Nothing leaves the device."** There is no network code outside the source links
on an observance page, and no analytics, crash reporter or third-party SDK
anywhere in the app. The policy that says so is in three places —
[`PRIVACY.md`](PRIVACY.md), the app's own Privacy screen, and
<https://mtd.name.ng/privacy> — and `site/scripts/check.mjs` fails CI if any of
them drifts from the others. The store is SQLite; the export is a text block the user
copies. See docs/05 §1 and `SECURITY.md`.

**"This is a curated start, not a world almanac."** 1,051 records across 245 of 249
countries, each with an openable source, three of them listed without a date
because lunar calendars are not carried. The coverage panel in Explore says
exactly that, and a test fails if a record loses its source or a country is
claimed without a record behind it.

## Licence

Source-available, all rights reserved — see [LICENSE](LICENSE). A different licence
is a decision for the project owner, and the file says so.
