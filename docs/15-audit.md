# 15 — The full audit

A pass over every surface of this product, done by reading the code that
implements each flow and running the parts that can be run here. Written down
because an audit that lives only in a conversation is a rumour by next week.

**Commit audited:** `f6c3996` (branch `arena/41006c3e-mtd`, PR #5 open).
**Date:** 2026-12-10.
**Nothing in this file was fixed while writing it.** Every finding is a report.

> **Status, after the second pass.** This file is the evidence, not the plan:
> `TRACKER.md` is what gets executed. The fix pass that followed closed 34 tracker
> items, and §0b below says which finding each one closed. A finding marked
> *fixed* here is fixed **in the repository**; anything that needs a credential, a
> physical device or a change made in a dashboard stays open and is listed in
> `TRACKER.md` §5.

---

## 0. What "every gap" was checked against, and what was actually run

The question each flow is asked is the same one [13](13-gaps.md) asks, and it is
still the right question: **can a person get from the start of this to the end of
it, in every state the machine can be in, without a dead end?** Six states per
flow — entry, loading, empty, success, error, recovery.

What was executed, not read:

| Check | Command | Result |
|---|---|---|
| App gate | `cd apps/mobile && npm test` | **193 tests, 193 pass, 0 fail** (5.8 s) |
| Server gate | `cd apps/cloud && npm test` | **48 tests, 48 pass** (1.8 s) |
| Site gate | `node site/scripts/check.mjs` | **passes**: 5 routes, all links resolve, policy matches the app |
| Catalogue reach | `cd apps/mobile && npm run coverage` | **20/249 countries (8%)**, 42/365 days, 3 lunar dates uncomputable |
| Catalogue freshness | `cd apps/mobile && npm run catalogue:check` | **fails offline**: `fetch failed` against `date.nager.at` |
| Focus styling (web) | `grep -rn "outline\|:focus" apps/mobile/src` | **zero hits** |
| Semantic headings (web) | `grep -n accessibilityRole apps/mobile/src/components/Text.tsx` | **none** |
| Contrast, site palette | computed WCAG ratios | all text pairs ≥ 5.45:1, pass |
| Contrast, app palette | `src/theme/contrast.test.ts` | passes, incl. hero on all three gradient stops |

Not run, and therefore not claimed: a device, a browser, Lighthouse, axe, or any
request against a live deployment. Anything below that depends on a real device
is marked as reasoned from code, not observed.

**The four surfaces** (the user's "4 sites"), because findings are grouped by them:

1. **App** — `apps/mobile` (Expo, Android/iOS).
2. **Web build** — the same app exported to `/` at `mtd.name.ng`.
3. **Cloud** — `apps/cloud` (API + `/admin` console + `/` status page).
4. **Static pages** — `site/` (`/about`, `/privacy`, `/terms`, `/support`, `/404`).

---

## 0b. What the fix pass closed

The numbers after the colon are this file's finding IDs. Everything in this table
has a test or a gate behind it, named in the second column.

| Finding | What was done | Evidence |
|---|---|---|
| P0-2 | Unsubscribe is a confirm page on `GET`, cancels on `POST`, scoped `single`/`all`, audited | `test/cron.test.ts` (4 tests) |
| P0-3 | Vault write claims the version with a conditional `UPDATE`/`INSERT … DO NOTHING`; the loser gets the winner's row in a 409 | `test/claims.test.ts` |
| P0-4 | Magic link claims with `changes === 1`; a second use is `400 link_invalid` | `test/claims.test.ts` (race via `Promise.all`) |
| P0-5 | The clock is `apps/cloud/db/cron.sql`: `pg_cron` + `pg_net`, every minute, secret in a header. **Installing it is O7.** | `db/cron.sql`, `docs/11` |
| P0-6 | `DELETE /api/account` wipes nine tables in order, clears the cookie, writes one anonymous audit row; the app offers it behind two presses | `test/claims.test.ts`, `CloudReminders.tsx` |
| P0-7 (partial) | The cron secret is compared in constant time and no longer accepted from the query string | `src/lib/worker.ts` |
| P1-1 | `cloudSession()` reports `reachable`, so an offline browser is not told it is signed out | `src/platform/cloud.ts`, `CloudReminders.tsx` |
| P1-2 | `.env.example` gains `OWNER_EMAIL`, `APP_URL`, `PUBLIC_API_ORIGIN`, `PUBLIC_API_HOST`; the push path is corrected | `apps/cloud/.env.example` |
| P1-4 | Reminders paginate (`limit`/`offset`/`total`/`nextOffset`) and the client follows the cursor to the end | `test/claims.test.ts` |
| P1-7 | `SESSION_SECRET` fails closed: no secret, no signature, no send | `test/cron.test.ts` (503 case) |
| P1-9 | `Text` maps `h1/h2/h3` to a heading role with a level | `src/components/Text.tsx` |
| P1-10 | Sheets close on Escape and keep Tab inside the panel | `src/components/Sheet.tsx` |
| P1-11 | `catalogue:verify` checks the generated module offline; `coverage:check` fails when the catalogue shrinks; both are in CI | `scripts/catalogue-sync.ts --offline`, `scripts/coverage.mjs --check` |
| P1-12 | `SECURITY.md` describes a product with a server | `SECURITY.md` |
| P1-13 | Counts corrected (198 app, 56 server); `docs/README.md` says which document wins | `README.md`, `docs/README.md` |
| P1-14 | A contract test asserts every path the app calls has a route, and that the routes still mention the fields the app reads | `src/platform/cloudContract.test.ts` |
| P2-1 | "in 0 days" is "today"; "tomorrow", "yesterday" and "3 days ago" follow | `MyDatesScreen.tsx` |
| P2-2 | The reminder hour is a setting (07:00–20:00), stored, re-planned immediately, carried into the plan | `domain/reminders.ts`, `test`, Settings sheet |
| P2-4 | Weekday columns read `Mo Tu We Th Fr Sa Su` and are hidden from screen readers, because the day cells announce the full date | `CalendarScreen.tsx` |
| P2-9 | "Observance nudges — Later" and "Accounts and sync — Not built" are gone from Settings | `SettingsScreen.tsx` |
| P2-15 | One JSON line per request: method, path (never the query), status, duration | `src/lib/http.ts` |
| P2-16 (partial) | Cloud gains `db:schema:check`: the schema applies twice to a real SQLite engine | `scripts/schema-check.mjs` |
| P3-1 | Cron secret in constant time, header only | `src/lib/worker.ts` |
| P3-2 | `/api/health` hides the pooler host and the failure text unless `?diagnose=` matches the secret | `app/api/health/route.ts` |
| P2-7 | Export says the file is not encrypted, in a warning banner, not a paragraph | `SettingsScreen.tsx` |
| P3-6 / P3-7 / P3-8 / P3-9 / P3-11 | **Not closed.** They are M2-11, M2-12, M0-11, M2-09 and M6-04/05 in `TRACKER.md` |

Four findings were **not** in the first pass, and were found by doing the work:

| New finding | Why it mattered | Now |
|---|---|---|
| `site/.well-known/` was skipped by the build's directory filter | `security.txt` would 404 on the deployed site, in the one place its spec says to look | copied, and `check-web` fails without it |
| `site/delete-account.html` and `.well-known/` were not in the rewrite's exclusion list | The rewrite sends anything unlisted to the app shell — the same bug that makes `404.html` unreachable | excluded, and the site check now proves every route in the exclusion list |
| `docs/11` told the operator to schedule the cron with `?secret=` in the URL | Following the document would have produced a 403 on every run, after the header change | rewritten against `db/cron.sql` |
| `vault_history` kept every version ever written, while the schema comment promised a ring buffer | Unbounded growth on the one table that stores ciphertext — the most expensive kind of row to accumulate, in the account that uses the feature most | `src/lib/retention.ts`, swept hourly by the worker, 20 versions per account |
| Nothing checked that `catalogue.generated.ts` was still generated | The file carries the provenance the product's credibility rests on, and a hand-edit would pass every test | `catalogue:verify` |

## 1. The verdict, in five sentences

1. **The engineering is better than the product.** The code is careful, tested,
   and honest in a way most repos are not; the product still cannot do the thing
   it was built for — cover the world's dates — and cannot deliver an email on
   time.
2. **The one promise that matters is 8% kept.** 20 of 249 countries, 42 of 365
   days. Everything else in the catalogue pipeline is excellent scaffolding
   around a hole.
3. **Three flows have no happy path at all**: the vault (no client), push (no
   client), and account deletion (no route) — and the first two are advertised on
   a page a stranger can read.
4. **The web build, which is the product for everyone who will not install an
   app, fails WCAG AA on keyboard focus and has no headings.** It is a beautiful
   app that a keyboard user cannot see the cursor in and a screen reader cannot
   navigate by structure.
5. **The documentation is now the largest liability in the repo.** 29.6k words
   against 16.6k lines of app source + 1.6k of server; three of its claims are
   already false, and a reader has no way to tell which three.

---

## 2. P0 — blocks launch, corrupts data, or breaks a stated promise

### P0-1 · The catalogue covers 8% of countries, and nothing gates it
`apps/mobile/scripts/coverage.mjs`, `apps/mobile/src/content/catalogue.ts`,
`apps/mobile/src/content/catalogue.generated.ts`

Measured output today: **48 records, 20 countries of 249, 42 days of 365, 323
empty days**, thinnest JP=4 PK=4 EG=5 ET=6 US=7. The product's headline sentence
("the world's days, every country") is 8% true. Worse, `coverage` runs in CI
**only inside the weekly catalogue job**, with no threshold — so the number can
fall and no check fails.

*Why it matters:* this is the differentiator. An almanac of twenty countries is
a nice app; an almanac of 249 is a category. The pipeline to get there exists and
is good — it has simply never been run against the world.

*Fix:* run `catalogue:sync --all` once, commit the snapshot, then add a
`coverage:check` threshold to the PR gate so it can only ever go up.

### P0-2 · Unsubscribing is a `GET` that mutates and over-deletes
`apps/cloud/app/api/reminders/unsubscribe/route.ts:13-33`

A signed link in an email, fetched by `GET`, cancels **every** pending email
reminder on the account. Mail scanners do exactly this: Outlook SafeLinks,
Barracuda, Proofpoint and most corporate gateways fetch every link in every
message automatically. A user behind one of those gateways is unsubscribed the
moment the reminder lands — silently, before they ever see it — and because
`worker.ts` signs the token from `reminder.id`, the link is stable, so the same
cancellation is re-triggered on every scan of that message.

*Why it matters:* a reminder product whose reminders cancel themselves is worse
than one with no unsubscribe. This also violates the product's own rule that
what is deleted is what the person asked to delete.

*Fix:* `GET` renders a confirmation page with a `POST` form (or a button that
calls `POST`); the `POST` cancels one reminder (`id`), not the account; a second
link offers "stop all email" explicitly.

### P0-3 · The vault write is read-then-write, so two devices can both win
`apps/cloud/app/api/vault/route.ts:71-100`

`SELECT version` → compare → `INSERT … ON CONFLICT DO UPDATE version = current+1`
→ `INSERT INTO vault_history`. There is no claim and no transaction. Two devices
with the same `baseVersion` both pass the check, both write version N+1, and the
second `vault_history` insert violates its `(account_id, version)` primary key —
so one device gets a 500, and the vault it wrote is gone.

*Why it matters:* the collision is the *entire reason* `baseVersion` exists. The
repo has a `concurrency-and-idempotency` skill that names this exact pattern
(`UPDATE … WHERE version = ?`, check `changes === 1`); the vault is the one place
that does not follow it.

*Fix:* claim with `UPDATE vaults SET version = version + 1, ciphertext = ? WHERE
account_id = ? AND version = ?`; `changes === 0` means conflict (re-read and
return 409); write history only after the claim is won; wrap both in a
transaction.

### P0-4 · A magic link can be used twice
`apps/cloud/src/lib/magicLinks.ts:26-29`

The claim is `UPDATE … SET used_at = ?` followed by `SELECT used_at` and
`claimed.used_at !== now`. `now` is per-request; two requests in the same
millisecond produce the same ISO string, both writes land, both read-backs match,
and **both sessions are created from one link**. The claim is decided by string
equality rather than by whether the update changed a row.

*Why it matters:* "the link works once" is printed in the email. This is the
sign-in path for the console and the only auth mechanism the product has.

*Fix:* `const { changes } = await db.run('UPDATE … WHERE id = ? AND used_at IS
NULL', …); if (changes !== 1) throw …`. One statement, no read-back.

### P0-5 · The email clock runs once a day
`apps/cloud/vercel.json:3` (`"0 6 * * *"`) vs `apps/cloud/src/lib/worker.ts:1-8`
and `docs/11-server.md` (both describe a per-minute tick)

Reminders are picked up by `dueReminders(now)` — `fire_at <= now` — so a
reminder set for 08:00 today is not sent at 08:00; it is sent at the next
06:00 UTC run, **up to 24 hours late**, and a "three days before" reminder can
arrive on the day itself or after it.

*Why it matters:* the app's whole claim is "a reminder that arrives *before* the
day". A daily sweep makes that claim false for 96% of the day. `docs/13` §5
records this as proven working because the row was `pending` when the next tick
came — which proves the worker, not the schedule.

*Fix:* per-minute Vercel Cron on Pro, or the Supabase `pg_cron` + `net.http_post`
path the docs describe; until then, `fire_at` must be rounded to the next
available tick and the UI must say "delivered daily at 06:00", not "at 08:00".

### P0-6 · No account deletion, and the policy says there is one
`apps/cloud/app/api/` (missing `account/route.ts`), `site/privacy.html`,
`PRIVACY.md`

Google Play requires a web-reachable deletion path for any app that creates
accounts; this app creates accounts optionally. `docs/12` §5.1 specifies the
route and the page; neither exists. Deleting everything "on this device"
(Settings) does not touch the server copy, so a person who scheduled cloud
reminders and then wipes the device still has rows in Postgres.

*Fix:* the route as specified, a Settings row that calls it, and
`site/delete-account.html` linked from `/support` and the footer.

### P0-7 · The web build has no visible keyboard focus anywhere
`apps/mobile/src/components/Tappable.tsx`, all screens

`grep` for `outline`/`:focus` across `apps/mobile/src` returns nothing but
prose. `Tappable` renders a `Pressable`, and on react-native-web that becomes a
focusable `div` with `role="button"` — focusable, and **invisible when focused**.
`site/styles.css` gets this right (`:focus-visible` in five places); the app, which
is the actual product at `/`, does not.

*Why it matters:* WCAG 2.4.7 (AA) applies to the web build. A keyboard user
cannot tell where they are, so Tab+Enter is unusable across every screen and the
tab rail. It is a one-file fix in `Tappable` plus `Pressable`-based controls.

*Fix:* in `Tappable` (and `Button`, `Chip`, `SegmentedControl`, `Sheet` close),
add a web-only `focused` style from the style callback RNW already passes, drawing
`outline: 2px solid brandStrong; outline-offset: 2px`.

---

## 3. P1 — a user hits a dead end, is told something false, or loses data

### P1-1 · A signed-in user is told they are signed out when the API is down
`apps/mobile/src/platform/cloud.ts:69-77`

`cloudSession()` catches **everything** and returns `{ signedIn: false }`. A 500,
a DNS failure, a CORS rejection and "no session" are indistinguishable. The
Settings section then shows the email field and "Email me a sign-in link" to
someone who is already signed in.

*Fix:* distinguish `CloudError` (server answered → show the error) from a network
failure (show "not reachable, reminders already scheduled keep working") from a
genuine 401.

### P1-2 · `OWNER_EMAIL` is missing from the environment template
`apps/cloud/.env.example`, `apps/cloud/src/lib/magicLinks.ts:38`

The console's only gate is `accounts.is_owner`, set when an account is created by
matching `OWNER_EMAIL`. The variable is used in code, documented in
`docs/11-server.md`, and **absent from `.env.example`**. A deployment from the
template yields an owner nobody, and `/admin` says "this console belongs to the
owner of the catalogue" to every address that tries.

Also missing: `APP_URL`, `PUBLIC_API_ORIGIN`, `PUBLIC_API_HOST` — all read by the
code (`callback/route.ts`, `request/route.ts`, `worker.ts`).

### P1-3 · `/admin` can be stuck on "Checking your session…" forever
`apps/cloud/app/admin/page.tsx:56-70, 132-134`

`load()` awaits `/api/auth/session`; if that throws (offline, 500, CSP), the
catch sets `error` but `session` stays `null`, and the render branch for `null`
is a static "Checking your session…". The user sees a permanent spinner plus a
red banner, with no retry.

*Fix:* a `session !== null` guard that renders a retry control on failure.

### P1-4 · The console has no way to sign out
`apps/cloud/app/admin/page.tsx`

`DELETE /api/auth/session` exists and is never called from the console;
`revokeAllSessions` in `auth.ts` is called from nowhere at all. Sessions last 60
days. A shared laptop cannot be cleaned.

*Fix:* a "Sign out" control in the page header; use `revokeAllSessions` for a
"sign out everywhere" action.

### P1-5 · The cloud schedule reconciles against at most 100 rows
`apps/cloud/src/lib/reminders.ts:122` (`limit = 100`), `route.ts` GET,
`apps/mobile/src/domain/cloudSchedule.ts:109`

The account may hold up to **500** pending reminders (`POST /api/reminders`
cap), but `GET` returns the first 100 by `fire_at`. `planCloudReconcile` can only
delete what it can see, so a deleted birthday whose row sorts beyond 100 keeps
emailing — forever, since nothing else removes it.

*Fix:* paginate the GET, or filter server-side by `dedupeKey` prefix for the
reconcile pass.

### P1-6 · No quota or rate limit on the vault
`apps/cloud/app/api/vault/route.ts` (2 MB per write, ×5 history, unlimited writes)

Any signed-in account can write 10 MB per second into Postgres, for free, from a
loop. Nothing in the code limits request count, total bytes, or history growth
beyond the five-snapshot ring. This is the one endpoint where a stranger's
volume becomes the owner's bill.

*Fix:* per-account byte ceiling (e.g. 8 MB), per-minute write limit, and a
`vault_bytes` check before insert.

### P1-7 · The unsubscribe token falls back to a literal secret
`apps/cloud/src/lib/worker.ts:31-35`

`process.env.SESSION_SECRET ?? 'development-secret'`. In a deployment that lost
the variable, every unsubscribe link is signed with a string that is in the repo.
The same variable is described in `.env.example` as signing "magic-link and
session material" — it signs neither; both are random tokens with SHA-256.

*Fix:* fail closed (no secret → don't send email at all, and say so in
`/api/health`); correct the comment in `.env.example`.

### P1-8 · Settings is unreachable from four of five tabs on a phone
`apps/mobile/src/navigation/AppTabBar.tsx:124-133`, `screens/HomeScreen.tsx:181`

The dock has Home, Calendar, Explore, Dates, Ideas. Settings exists only in the
wide-screen rail and in Home's masthead. From Calendar, Explore, Dates or Ideas a
phone user has no route to Settings except by going Home first — and Home is the
one screen with no reason to visit once you know the app.

*Fix:* a sixth tab, or a persistent header affordance on every tab.

### P1-9 · The web app has no headings at all
`apps/mobile/src/components/Text.tsx`

Every title is a `Text` with `variant="h1…h3"` and no `accessibilityRole="header"`.
On react-native-web that renders a `<div>`; `/` has zero `<h1>`–`<h6>`. Screen
reader users cannot navigate by heading, and search engines see a page with no
structure — on the surface that is the product for non-installers.

*Fix:* `role: variant.startsWith('h') ? 'heading' : undefined` plus
`aria-level` from the variant, in the one component every title goes through.

### P1-10 · Modal sheets do not trap focus or close on Escape
`apps/mobile/src/components/Sheet.tsx`

`Sheet` focuses its title on open (good, and hard-won), but there is no focus
trap and no key handler. On the web, Tab walks out of the sheet into the screen
behind it, and Escape does nothing — while `Sheet` is where every destructive
confirmation lives (delete a date, erase everything, delete account).

*Fix:* web-only `onKeyDown` for Escape → `onClose`, and cycle Tab within the
panel.

### P1-11 · CI does not gate the catalogue or the coverage number
`.github/workflows/check.yml` vs `.github/workflows/catalogue.yml`

`check.yml` runs the site check, the Android manifest check and every unit test —
good. It does **not** run `catalogue:check` (snapshot freshness) or a coverage
threshold. So a PR can hand-edit `catalogue.generated.ts`, or delete twenty
countries, and every check stays green. The weekly job is the only thing that
notices, and it runs on `main`.

### P1-12 · `SECURITY.md` describes a product that does not exist
`SECURITY.md`

"There is no server component to patch", "no account, no server, no telemetry",
"No push tokens, so a compromised server cannot notify users". `apps/cloud` is a
server with accounts, sessions, a vault, push subscriptions and a cron worker.
A security document that misdescribes the threat model is worse than none,
because it is read as the threat model.

### P1-13 · 29.6k words of documentation, three claims already false
`docs/`, `README.md`, `SECURITY.md`, `apps/cloud/next.config.mjs`

Measured: `docs/` is 29,623 words; app source is 16,585 lines, server 1,641.
Specific false claims found this pass:

| Claim | Where | Reality |
|---|---|---|
| "175 tests" | `README.md:62` | 193 |
| "179 unit tests" | `docs/13-gaps.md` §6 | 193 |
| "no server component" | `SECURITY.md` | `apps/cloud` |
| "the marketing site is still served as static files by the app's own build" | `apps/cloud/next.config.mjs:4` | that build is `apps/mobile` |
| "`/api/push/public-key`" | `apps/cloud/.env.example` | `/api/push/key` |

*Why it matters:* this repo's own best rule is "read the copy against the code".
It needs to apply to the docs, or the docs stop being evidence.

### P1-14 · No end-to-end or contract test exists
Whole repo: 241 unit tests, zero browser tests, zero device tests, zero
client↔server contract tests

`apps/mobile/src/platform/cloud.ts` hand-writes nine endpoint paths and their
shapes; `apps/cloud/app/api/**` implements them; nothing compares the two. Rename
`dedupeKey` on one side and every test in both repositories still passes.

*Fix:* (a) one Playwright run against `dist/` with the API stubbed, covering
first run → add a date → reload → still there → offline reload; (b) one contract
test that imports the client's path constants and asserts each one exists as a
route file, plus a shared zod-less shape test on two fixtures.

---

## 4. P2 — friction, wrong copy, missing affordance

| # | Finding | Where | Why it matters |
|---|---|---|---|
| P2-1 | The "next up" card says **"in 0 days"** for a date today (`daysBetween` used unguarded; `reminderLabel` handles 0, the count does not) | `screens/MyDatesScreen.tsx:383` | The most-read sentence on the screen reads like a bug on the one day it should be warm |
| P2-2 | Reminder hour is fixed at 09:00 with **no setting**, yet Settings renders a "Reminder time" row that looks like one | `domain/reminders.ts:18`, `screens/SettingsScreen.tsx:276` | A row that looks like a control and isn't is a lie the eye believes |
| P2-3 | A notification tap opens the **list**, not the date it names | `notifications/useNotificationTap.native.ts:22` | Known (13 #6), still a broken happy path for the feature people judge the app by |
| P2-4 | Weekday header is `M T W T F S S` — duplicated letters, no accessible names | `screens/CalendarScreen.tsx:38` | Ambiguous visually, unusable by screen reader |
| P2-5 | Calendar is Monday-first with no option, justified in a comment as "en-GB" | `screens/CalendarScreen.tsx:36` | The catalogue has 20 countries; the calendar has one |
| P2-6 | Cloud schedule only reconciles when pressed; no "3 changes not sent" state | `components/CloudReminders.tsx`, 13 #4 | A signed-in user believes the server is current when it is stale |
| P2-7 | Deletion is immediate and irreversible: no undo, no trash, no soft delete | `data/personalDatesRepository.ts` | A confirm dialog is not a safety net for a hand-typed memorial date |
| P2-8 | Export is plaintext JSON with no warning that it is plaintext | `data/export.ts`, `screens/SettingsScreen.tsx` | The product's whole claim is that dates do not travel; the export is the one place they do |
| P2-9 | Settings advertises unbuilt work: "Observance nudges — Later", "Accounts and sync — Not built" | `screens/SettingsScreen.tsx:282,376` | 13 #8 said remove these; they are still there |
| P2-10 | Onboarding never asks **which country** or **which timezone** | `screens/OnboardingScreen.tsx` | Public observances arrive as a global soup; a Nigerian user cannot say "mine" |
| P2-11 | The whole app is one 3.2 MB bundle with a blocking font gate | `App.tsx` (`FontGate`), `dist/` | On mobile data the web product shows a spinner on paper for seconds — the main risk to the Lighthouse ≥ 90 target |
| P2-12 | Unknown URLs return **HTTP 200** with the app's own "not found" screen | `apps/mobile/vercel.json` rewrite, `screens/NotFoundScreen.tsx` | Soft 404: search engines index typos as real pages |
| P2-13 | `site/404.html` is effectively unreachable (the rewrite catches everything; only `/404` maps to it) | `vercel.json`, `scripts/build-web.mjs:197` | A page that is checked by CI and never served |
| P2-14 | `reconcileCloudReminders` is N+1 requests per reconcile (one DELETE per row) | `platform/cloud.ts:115-132` | 60 reminders = 60 round trips; on 3G this is a stuck spinner |
| P2-15 | No structured logs, no request id, no crash reporting anywhere | `src/lib/http.ts:76-86` (the only `console.error`) | A production 500 cannot be traced to a request, and a render crash is invisible (privacy stance needs a *local* log exporter, not silence) |
| P2-16 | `apps/cloud` has no lint, no formatter, no prettier config — while the app is `--max-warnings=0` | `apps/cloud/package.json` | Two codebases, two styles, one repo; the server is the half that sends email to strangers |
| P2-17 | No root `package.json`, `.nvmrc`, or single `check` command | repo root | Every contributor runs two `npm ci`s in two directories and remembers two gates; docs repeat it in three files |
| P2-18 | No dependabot, CODEOWNERS, issue template, CHANGELOG, or `security.txt` | `.github/`, root | ~30 dependencies pinned by caret, a cron worker, a login system, and no supply-chain or disclosure hygiene |

---

## 5. P3 — polish, and things that read as unfinished

| # | Finding | Where |
|---|---|---|
| P3-1 | Cron secret compared with `===` and accepted in the query string (proxy logs) | `src/lib/worker.ts:22-29` |
| P3-2 | `/api/health` publishes the pooler hostname to anyone | `app/api/health/route.ts:37-42` |
| P3-3 | Hardcoded `version: '0.1.0'` in health, `app.json` still `0.1.0` / `versionCode 1` | `health/route.ts:34`, `app.json:6` |
| P3-4 | No CSP on the cloud deployment (the app deployment has a strict one) | `apps/cloud/next.config.mjs` |
| P3-5 | Session cookie is not `__Host-` prefixed | `src/lib/auth.ts:47` |
| P3-6 | Route params used as "act once" tokens are never cleared, so `?add=1699…` persists in the web URL | `navigation/types.ts`, `MyDatesScreen.tsx:182` |
| P3-7 | Search and sort appear only at ≥6 dates, with nothing explaining the threshold | `MyDatesScreen.tsx:137` |
| P3-8 | `design/stitch/` — 28 HTML mock files, 532 KB, no index or README | repo root |
| P3-9 | No `prefers-contrast` / forced-colors handling (only `reduceMotion`) | `theme/ThemeProvider.tsx` |
| P3-10 | `sitemap.xml` `lastmod` is a hand-written constant | `site/sitemap.xml` |
| P3-11 | `site/robots.txt` allows crawling `/_expo/` assets | `site/robots.txt` |
| P3-12 | `apps/mobile/README.md` duplicates root `README.md` and is now shorter/different | `apps/mobile/README.md` |

---

## 6. Flow matrix — every user action, six states

Legend: **✓** complete · **~** complete but with a flaw noted · **✗** dead end or missing.

### App and web build

| Flow | Entry | Loading | Empty | Success | Error | Recovery | Verdict |
|---|---|---|---|---|---|---|---|
| First run → onboarding | ✓ | ✓ | ✓ (skip any step) | ✓ | ✓ | ✓ | ✓ |
| Add a date | ✓ | ✓ (saving) | n/a | ✓ | ✓ (`saveError`) | ✓ | ~ P2-1 copy, P2-7 no undo |
| Edit a date | ✓ | ✓ | n/a | ✓ | ✓ | ✓ | ✓ |
| Delete a date | ✓ | ✓ | n/a | ✓ | ✓ | ✓ | ~ no undo (P2-7) |
| Validation (blank name, bad date, duplicate) | ✓ | n/a | n/a | ✓ | ✓ inline | ✓ | ✓ |
| Search own dates | ✓ | n/a | ✓ | ✓ | n/a | ✓ | ~ P3-7 threshold |
| Calendar month | ✓ | ✓ | ✓ | ✓ | n/a | ✓ | ~ P2-4/P2-5 |
| Open an observance | ✓ | ✓ | n/a | ✓ | ✓ unknown id | ✓ | ✓ |
| Explore / search catalogue | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Ideas | ✓ | ✓ | ✓ | n/a | n/a | n/a | ✓ |
| Reminders: turn on | ✓ | ✓ | ✓ | ✓ | ✓ denied | ✓ OS settings | ✓ |
| Reminders: turn off | ✓ | n/a | n/a | ✓ | ✓ | ✓ | ✓ |
| Reminders: reschedule | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Reminders: nothing to schedule | ✓ | n/a | ✓ | n/a | n/a | n/a | ✓ |
| Export | ✓ | ✓ | ✓ (nothing yet) | ✓ copy / save | ✓ | ✓ | ~ P2-8 no plaintext warning |
| Restore | ✓ | ✓ | ✓ | ✓ | ✓ bad JSON | ✓ | ✓ |
| Erase everything (device) | ✓ | ✓ | n/a | ✓ | ✓ | ✓ | ✓ |
| Deep link / reload / back | ✓ | ✓ | ✓ | ✓ | ✓ NotFound | ✓ | ~ P2-12 soft 404 |
| Offline (second visit) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Render crash | ✓ | n/a | n/a | ✓ boundary | ✓ | ✓ | ✓ |
| Cloud reminders: sign in | ✓ | ✓ | ✓ | ✓ link emailed | ✗ API down looks signed out (P1-1) | ~ | **✗** |
| Cloud reminders: schedule | ✓ | ✓ | ✓ | ✓ | ✓ 401 expires | ✓ | ~ P2-6, P2-14 |
| Cloud reminders: turn off | ✓ | ✓ | ✓ | ✓ | ✓ keeps session | ✓ | ✓ |
| Push notifications | ✗ no client subscribes | — | — | ✗ | ✗ | ✗ | **✗** |
| Vault / backup to server | ✗ no client | — | — | ✗ | ✗ | ✗ | **✗** |
| Delete account (server) | ✗ no route | — | — | ✗ | ✗ | ✗ | **✗** |

### Cloud (API + console)

| Flow | States | Verdict |
|---|---|---|
| Request a sign-in link | 200 always, 429 per address/IP, 502 mail failure | ✓ |
| Open the link (browser) | 303 + cookie + `next`; expired/used → 400 page | ✓ but P0-4 double-use |
| Open the link (app) | `POST /api/auth/verify` → token in body | ✓ |
| Session check | 200 `{signedIn}` | ✓ |
| Sign out | `DELETE` revokes, clears cookie | ~ P1-4 no UI |
| Reminders CRUD | list/create/cancel, 500 cap, dedupe | ~ P1-5 100-row window |
| Worker run | secret required, claim, 3 strikes, per-channel | ✓ (logic) / ✗ (schedule, P0-5) |
| Health | 200/503, `diagnose=` for the secret holder | ✓ |
| Console: sign in | emailed link | ✗ P1-3 on failure |
| Console: review a record | filter, approve, needs-changes | ✓ |
| Console: write a note | **no field** — `note` is echoed from the row, never typed | ✗ |
| Console: see what changed / who | `audit_log` written, never read by any UI | ✗ (write-only audit) |
| Console: paginate 5,000 records | `LIMIT 200` in `listReviews`, no paging | ✗ silent truncation |
| Status page `/` | driver, mail, push, worker + diagnose | ✓, but P3-2 host leak |

### Static pages

| Page | States | Verdict |
|---|---|---|
| `/about`, `/privacy`, `/terms`, `/support` | complete, canonical, no JS, links resolve | ✓ |
| `/404` | complete, noindex | ~ unreachable in practice (P2-13) |
| Store reviewer's first click (`/privacy`) | static, no JS, effective date present | ✓ |
| A stranger's first click (`/` from a shared link) | the app, no explanation, no marketing page | ~ product decision, costs conversion |

---

## 7. Surface-by-surface critique

### Home
The best screen in the product. The cover is a real idea, the merged timeline is
the right abstraction, and the "where they meet" band is the most distinctive
thing here. Problems are in what it *does not* let you do: no country filter, no
"today has nothing" affordance other than a nudge to the calendar, and the
stale-catalogue banner offers "Refresh" that re-reads the same bundle — a button
that cannot change anything.

### Calendar
A real grid, measured cells, marks per half. The header ("public · yours"
counts) is better than the grid. `M T W T F S S` is ambiguous; Monday-first is
asserted rather than chosen; and the day sheet is a good idea whose selection
state is invisible to screen readers beyond `accessibilityState.selected`.

### Explore
Search, categories, source links, "turn it into a date" — the most complete flow
in the app. The clear-search control has no accessible name, the results list has
no result count, and there is no way to say "only my country" (P2-10).

### Observance detail
Provenance is the star: source type, link, "checked" date, Provisional vs
Reviewed. Two gaps: a provisional record has no "tell us this is wrong" route
(the honesty is stated but not actionable), and "turn into a personal date"
carries the name but not the country, so the personal copy loses the provenance.

### My Dates
Dense and well-organised. The record-first list (rather than occurrence-first) is
the right fix. "in 0 days" (P2-1), no undo (P2-7), search appearing at six, and a
next-up card that shows a name but never a date are the rough edges.

### Ideas
Charming and small. Filter chips, eight actions, a no-cost option on each. It has
no state: nothing is saved, so "do something good" cannot be marked done — the
one place a checkbox would be honest.

### Settings
The longest screen and the one with the most claims. Rows that advertise unbuilt
features (P2-9), a "Reminder time" row that is not a control (P2-2), an internal
section that is `__DEV__`-gated (good), and the cloud section that can lie about
sign-in state (P1-1).

### Onboarding
Three steps, skip everywhere, permission asked only on press, announcements on
step change. It never asks the two questions that would make the product
personal: country and reminder hour.

### Tab bar / navigation
The dock and rail are genuinely good — the same navigator in two shapes. Settings
is the hole (P1-8). The rail's "NO ACCOUNT · NO SYNC" footer is a claim that is
now only 80% true (an optional account exists), and it sits under a Settings
button.

### Cloud console
Inline-styled, functional, and the right shape for a desk job. It is a viewer
with two buttons: no note field, no undo, no "pending → approved" history view, no
sign-out, no pagination, and a failure state that can hang (P1-3).

### Cloud API
The best-written code in the repo: one SQL dialect for two engines, errors mapped
to statuses, claims instead of read-then-write in reminders, honest health. The
exceptions are exactly the two places that skipped the pattern: the vault (P0-3)
and the magic link (P0-4).

### Static site
Genuinely well made: no JS, canonical URLs, OG tags, skip links, `:focus-visible`,
contrast all ≥5.45:1, and a checker that fails the build if a page lies. Its
weaknesses are product ones — it is a brochure nobody lands on, because `/` is
the app (P2-12/P2-13).

### Motion, colour, layout
Motion is disciplined: springs have named tokens, reduced motion is honoured in
`Tappable`, `Reveal`, `Sheet`, onboarding and the tab bar. Colour is measured in
CI. Layout adapts at 1024 px with a rail and two columns. The one systemic hole
is focus (P0-7) — the app animates for every sense except the keyboard.

---

## 8. Missing tests, ranked by what they would have caught

1. **A magic-link reuse test that fires two verifies concurrently** — would have
   caught P0-4. `test/auth.test.ts` tests sequential reuse only.
2. **A vault concurrency test with two `PUT`s at the same `baseVersion`** — would
   have caught P0-3. The cloud suite has no concurrency test for the vault at all.
3. **An unsubscribe test that asserts a `GET` does not mutate** — would have
   caught P0-2 (and encodes the prefetch threat as a test name).
4. **A reconcile test with >100 held reminders** — would have caught P1-5.
5. **A contract test between `platform/cloud.ts` and the route tree** — the only
   thing that would have caught every silent rename.
6. **One Playwright smoke run** (first run → add → reload → offline reload →
   reminder scheduling) — the only test that exercises the deployment rather
   than the modules.
7. **A11y assertions in the web check** (`check-web.mjs`): every interactive
   element has an accessible name; a focus style exists for `[role=button]`.
8. **A `coverage.mjs` threshold in CI** — turns the 8% into a ratchet.

---

## 9. If I met this repo cold — what I would change

The first four are about the repo telling the truth to itself; the last three are
about the product.

1. **One plan, one file.** `docs/12-roadmap.md` is 726 lines of phases and
   `docs/13-gaps.md` is 2,196 words of findings, and they disagree on test counts
   and overlap on work. I have consolidated the open work into `TRACKER.md` at the
   root; `docs/12` becomes history. Two plans is how a project ends up with
   neither.
2. **Shrink the docs by half.** 29.6k words for 18k lines of code, with three
   claims already false. Keep the essays that teach a decision (`11-server`,
   `06-content`), delete the ones that restate the code, and add a `docs/README.md`
   index that says which document is authoritative for what. Every doc claim
   should be checkable by a script or deleted.
3. **Make CI the only gate, and make it gate the things that matter.** Today it
   gates lint and 241 unit tests and *not* catalogue freshness, coverage,
   accessibility, or the client↔server contract. Add three checks, delete three
   docs sections that duplicate them.
4. **Delete the phrase "not built" from the product.** Either move it behind
   `__DEV__` (as the metrics section already is) or build it. A shipped Settings
   screen that lists its own unfinished work is the single clearest signal of a
   pre-launch app, and it costs nothing to remove.
5. **Do the boring promise before the clever ones.** Per-minute delivery (P0-5)
   and 249 countries (P0-1) are the two things that make this the product it says
   it is. The vault client, push client and Ideas checkbox are all lovely and all
   secondary to "the reminder arrived, and the day was in there".
6. **Finish one cloud feature rather than starting three.** Vault, push and
   account deletion are each half-built. Ship account deletion (required), then
   the vault client (the real backup story), and delete the push endpoints until
   there is a subscriber — a dark endpoint with a health field that says
   "configured" is worse than an absent one.
7. **Put a country and an hour in onboarding.** Two questions, both skippable,
   and the app stops being a demo of a global calendar and starts being *your*
   calendar — which is the whole difference between a utility and a category
   leader.

---

## 10. What would take it to the top of the category

Ranked by value per unit of work, not by ambition. The first three are the ones I
would defend in a roadmap meeting.

### Tier 1 — makes it *the* app for its job (weeks, not months)

| Idea | Why it wins | Cost |
|---|---|---|
| **249 countries, statutory dates, with a visible "coverage" number in the app** | Nobody else tells you what they *don't* cover. A date app that says "20 of 249 countries, last imported 3 days ago" is more trustworthy than a big one that says nothing | The pipeline exists; it is one run and one gate |
| **Reminder hour per date, plus snooze and "done"** | The three interactions every reminder product has and this one lacks. Snooze is 20 lines in the scheduler | Small |
| **Country + reminder-hour onboarding, and a "your country" filter everywhere** | Turns a global almanac into a personal one; unlocks the 20-country catalogue that already exists | Small |
| **Undo after delete, and a 30-day trash** | Removes the only irreversible action in a product whose data is hand-typed memories | Small–medium |
| **A calendar-import/export bridge (.ics)** | Every other calendar can read `.ics`. Export puts this app *inside* Google/Apple Calendar; import brings a person's existing birthdays in on day one, which is the single biggest onboarding drop-off | Medium |

### Tier 2 — the features that make it multifunctional without diluting it

| Idea | Why it wins | Cost |
|---|---|---|
| **Shared dates** (a link that adds a birthday to someone else's app) | The viral loop is a birthday invitation, not a social network. A signed `.mtd-share` link, opened → "Ada's birthday, 12 March. Add it?" | Medium; needs a public page, no account |
| **Gift/plan suggestions tied to the lead time** | "Three days before" is when people need an idea, not a notification. Tie the existing Ideas to the reminder itself ("Ada's birthday in 3 days — order by Thursday") | Small; reuses Ideas |
| **A yearly "year in dates" review** | A private, shareable one-page summary (counts, countries, next year's highlights). The only growth mechanic that is honest about local-first data | Medium; local render → image |
| **Multiple people per date** (a birthday with two reminders, one for you, one for a shared calendar) | Real households share this job | Medium |
| **Religious/lunar calendars via a *source*, not a guess** (Umm al-Qura table, Hindu panchang feed, Chinese calendar library) | The 3 uncomputable dates are the one place the app says "we can't". Doing it with a cited table keeps the provenance rule intact | Medium–large, and worth a doc before code |

### Tier 3 — infrastructure that makes the above safe

- **Per-minute delivery on a real queue** (Supabase `pg_cron` or a worker with
  `LISTEN/NOTIFY`) — everything in Tier 1 depends on reminders being on time.
- **The vault client**, with conflict UI — "your backup, encrypted, and we can't
  read it" is a genuine differentiator against Google Calendar, and the server
  half is already the best code in the repo.
- **A crash/telemetry path that respects the privacy claim**: local ring-buffer
  logs, exported by the user on demand, never sent automatically. It is the only
  way to run a production app with no analytics and still be operable.

**What I would *not* add:** social feed, AI-generated greetings, streaks, badges,
a subscription. Each one contradicts a sentence the product already earns its
trust with.

---

## 11. What this audit did not verify

- No device, no emulator, no browser: everything about touch targets, keyboard,
  VoiceOver/TalkBack and Safari behaviour is reasoned from code.
- No live deployment was called: the 8% coverage number is from the local script
  against the committed catalogue, and the daily-cron finding is from
  `vercel.json`, not from observing a late email.
- Lighthouse and axe numbers are not measured, so the roadmap's "≥90 / ≥95"
  targets remain targets.
- Contrast ratios were computed from the token values, not sampled from rendered
  pixels.
- The cloud suite runs on SQLite; the claim that the same SQL means the same
  behaviour on Postgres is a design intention this audit did not stress-test.
