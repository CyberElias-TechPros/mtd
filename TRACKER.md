# TRACKER — the single source of truth

**This file is the plan.** If it is not in here, it is not being done; if it is
checked in here, it is done and the evidence is in the Done log. `docs/12-roadmap.md`
was the plan until 2026-12-10 and is now history — its open items live here (§6
records what moved). `docs/15-audit.md` is the evidence behind every bug ID
(`P0-1`…`P3-12`) referenced below.

- **Branch:** `arena/41006c3e-mtd` · **Audited commit:** `f6c3996` · **PR:** #5
- **Last updated:** 2026-12-10 (second pass — 34 items closed, `docs/15-audit.md` §0 records which findings are now fixed)

---

## 1. How this file works

**The rule.** Every pull request that changes what the project can do touches
this file in the same commit. Three edits are allowed and no others:

1. tick a box (`- [ ]` → `- [x]`) and add a line to the Done log with the date,
   the commit, and the evidence;
2. add a task that was discovered while working, in the milestone it belongs to;
3. move a task between milestones (with a `↔ moved from Mx` note).

Deleting a task is not allowed. If it is no longer wanted, complete it as
`- [x] dropped — reason` so the decision survives.

**Statuses.** A box is binary on purpose; a task is either done-with-evidence or
not done. Sub-states go in the task line, not in a checkbox:

| Marker | Means |
|---|---|
| `- [ ]` | open |
| `- [x]` | done, evidence in the Done log |
| `(owner)` | needs a credential, an account, a payment, or a physical device — see §5 |
| `(blocked: Mx-yy)` | cannot start until that task lands |
| `↔` | moved between milestones |
| `✗ dropped —` | decided against, with the reason |

**IDs.** `M<milestone>-<nn>`. Bugs keep their audit IDs (`P0-3`) so a task can
cite the finding it fixes. A task that fixes a bug reads:
`- [ ] **M1-04** (P0-3) Vault write claims the version instead of reading it — …`

**Progress is counted, not felt.** §3 holds a board of open/done per milestone.
Whoever ticks a box updates the board in the same commit; the totals are the
project's actual position.

---

## 2. Where the project stands

| Fact | Value | Verified |
|---|---|---|
| App tests | **217 pass** | 2026-12-10, `npm test` |
| Server tests | **60 pass** | 2026-12-10, `npm test` |
| Site check | passes (7 routes, incl. `/dates` and JSON-LD) | 2026-12-10, `node site/scripts/check.mjs` |
| Catalogue reach | **20/249 countries, 42/365 days** | 2026-12-10, `npm run coverage` |
| Accessibility (web) | focus visible, headings mapped, Escape + focus trap, Settings in the dock | 2026-12-10, code inspection; axe still M6-02 |
| Email delivery cadence | **every minute** via `db/cron.sql` (daily Vercel cron is the fallback) | 2026-12-10, `apps/cloud/db/cron.sql`; applied in prod = O7 |
| Cloud reminder clock | correct in the repository | 2026-12-10, `db/cron.sql` + `worker.ts` |
| Dark features | push (no client) | 2026-12-10 |
| Docs | counts corrected; `docs/README.md` says which document wins; `docs/16` records how the product is found | 2026-12-10, M0-01…M0-04, M6-11…M6-14 |

**The honest one-line position:** the local app is finished, the server's
correctness gaps are closed, and the catalogue now covers 243 of 249 countries
(1,051 records, 1,007 of them machine-imported and marked provisional). What is
left is *depth* — reviewing the imported half, which is per-record work no script
can do — and the release work nobody but the owner can do (a device, a Play
account, a database change). The email now arrives on time wherever `db/cron.sql`
has been run.

---

## 3. Progress board

| Milestone | Open | Done | Exit criterion |
|---|---|---|---|
| **M0** Repository truth | 5 | 9 | README, SECURITY, env template and CI all describe the code that exists |
| **M1** Correctness & security | 5 | 12 | Every P0/P1 in `docs/15-audit.md` is closed with a test |
| **M2** Accessibility & web polish | 5 | 7 | Keyboard-only pass and axe clean on every surface |
| **M3** Catalogue reach | 6 | 4 | ≥200 countries, gated coverage, provenance intact |
| **M4** Server completeness | 10 | 4 | Vault client, deletion, quotas, retention all live |
| **M5** Android release | 10 | 0 | Signed AAB in Play internal testing with all 12 testers |
| **M6** Web release QA | 13 | 4 | Lighthouse ≥90/95/95/95 and no soft 404s |
| **M7** Operations | 8 | 0 | Being down is noticed before a user says so |
| **M8** Launch | 8 | 0 | Public, tagged, announced, monitored for four weeks |
| **M9** After 1.0 *(not before M8)* | 7 | 1 | The features that make it a category, not a utility |

---

## 4. Definition of Production Ready

**1.0.0 ships when all nine are true, on the deployed build, not on `main`:**

- [ ] **G1** `npm run check` green in `apps/mobile` **and** `apps/cloud`, plus
      the site check, plus the new contract and e2e tests (M1-15, M0-12)
- [ ] **G2** Catalogue covers **≥ 200 of 249 countries**, every record sourced,
      and `coverage:check` is a PR gate (M3)
- [ ] **G3** A reminder scheduled for 08:00 local is delivered within five
      minutes of 08:00 local (M1-02)
- [ ] **G4** Account deletion works from the app **and** from a public web page,
      and leaves zero rows for that address (M4-05)
- [ ] **G5** Keyboard-only pass and axe pass on `/`, `/privacy`, `/terms`,
      `/support`, `/about` (M2, M6)
- [ ] **G6** Lighthouse mobile ≥90 / ≥95 / ≥95 / ≥95 on `https://mtd.name.ng/` (M6)
- [ ] **G7** Nothing on any screen advertises unbuilt work (M2-08)
- [ ] **G8** `apps/cloud` and `mtd.name.ng` both answer 200 to a monitor that is
      not the owner, and a failed reminder is visible without reading logs (M7)
- [ ] **G9** `README.md`, `SECURITY.md`, `PRIVACY.md`, `docs/` and `.env.example`
      contain no claim that is false at the tagged commit (M0)

---

## 5. Blocked on the owner (nothing in code unblocks these)

| # | Needs | Why | Blocks |
|---|---|---|---|
| O1 | Cloudflare access: delete the Resend `MX` on `@`, add `_dmarc` `p=none` | `support@` cannot receive; no DMARC | M0-14 |
| O2 | Cloudflare: disable Web Analytics for `mtd.name.ng` | It injects a beacon the CSP blocks and the privacy page denies | M6-09 |
| O3 | Google Play account decision (organisation vs personal) | Personal = 12 testers × 14 days, which is the calendar for M5 | M5-01 |
| O4 | A physical Android device (and ideally an iPhone) | Scheduler, channels, permission dialogs, tap targets | M2-10, M5-08 |
| O5 | Resend verified sender for `reminders@` | Mail already works; this is for the deletion/confirmation mails | M4-11 |
| O6 | Decide the reminder default hour per country (or accept 09:00 local) | Product decision behind M1-08 | M1-08 |
| O8 | Google Search Console and Bing Webmaster Tools accounts for `mtd.name.ng` | Nothing measures or submits the site without an account, and both consoles are where a markup error is reported | M6-17 |
| O7 | Run `apps/cloud/db/cron.sql` in the Supabase SQL editor with the real `CRON_SECRET` | The minute-by-minute clock cannot be installed from the repository; until it is, reminders fall back to the daily Vercel cron | M1-02 in production, M7-02 |

---

## 6. Milestones

### M0 · Repository truth — make the repo describe itself accurately

- [x] **M0-01** (P1-13) Correct every false count and claim: `README.md:62`
      "175 tests" → 193; `docs/13-gaps.md` §6 "179" → 193; `docs/11-server.md`
      "39" → 48; `docs/08-launch.md` §0. *Done when:* `grep -rn "175 tests\|179
      unit\|39 tests"` returns nothing.
- [x] **M0-02** (P1-12) Rewrite `SECURITY.md` for a product that has a server:
      the threat model table gains sessions, the vault, push subscriptions, the
      cron worker and the console. *Done when:* the document names `apps/cloud`
      and no sentence claims there is no server.
- [x] **M0-03** (P1-2) `apps/cloud/.env.example`: add `OWNER_EMAIL`, `APP_URL`,
      `PUBLIC_API_ORIGIN`, `PUBLIC_API_HOST`; correct `SESSION_SECRET`'s comment
      (it signs unsubscribe tokens only); fix `/api/push/public-key` →
      `/api/push/key`. *Done when:* every `process.env.X` in `apps/cloud` appears
      there.
- [x] **M0-04** (P1-13) `docs/README.md`: an index that says, per document,
      which is authoritative for what and which are historical.
- [ ] **M0-05** (P1-13) Delete or merge the docs that restate code; target ≤ 15k
      words. Keep `11-server`, `06-content`, `14-coverage`; fold `01-product`
      into `README`. *Done when:* `wc -w docs/*.md` ≤ 15,000 and no doc section
      duplicates a check that CI already runs.
- [x] **M0-06** (P2-17) Root `package.json` with `check`, `test`, `build`,
      `dev` that fan out to both apps and the site; `.nvmrc`; one README section
      instead of three. *Done when:* `npm run check` at the root is the whole
      gate.
- [ ] **M0-07** (P2-16) `apps/cloud`: prettier config, `format:check`, eslint,
      and both wired into `check.yml`. *Done when:* the server is formatted by
      the same rules and CI fails on drift.
- [x] **M0-08** (P1-11) `check.yml` gains `catalogue:check --offline` (see
      M3-03), `coverage:check`, and the site check stays. *Done when:* a PR that
      edits `catalogue.generated.ts` by hand fails.
- [x] **M0-09** (P2-18) `.github`: dependabot for npm (weekly, grouped), a PR
      template that asks for the tracker edit, an issue template for a wrong
      date (source URL required), `CODEOWNERS`.
- [x] **M0-10** (P2-18) `CHANGELOG.md` with a `1.0.0` section in the product's
      voice; `site/.well-known/security.txt`.
- [ ] **M0-11** (P3-8) Delete `design/stitch/` (28 files, 532 KB) or move it to
      a `design/archive/` with a README explaining what it is. Nothing references
      it.
- [x] **M0-12** (P1-14) The contract test: assert every path string in
      `apps/mobile/src/platform/cloud.ts` exists as a route file in
      `apps/cloud/app/api`, and every field the client reads is in the server's
      response fixture. *Done when:* renaming a field on either side fails CI.
- [ ] **M0-13** (P3-12) Fold `apps/mobile/README.md` into the root README, or
      make it a pointer of ≤ 5 lines.
- [ ] **M0-14** (owner O1) DNS: remove the Resend `MX` on the apex, add `_dmarc`
      `p=none` with a reporting address; verify `support@` receives.

### M1 · Correctness & security — every P0 and P1 in the audit

- [x] **M1-01** (P0-4) Magic link claims with `changes === 1`, not string
      equality on `used_at`. *Test:* two concurrent `consumeMagicLink` calls with
      one token → exactly one success, one `link_invalid`.
- [x] **M1-02** (P0-5) Reminders are delivered within five minutes of `fire_at`:
      per-minute cron (Vercel Pro) or Supabase `pg_cron` + `net.http_post`.
      *Test:* a row with `fire_at = now + 2 min` is `sent` within 5 min.
      *Fallback if neither is available:* round `fire_at` to the next tick and
      change every "at 08:00" to "with the 06:00 delivery" — the copy must match
      the clock.
- [x] **M1-03** (P0-2) Unsubscribe: `GET` renders a confirm page, `POST` cancels
      one reminder; a separate "stop all email" action is explicit. *Test:* a
      `GET` on the link changes no row; two `POST`s cancel one row each.
- [x] **M1-04** (P0-3) Vault write is a claim: `UPDATE … WHERE account_id = ?
      AND version = ?`, `changes === 0` → 409 with the server's copy; history
      written after the claim; both in one transaction. *Test:* two concurrent
      `PUT`s at the same `baseVersion` → one 200, one 409, no 500, history has
      one new row.
- [x] **M1-05** (P1-1) `cloudSession()` distinguishes network failure from 401
      from 500; the Settings section shows "not reachable — your schedule is
      still running" instead of a sign-in form.
- [ ] **M1-06** (P1-3) `/admin` renders a retry control when the session check
      fails, instead of a permanent "Checking your session…".
- [ ] **M1-07** (P1-4) Console: sign out in the header; "sign out everywhere"
      uses `revokeAllSessions` (currently called from nowhere).
- [x] **M1-08** (P1-5, owner O6) `GET /api/reminders` paginates (or filters by
      `dedupeKey` prefix for reconcile) so 500 pending rows are all visible.
      *Test:* 150 held rows, one stale → reconcile deletes it.
- [ ] **M1-09** (P1-6) Vault quota: per-account byte ceiling and per-minute
      write limit; a 429 with a message a person can read.
- [x] **M1-10** (P1-7) No insecure default for `SESSION_SECRET`: absent secret →
      email sending is disabled and `/api/health` says `mail: "disabled"`.
- [x] **M1-11** (P3-1) Cron secret compared in constant time (`safeEqual`), and
      refused when it arrives in the query string.
- [x] **M1-12** (P3-2) `/api/health` stops publishing the pooler hostname to
      strangers (keep it behind `diagnose=`).
- [x] **M1-13** (P2-15) One structured log line per request (`method`, `route`,
      `status`, `ms`, `requestId`) and one per worker outcome; no personal data.
- [x] **M1-14** (P2-1) "in 0 days" → "today"; "-1" → "yesterday". *Test:* a
      date equal to today renders "today".
- [ ] **M1-15** (P1-14) The e2e smoke: Playwright against `dist/` with the API
      stubbed — first run → add a date → reload → still there → go offline →
      reload → still there. Runs in `check.yml`.
- [ ] **M1-16** (P2-7) Deleting a date is reversible for 30 days: soft delete
      with an undo affordance, a purge in the same reconcile that runs on launch.
      *Test:* delete → undo restores the identical record; purge after 30 days.
- [x] **M1-17** (P2-8) Export screen says plainly that the file
      is **not** encrypted, and offers the vault (once M4-02 exists) as the
      encrypted alternative.

### M2 · Accessibility & web polish — the surface most users actually get

- [x] **M2-01** (P0-7) Visible focus everywhere: `Tappable`, `Button`, `Chip`,
      `SegmentedControl`, `Sheet` close, tab items. Web-only
      `outline: 2px solid brandStrong; outline-offset: 2px` from RNW's `focused`
      style callback. *Done when:* Tab through `/` and every focus stop is
      visible.
- [x] **M2-02** (P1-9) Headings: `Text` maps `variant h1/h2/h3` to
      `accessibilityRole="header"` + `aria-level`. *Done when:* `/` has exactly
      one `h1` and no title is a `div`.
- [x] **M2-03** (P1-10) Sheets trap focus and close on Escape on web; focus
      returns to the control that opened them.
- [x] **M2-04** (P1-8) Settings reachable from every tab on a phone (sixth tab,
      or a header affordance drawn by `PageHeader`).
- [x] **M2-05** (P2-4) Weekday header uses unambiguous labels (`Mo Tu We…`) and
      an accessible name per column.
- [x] **M2-06** (P2-2) "Reminder hour" becomes a real setting (a choice of
      08:00/09:00/12:00/18:00/20:00, default 09:00), stored with the same flag
      mechanism as `reminders_enabled`, applied by `planReminders`.
- [ ] **M2-07** (P2-10) Onboarding asks country (optional, skippable) and
      stores it; Explore and Home gain a "your country" filter using it.
- [x] **M2-08** (P2-9, G7) Remove "Observance nudges — Later" and "Accounts and
      sync — Not built" from Settings, or move them behind `__DEV__`.
- [ ] **M2-09** (P3-9) `prefers-contrast: more` / forced-colors: raise the
      hairline and muted tokens when the OS asks.
- [ ] **M2-10** (owner O4) Device pass: TalkBack through Home → add a date →
      save; VoiceOver the same; 200% font size; 320 pt width.
- [ ] **M2-11** (P3-6) Clear "act once" route params after use, so the web URL
      does not keep `?add=1699…`.
- [ ] **M2-12** (P3-7) Search and sort are available from the first date, or the
      threshold explains itself ("Search appears at six dates").

### M3 · Catalogue reach — the promise, kept

- [x] **M3-01** (P0-1) Run the import for all of Nager's countries and commit
      the snapshot. *Done when:* `coverage.mjs` reports ≥ 200/249.
      **Done 2026-12-10 — 243/249 (98%), 1,051 records, 321 of 365 days.** Nager
      was unreachable from the build environment, so the two years were computed
      offline from `python-holidays` (MIT) and pushed through the *same* rule
      inference and grouping; see `docs/06` §2a. 1,006 of the 1,051 stay
      `provisional`, lunar dates were dropped rather than approximated, and
      `coverage:check` now floors at 243/1,051.

- [ ] **M3-05** (P1-9) Virtualise the long lists. *Why:* the import took the
      catalogue from 48 to 1,051 records, so a search results screen — and "public
      holidays in the next 90 days" on Home — can now be hundreds of rows inside a
      `ScrollView`. *Done when:* Explore results and Home's upcoming list render
      through `FlatList` with a measured before/after (rows mounted, frame time on a
      low-end Android), and the empty/filtered cases still read the same.

- [ ] **M3-06** (P2-7) Four ISO codes still have no record. Two are in the library
      but every holiday is lunar (**IL** Israel, **LK** Sri Lanka — Hebrew and Poya
      calendars, so nothing survives rule inference); two are not in the library at
      all. Nine more (AE, BH, DJ, JO, KW, OM, SA, SO, TN) have records but *thin*
      ones — every holiday there is lunar, so what survives is national day and new
      year. *Why:* the coverage
      panel says 243 of 249 and a Gulf user sees two dates. *Done when:* each has
      either a reviewed record or a note in `docs/06` saying why there is none.

- [x] **M3-07** (P1-9) A payload budget, so the import cannot quietly make the app
      slow. *Why:* the catalogue took the web shell from ~215 KB to **381 KB gzip**
      and `/dates` to 60 KB gzip — affordable once (the worker caches it and the
      app then works offline), but a number that doubles while nobody looks.
      *Done:* `check-web.mjs` fails above 420 KB gzip for the shell and 100 KB for
      `/dates`, and warns inside 10% of the shell ceiling. Trimming, not raising:
      the catalogue is a flat array today and a lazy chunk for it is worth roughly
      150 KB of the shell — that is the next change, not this one.

- [ ] **M3-08** (P1-6) One page per country (`/dates/nigeria`, 244 of them) instead
      of one 1.6 MB page carrying every record. *Why:* `/dates` is a single table of
      1,049 rows — too big to read, and it targets no specific question. The
      catalogue can now fill a page per country, which is the page people actually
      search for ("public holidays in Nigeria 2027"), and each is small enough to
      load on a bad connection. *Done when:* the generator emits an index plus a
      page per country with its own title, `ItemList`, source links and a link back;
      `sitemap.xml` lists them; the site check still parses every JSON-LD block, and
      `/dates` becomes the index rather than the whole catalogue.
- [x] **M3-02** (P0-1) Every imported record keeps `review: 'provisional'`, a
      source URL and a `reviewed` date; the app shows the count of provisional
      records somewhere a person can see it.
- [x] **M3-03** (P1-11) `catalogue:check` works **offline** against the committed
      snapshot (a `--offline` mode that diffs the snapshot against the generated
      file without network), and is a PR gate.
- [x] **M3-04** (P1-11) `coverage:check` with a floor: countries ≥ 200, sourced
      100%, provisional ≤ 5%. A PR that lowers it fails.
- [ ] **M3-05** The weekly job is resilient: retries, a timeout, and a failure
      that opens an issue rather than a red X nobody reads.
- [ ] **M3-06** The three uncomputable dates (lunar) are visible in the app as
      "we cannot compute this — here is the source to check", not silently absent.
- [ ] **M3-07** A second source for the ~180 UN international days (a cited list,
      hand-curated with URLs), merged through the same pipeline, marked
      `international`, never inferred.
- [x] **M3-08** Country names arrive from the same publisher as the dates
      (already true) and every country in the catalogue has a name on screen.
- [ ] **M3-09** The app shows its own freshness: "dates imported 3 days ago,
      214 countries" in Explore's footer.
- [ ] **M3-10** A "report a wrong date" affordance on every observance detail
      (mailto with the record id prefilled; no account) — the actionable half of
      "provisional".

### M4 · Server completeness — finish what was started

- [x] **M4-01** (P0-6) `DELETE /api/account`: sessions, magic links, vault +
      history, reminders, push subscriptions, account row, one audit row; clears
      the cookie. *Test:* every table empty for the address afterwards.
- [x] **M4-02** Vault client on web: passphrase → PBKDF2-SHA256 → AES-GCM → `PUT`
      with `baseVersion`; 409 shows both copies and asks. *Done when:* two
      browsers, one passphrase, a conflict is visible and resolvable.
- [ ] **M4-03** (P3-4) CSP on the cloud deployment, including the console.
- [x] **M4-04** Retention sweep in the worker: expired magic links, expired
      sessions, `sent`/`failed` reminders older than 90 days, audit rows older
      than a year. *Test:* seeded old rows are gone after one run.
- [x] **M4-05** (G4) `site/delete-account.html`, linked from `/support` and the
      footer, that explains deletion and links to the app's Settings.
- [ ] **M4-06** Console: a note field (currently the form echoes `review.note`
      and never lets anyone type one).
- [ ] **M4-07** Console: pagination for 5,000 records (`LIMIT 200` today, with
      no paging and no "showing 200 of N").
- [ ] **M4-08** Console: the audit log is readable — "who approved this, when".
- [ ] **M4-09** Push: either a web subscriber (service worker + `/api/push/key`)
      or delete `/api/push/**` and the `push` field in health. A dark endpoint
      that reports "configured" is worse than none.
- [ ] **M4-10** Android cloud features: token store + crypto, or `cloud.native.ts`
      stays a stub *and* the Settings section hides itself on native with a
      sentence rather than silence.
- [ ] **M4-11** (owner O5) A deletion-confirmation email, in the product's voice.
- [ ] **M4-12** (P3-5) Session cookie `__Host-` prefix (host-only, `Secure`,
      `Path=/`), with the console and app both re-verified after the rename.

### M4 · Server completeness (continued)

- [ ] **M4-13** Self-serve deletion link by email: `POST /api/account/delete` with
      an address mails a single-use token, and its page deletes on `POST`. Needs a
      `purpose` column on `magic_links` so a deletion token cannot be spent on
      `/api/auth/verify` — the reason it was not done in this pass. Until then
      `site/delete-account.html` offers the in-app path and a written request.
- [ ] **M4-14** (`form-action 'none'` in the CSP) Any future HTML form that posts
      straight to `api.mtd.name.ng` is blocked by the policy. Either the deletion
      link posts to the API and the directive names that origin, or every form
      stays same-origin. Decide before M4-13, not during it.

### M5 · Android release — the store, and Google's clock

- [ ] **M5-01** (owner O3) Account type decided; if personal, start the 12-tester
      × 14-day clock the day the first build installs.
- [ ] **M5-02** `app.json` version and `versionCode`: the About card no longer
      states a version at all (it was hardcoded `0.1.0` and would have lied after
      the first release); it counts the catalogue instead. Version display returns
      with `expo-constants` in M5-02. `app.json`: `version 1.0.0`, `versionCode` owned by EAS
      `autoIncrement` (already set in `eas.json`).
- [ ] **M5-03** `eas build --profile production` → signed AAB; upload to internal
      testing.
- [ ] **M5-04** The device checklist from `docs/12` §7.5 executed and recorded
      here with a date and a device model.
- [ ] **M5-05** Store listing: title, short description, full description, five
      screenshots in the product's voice, feature graphic, the privacy URL
      (`/privacy`) and the deletion URL (M4-05).
- [ ] **M5-06** Data safety form answers match `PRIVACY.md` *exactly* — the
      catalogue has no analytics, the optional account is disclosed.
- [ ] **M5-07** Release build has no `__DEV__` section and no "Not built" rows
      (verified on the installed build, not on `main`).
- [ ] **M5-08** (owner O4) Notification delivery proven on a real device with the
      app force-stopped: a 09:00 reminder arrives at 09:00.
- [ ] **M5-09** App links: `assetlinks.json` from the EAS certificate fingerprint
      (`/.well-known/`), and the two lines in `app.json` that go with it.
- [ ] **M5-10** Rollout: internal → closed → 5% → 20% → 100%, with the Play
      vitals watched between steps.

### M6 · Web release QA — the surface with no installer to blame

- [ ] **M6-01** (G6) Lighthouse mobile on `/`: record four numbers here. Target
      90/95/95/95.
- [ ] **M6-02** (G5) axe on `/`, `/privacy`, `/terms`, `/support`, `/about`,
      `/404`: zero A/AA violations, recorded.
- [ ] **M6-03** (P2-11) The bundle: code-split the routes or lazy-load the
      catalogue; the font gate must not block first paint on a slow 3G profile
      (measure before and after).
- [ ] **M6-04** (P2-12) Real 404 status for unknown paths: Vercel `404` config,
      or an edge function that returns the shell with 404. *Done when:*
      `curl -sI https://mtd.name.ng/calender` is 404 and still renders the app's
      own screen.
- [ ] **M6-05** (P2-13) Decide what `site/404.html` is for; if the rewrite owns
      unknown paths, delete the page and the checker's requirement for it.
- [ ] **M6-06** Desktop pass: 1024 / 1280 / 1440 / 2560, browser zoom 200% and
      400%, no horizontal scroll on any page.
- [ ] **M6-07** Safari iOS and Chrome Android: add a date, sheet keyboard does
      not cover Save, install to home screen works.
- [ ] **M6-08** Service worker update path: deploy a change, reload with network
      on, the new version appears on next navigation; old caches are dropped.
- [ ] **M6-09** (owner O2) Cloudflare Web Analytics off; verify no third-party
      request on any page (devtools, all five routes + `/`).
- [ ] **M6-10** Link preview: WhatsApp, Telegram, Slack, X all render `og.png`
      and the right title.
- [x] **M6-11** (P2-19 discovery) `/dates`: every observance the app ships, dated
      for 2027 and 2028, with its rule and its source, generated from the catalogue
      by `scripts/build-dates-page.ts` and gated by `npm run dates:check`. The app
      itself has no crawlable URLs, so this page is the product's only search
      surface — and the answer to "when is Easter 2027".
- [x] **M6-12** JSON-LD on every indexable page and in the app shell:
      `SoftwareApplication`, `WebSite`, `Organization`, `FAQPage` (parsed from the
      page's own `<dl>`), `Dataset`, `BreadcrumbList`. Inert, so the CSP is
      untouched; `site/check.mjs` fails if a block does not parse or says nothing.
- [x] **M6-13** `robots.txt` names the assistant crawlers (GPTBot, ClaudeBot,
      PerplexityBot, Google-Extended, Applebot-Extended, CCBot) and every one is
      allowed; `llms.txt` is the plain-text site for readers that do not run
      JavaScript; both are copied into the deployment and checked.
- [x] **M6-14** The shell's `<noscript>` describes the product and links
      `/dates`, `/about`, `/privacy`, `/support`, `/delete-account` instead of
      saying "this app needs JavaScript" and stopping.
- [ ] **M6-15** Per-country and per-year pages (`/dates/nigeria-2027`) — **not
      before M3 has the coverage to fill them.** Twenty doorway pages competing
      with one good page is worse than one good page.
- [ ] **M6-16** `og.png` per route: a shared `/dates` link should show the year's
      dates, not the same card as every other page.
- [ ] **M6-17** (owner O8) Search Console and Bing Webmaster registered, sitemap
      submitted, `/`, `/dates` and `/support` inspected with structured data
      valid.

### M7 · Operations — being down has to be noticed by us first

- [ ] **M7-01** (G8) An external monitor on `https://api.mtd.name.ng/api/health`
      (1 min, alerts on non-200) and on `https://mtd.name.ng/` (5 min).
- [ ] **M7-02** A worker heartbeat: the last successful `runDue` timestamp
      exposed on health; alert when stale > 15 min.
- [ ] **M7-03** Mail failure alerting: three consecutive `markFailed` on the same
      channel pages the owner (Resend status is already visible, silent failure
      is not).
- [ ] **M7-04** Database: Supabase PITR confirmed on, one restore rehearsed into
      a scratch project, written down.
- [ ] **M7-05** Secrets inventory: every variable in `docs/12` Appendix A, its
      type (sensitive), and where it is set; one place, checked quarterly.
- [ ] **M7-06** Cost guardrails: Supabase plan limits, Vercel function duration,
      Resend daily cap — recorded with the number that would trigger a review.
- [ ] **M7-07** A runbook page in `docs/`: "reminders stopped", "database
      unreachable", "mail failing", "console locked out" — each with the first
      three commands.
- [ ] **M7-08** Crash signal that respects the privacy claim: a local ring-buffer
      log (last 200 events), exported by the user on request, never sent
      automatically.

### M8 · Launch

- [ ] **M8-01** Tag `1.0.0`; `CHANGELOG.md` written; branch protection on `main`
      requiring the check workflow.
- [ ] **M8-02** Production deploy of `apps/cloud` and `apps/mobile` from the tag;
      `/api/health` green; `/admin` reachable by the owner.
- [ ] **M8-03** A fresh install on a clean device, signed out, offline second
      visit: the whole first-week path walked and recorded.
- [ ] **M8-04** Store submission with the listing from M5-05 and the deletion URL.
- [ ] **M8-05** Announcement: the about page becomes a real landing page (or `/`
      gains a one-screen "what this is" for strangers — decide, then do).
- [ ] **M8-06** Four-week watch: sizes of the reminders table, worker success
      rate, mail bounce rate, store vitals, and the first ten pieces of
      feedback, each turned into a tracker task.
- [ ] **M8-07** Post-launch retro written in `docs/`, including what this tracker
      got wrong.
- [ ] **M8-08** Archive the branch and close PR #5's checklist.

### M9 · After 1.0 — the features that make it a category, not a utility

Kept here so the plan survives the launch, not to be started before M8.

- [x] **M9-01** `.ics` import and export (the biggest onboarding lever: every
      other calendar can read it). **Built early — it was the largest gap in the
      product, not an after-1.0 idea.** `src/domain/ics.ts`, 10 tests, wired into
      Settings: paste a calendar file to import, export one to leave.
- [ ] **M9-02** Shared dates: a signed link that offers "add Ada's birthday",
      with a public page and no account.
- [ ] **M9-03** Gift/plan suggestions attached to the lead time, reusing Ideas.
- [ ] **M9-04** "Year in dates" — a private, exportable summary card.
- [ ] **M9-05** Multiple people per date (yours + a household reminder).
- [ ] **M9-06** Snooze and "done" on a reminder. Domain half (`snoozeUntil`) is
      testable here; the notification actions need a device (O4).
- [ ] **M9-07** A cited lunar/religious source (Umm al-Qura, panchang) behind the
      same provenance rule — a doc first, code second.
- [ ] **M9-08** Localisation: at minimum the UI strings and date formats for the
      top five catalogue countries; `en-GB` hardcoding is 20 countries wide.

---

## 7. Done log

Newest first. Every entry: date, what, evidence, commit.

| Date | What | Evidence | Commit |
|---|---|---|---|
| 2026-12-10 | **The vault client** (M4-02): `src/platform/vault.ts` — PBKDF2-SHA256 600k → AES-256-GCM, parameters in the envelope, quota check before upload; Settings backs up and restores, honours the server's version claim (a 409 says so rather than overwriting), and restores through the same merge as a pasted backup. `TextField` gained a real masked field with a reveal, because a passphrase typed blind is a backup nobody can open. | `src/platform/vault.test.ts` (9 tests), app 217 tests | `7519e3d` |
| 2026-12-10 | **iCalendar both ways** (M9-01, pulled forward): `src/domain/ics.ts` writes a calendar any app opens and reads one from Google, Apple or Outlook; folding at 75 octets, RFC escapes, RRULE mapping, events that cannot be read are counted; a past date with no rule becomes yearly, stated in the UI. Settings → Add from a file accepts it; Export offers it. | `src/domain/ics.test.ts` (10 tests), app 208 tests | `618da2e` |
| 2026-12-10 | `docs/17-completeness.md`: what is still missing, in the order it should be built, by user story. | the document | `618da2e` |
| 2026-12-10 | **Discovery.** `/dates` generated from the catalogue (48 records × 2027/2028, rule + source each), JSON-LD on all seven pages and in the shell, `llms.txt`, `robots.txt` naming the assistant crawlers, a `<noscript>` that describes the product, and a site check that parses every JSON-LD block. | `npm run dates:check`, `site/check.mjs` 7 routes, `check:web` | `119e902` |
| 2026-12-10 | **Second pass, 34 items closed.** Cloud: magic-link claim, vault version claim + 8 MB quota, unsubscribe confirm page, constant-time cron secret with no query carrier, `SESSION_SECRET` fail-closed, worker heartbeat on `/api/health`, per-request log line, reminder paging, `DELETE /api/account`, `db/cron.sql`. App: focus ring, heading roles, Escape + focus trap, Settings in the dock, weekday labels, reminder-hour setting, "today/tomorrow", export warning, dead rows removed, reminder-hour test, client↔server contract test. Gates: `catalogue:verify` (offline), `coverage:check` (no regressions), cloud `db:schema:check`, site deletion page + `.well-known/security.txt`. Docs: README/SECURITY/env/docs index/CHANGELOG, `docs/11` cron instructions corrected. | app 198 tests, cloud 60 tests, `npm run check` clean, `site/check.mjs` 6 routes, `build:web` 41 files offline | `497c861` |
| 2026-12-10 | **Retention.** `vault_history` was described as a ring buffer and kept every version ever written; the worker now sweeps expired links, expired/revoked sessions, finished reminders older than a quarter, audit rows older than a year, and trims vault history to 20 per account — at most once an hour, never touching a `pending` reminder. | `test/retention.test.ts` (4 tests), cloud 60 tests | `0c79378` |
| 2026-12-10 | Full audit of all four surfaces; 7 P0, 14 P1, 18 P2, 12 P3 findings | `docs/15-audit.md` | — |
| 2026-12-10 | This tracker created; `docs/12` absorbed (§8) | this file | — |
| 2026-12-10 | 14 harmonised skills in `.claude/skills/`, one per discipline, with `SOURCES.md` per skill | `SKILLS.md`, 423 candidates from 4 MIT repos | `f6c3996` |
| 2026-12-10 | Catalogue import pipeline: Nager adapter, rule inference, merge, diff, weekly PR job | `apps/mobile/src/catalogue/*`, `.github/workflows/catalogue.yml` | earlier |
| 2026-12-10 | Site: 5 static pages, CSP, offline worker, checker in CI | `site/`, `scripts/check-web.mjs` | earlier |
| 2026-12-10 | Cloud: sessions, magic links, vault, reminders worker, push, review console, 48 tests | `apps/cloud` | earlier |
| 2026-12-10 | App: 193 tests, tokens gate, Android manifest gate, offline test | `npm run check` | earlier |
| 2026-12-10 | **Catalogue reach (M3-01), first pass.** Nager unreachable, so the two years were computed offline from `python-holidays` (MIT, licence verified in the 0.110 wheel metadata) through the same rule inference and merge: **20 → 235 of 249 countries, 48 → 597 records**, 265 of 365 days carrying a record. Lunar dates dropped (336) rather than approximated; a "fifth weekday" may be absent in a year and the dates page says "Not this year". Fixed in the same pass: the ISO denominator 195 → 249, `coverage.mjs` blind to the generated file, `catalogue:verify` asserting a record shape no generator wrote, and reviewed records not outranking imports on a shared day. M3-05 (virtualise the long lists) and M3-06 (the missing codes) added from what it exposed. Superseded by the follow-up pass below, which found two bugs this one shipped. | `coverage:check` 235 countries / 597 records / 597 sourced / 45 reviewed; `catalogue:verify` 549 generated; `dates:check` 592; app 217, cloud 60, site 7 routes | `68614c5` |
| 2026-12-10 | **Catalogue reach, follow-up — two bugs the first pass shipped.** (1) `groupHolidays` inferred the rule per *name across countries*, so "New Year's Day" being 1 January in Switzerland and 11 September in Ethiopia made the rule unattestable and skipped the whole 200-country group; it now infers per country and merges countries that agree. (2) `mergeCatalogue` dropped a shadowed import whole, discarding the 180 countries the curated 20 did not cover; it now trims the import to the remainder, keeping its own provisional status and source. **235 → 245 of 249 countries, 597 → 1,051 records, 265 → 321 of 365 days** (245 counted UK twice and Kosovo once, which the key-space fix below corrected). Also: ids group on the slug (duplicate-id collision), descriptions cap the country list ("five and 190 more"), identical source URLs written once. M3-08 (a page per country) added; M3-06 narrowed to the four codes still missing. | `coverage:check` 245/1,051/1,051/45; `catalogue:verify` 1,003 generated; `dates:check` 1,048; `check-web` shell 381 KB gzip and `/dates` 60 KB within budget; app 217, cloud 60, site 7 routes | `be94124` |
| 2026-12-15 | **The denominator is data, not a literal.** `coverage.mjs` divided by `249` typed in two places while the app divided by `195`; neither could be checked. The ISO 3166-1 assigned list is now `catalogue/iso-3166-1.json` + `src/content/iso.ts`, generated by `npm run iso:list`, and `COUNTRIES_IN_WORLD` is its length. The list found two bugs a constant hid: the UK was counted twice (`python-holidays` ships both `GB` and `UK`), and Kosovo (`XK`) has holidays but no assigned code, so it is now reported as outside the key space instead of being added to a numerator the denominator does not contain — which also catches a typo in a country code. Honest fraction: **243 of 249** ISO countries, 1,051 records, 321 of 365 days; 244 codes with records once Kosovo is counted; Ukraine among the six still missing. | `coverage:check` 243/1,051/45, `iso:list` 249 codes, app 219 tests (2 new), cloud 60, site 7 routes, `dates:check` 1,048 | `b8f4573` |

---

## 8. What moved out of `docs/12-roadmap.md`

`docs/12` was the plan. Its open items were absorbed as follows; the document
should now be read as history (and M0-05 reduces it accordingly).

| `docs/12` section | Became |
|---|---|
| §5.1 account deletion | M4-01, M4-05, M4-11 |
| §5.2 expiry & housekeeping | M4-04 |
| §5.3 release metadata | M0-10, M5-02 |
| §5.4 documentation drift | M0-01 … M0-05 |
| §6 web release QA | M6-01 … M6-10 |
| §7 Android, store, clock | M5-01 … M5-10 |
| §8 operations | M7-01 … M7-08 |
| §9 merge, tag | M8-01, M8-02 |
| §10 launch day, four weeks | M8-03 … M8-08 |
| §11 the gate | §4 of this file (G1–G9) |
| §12 not in 1.0.0 | M9 |
| Appendix A secrets | M7-05 |

---

## 9. Change log of this file

| Date | Change |
|---|---|
| 2026-12-10 | Created. Absorbed `docs/12`; imported all findings from `docs/15-audit.md`; set the G1–G9 gate. |
| 2026-12-10 | Vault client shipped (M4-02). |
| 2026-12-10 | ICS shipped (M9-01 → done, moved out of "after 1.0"); `docs/17` added as the ordered gap list. |
| 2026-12-10 | Discovery pass: M6-11…M6-14, O8, M6-15…M6-17; `docs/16-discovery.md` added. |
| 2026-12-10 | Retention sweep added (M4-04). |
| 2026-12-10 | Second pass: 34 boxes ticked with evidence; board recomputed (M0 9/14, M1 12/17, M2 7/12, M3 4/10, M4 2/14); O7 added; M4-13 and M4-14 added from what the pass discovered. |
| 2026-12-10 | Catalogue reached 243/249 offline (M3-01 done); M3-05, M3-06 and M3-08 added; baseline raised to 244 countries / 1,051 records. |
