# The road to production

**Where this document sits.** `docs/08-launch.md` holds the checklists — what has to
be true before a store will accept the app. `docs/09-store-listing.md` holds the
listing copy and the forms. This document is the *order*: what blocks what, what
can run in parallel, who does each step, and how each step is proved rather than
believed. If you only read one page, read §1; if you are doing the work, read the
phase you are in and nothing else.

---

## 0. Actors, and what "done" means

Every step is prefixed with who can do it:

| Tag | Who | Why it is theirs |
|---|---|---|
| `[owner]` | The account owner | A dashboard, a payment, a legal identity, a password, a physical device. No agent can click these. |
| `[agent]` | An engineering agent in this repository | Files, commits, deployments through the connected Vercel account, SQL through the connected Supabase account. |
| `[device]` | Whoever holds an Android phone | Notification delivery, TalkBack, Doze, reboot survival. Nothing in CI can prove these. |
| `[wait]` | Nobody, it is a clock | DNS propagation, Google's 14-day closed test, review queues. |

A step is **done** when its *Verification* line passes, not when the clicking
stops. Where a step can be verified with a command, the command is given. Where it
cannot, the step says what to look at and what a failure looks like.

---

## 1. Where it stands, and the critical path

### 1.1 What is genuinely finished

| Piece | State | Evidence |
|---|---|---|
| The app (10 screens, 7 journeys) | Built | `apps/mobile`, 175 tests, `npm run check` |
| The web deployment (app at `/`, pages beside it, offline worker) | Built **and live** | `https://mtd.name.ng/` renders; `npm run build:web && check:web && test:web` |
| The API (sessions, vault, reminders, push, console) | Built, deployed | `apps/cloud`, 40 tests, `dpl_3e126aAb…` READY on production |
| The database (9 tables) | Built, applied | Supabase `cthfbamgxytlgzbepvwk`, `eu-west-2` |
| The site pages (privacy, terms, support, about, 404) | Live | `node site/scripts/check.mjs` |
| CI (both apps) | Green | `.github/workflows/check.yml`, runs `48975020109`, `48974824124` |
| Domains | Attached to production deployments | `mtd.name.ng`, `www` → 301, `api.mtd.name.ng` |

### 1.2 What is not, in the order it blocks things

1. ~~**`api.mtd.name.ng` does not answer.**~~ **Done.** The record was proxied;
   grey clouding it fixed TLS. The database then failed for a second, unrelated
   reason — `pg` lets `?sslmode=require` override the TLS settings in the code,
   which surfaces as `SELF_SIGNED_CERT_IN_CHAIN` on a deployment that looks
   perfectly configured (`docs/11-server.md` §"The connection string"). The
   status page now reads `postgres · connected`, and `/api/auth/session` answers
   `{"signedIn":false}` out of the real `sessions` table.
2. **No mail.** `RESEND_API_KEY` is unset, `mtd.name.ng` is not verified in
   Resend. Sign-in links are written to the deployment log instead of sent, so
   sessions, the vault, the console and email reminders are all unreachable in
   practice even though they are built. This is the one thing left that blocks
   Phase 3.
3. **Nothing on the server has been exercised yet.** No sign-in, no vault round
   trip, no reminder delivered, no cron run observed. The code is tested against
   SQLite; the deployment has now proved it can reach Postgres, and nothing more.
4. **Android has never been built by EAS or submitted.** No keystore, no Play
   Console, no $25, no internal track.
5. **Google's clock.** A personal developer account created after 13 November
   2023 must run a closed test with **12 testers opted in continuously for 14
   days** before it can even apply for production access, and that application
   takes up to 7 days to review. This is 3–4 weeks of wall clock that cannot be
   compressed — only started earlier.

Item 5 dominates. Everything else is hours or days; that is a month. **Start it
first, in parallel with item 1**, which is the mistake most projects make the
other way round.

### 1.3 The critical path, as a table

| # | Phase | Blocked by | Wall clock | Can run in parallel with |
|---|---|---|---|---|
| 1 | Unblock the API transport | owner, 1 toggle | 5 min + DNS TTL | 6 (Play), 7 (ops setup) |
| 2 | Mail | owner, ~45 min of setup | ~1 h + DNS | 1, 6, 7 |
| 3 | Prove the server | 1, 2 | ~1.5 h | — |
| 4 | Code gaps before 1.0 | — | ~half a day `[agent]` | 1, 2, 6 |
| 5 | Web QA | — | ~half a day | 2, 6 |
| 6 | Android build + Play | 4 (version bump), 5 (screenshots) | **3–4 weeks** | 1, 2, 3, 7 |
| 7 | Operations | 1, 2 | ~2 h | everything |
| 8 | Merge to `main`, tag | 3, 4, 5 | 15 min | — |
| 9 | Launch, then four weeks of watching | 6, 8 | 4 weeks elapsed | — |

---

## 2. Phase 1 — Make the API reachable

**Goal:** `https://api.mtd.name.ng/` answers with the server's own status page.

- [ ] `[owner]` Cloudflare → `mtd.name.ng` → **DNS → Records**.
      Find the `api` record (`CNAME` to `cname.vercel-dns.com`).
- [ ] `[owner]` Edit it → flip **Proxy status** from *Proxied* (orange) to
      **DNS only** (grey) → **Save**.
      If the toggle is disabled, delete the record and create it again with the
      cloud grey.
- [ ] `[wait]` Up to 5 minutes for the cached edge entries to expire. A browser
      that already tried the host may hold the failure; use a private window.
- [ ] `[owner]` Open **`https://api.mtd.name.ng/`**.
- [ ] **Verification:** the page says *"This is the server, not the calendar"* and
      four rows: **Database**, **Mail**, **Push**, **Worker**. Expected at this
      point: `Database … connected`, `Mail not configured`, `Push VAPID keys
      present`, `Worker secret set`.
- [ ] `[agent]` If **Database** says *unreachable*, the Supabase pooler is the
      suspect: `DATABASE_URL` holds two pooler hosts with `?sslmode=require`. The
      fix is a `DATABASE_URL` with the host that answers from Vercel's `iad1`,
      then a redeploy — tell the agent the word "unreachable" and it will rotate.
- [ ] `[agent]` Re-verify from outside after the change and record the result in
      `docs/11-server.md` §"DNS, as the account needs it".

**Why not proxied:** written up in `docs/11-server.md` §"A CDN in front of a CDN".
Short version: no cacheable response exists, so the proxy buys nothing; and
because Vercel overwrites `x-forwarded-for` with whatever connected to it, a
proxied API makes every visitor behind a Cloudflare edge share one rate-limit
bucket, while `cf-connecting-ip` cannot be trusted because the origin is also
reachable directly.

---

## 3. Phase 2 — Mail, and the first real sign-in

**Goal:** an email arrives in an inbox, its link signs the person in, and the
session survives a reload.

### 3.1 The account and the domain

- [ ] `[owner]` Create a Resend account at `resend.com` (GitHub or email sign-in).
- [ ] `[owner]` **Domains → Add domain** → `mtd.name.ng` → region: pick the
      closest to `eu-west-2` (Europe).
- [ ] `[owner]` Resend shows its records. Copy each into **Cloudflare → DNS →
      Records**, all **DNS only (grey)**. What it actually issued for this zone,
      region Ireland (`eu-west-1`), on its current "Forge" platform:

  | Type | Name | Content | Purpose |
  |---|---|---|---|
  | `TXT` | `resend._domainkey` | `p=MIGfMA0GCSq…IDAQAB` | DKIM — the signature that makes the mail trusted |
  | `CNAME` | `resend` | `resend-euw1.forge.rmta.net` | return-path, so bounces land somewhere real |
  | `CNAME` | `send` | `send.forge.rmta.net` | SPF, by delegation rather than a TXT line |
  | `MX` | `@` | `receive-euw1.forge.rmta.net`, priority 10 | **receiving — optional, see below** |

- [ ] `[owner]` **Decide about that `MX` before adding it.** It is Resend's
      *inbound* mail, and it collides with the better tool for `support@`:
      Cloudflare Email Routing (§3.4). Two MX sets on `@` means a sender picks
      one by priority and the other silently loses the message — the exact
      failure where "support never replied" has no error anywhere. Keep the
      Resend `MX` **only** if inbound mail is going to be read through Resend's
      API; otherwise delete it (sending is unaffected: it is verified by DKIM and
      the two CNAMEs) and use Email Routing.
- [ ] `[owner]` Back in Resend, press **Verify DNS records**. It can take minutes
      to an hour; DKIM is usually first.
- [ ] **Verification:** all records show green in Resend and the domain reads
      **Verified**.

### 3.2 The key and the deployment

- [ ] `[owner]` Resend → **API Keys → Create API key** → name `mtd-cloud-production`,
      permission **Sending access**, domain `mtd.name.ng`. Copy it once; Resend
      will not show it again.
- [ ] `[owner]` Vercel → project **`mtd-cloud`** → **Settings → Environment
      Variables** → **Add**:
      key `RESEND_API_KEY`, value the key, environments **Production, Preview,
      Development** (all three; the preview deployment is where you will test).
- [ ] `[owner]` Vercel → `mtd-cloud` → **Deployments** → newest production
      deployment → **⋯ → Redeploy** (environment variables only reach a running
      deployment at build/restart time).
- [ ] **Verification:** `https://api.mtd.name.ng/` now reads
      `Mail  Resend`.

### 3.3 The round trip

- [ ] `[owner]` On the phone or in a browser at `https://mtd.name.ng/`, open
      **Settings → Reminders by email**, enter an address you control, press
      **Email me a sign-in link**.
- [ ] **Verification:** the message arrives from
      `Mark The Date <reminders@mtd.name.ng>` within a minute; the link opens
      `mtd.name.ng` and the app shows the address signed in.
- [ ] `[owner]` If it lands in spam: open `mail-tester.com`, send it a message
      through the app's sign-in, and read the score. Anything under 9/10 means a
      DNS record (§3.1) is wrong or missing.

### 3.4 The two addresses the product promises

- [ ] `[owner]` **`support@mtd.name.ng`** — Cloudflare → **Email → Email
      Routing → Enable**, add a destination address (your own inbox), then a
      custom address `support` → that destination. It is free and needs no
      mailbox hosting. The privacy policy and every page link to it.
- [ ] `[owner]` **`reminders@mtd.name.ng`** needs no mailbox — it is send-only,
      which is why `MAIL_FROM` is set to it.
- [ ] `[owner]` Add a DMARC record so the domain cannot be spoofed:
      Cloudflare → DNS → **Add record** → `TXT`, name `_dmarc`, content
      `v=DMARC1; p=none; rua=mailto:support@mtd.name.ng; pct=100`.
      `p=none` first so nothing legitimate is discarded; tighten to
      `p=quarantine` after two weeks of clean reports.
- [ ] **Verification:** send a mail to `support@mtd.name.ng` and receive it; the
      DMARC record answers at `_dmarc.mtd.name.ng`.

---

## 4. Phase 3 — Prove the server does its job

Everything here is a first-time-in-production question. Each has a command.

Set two shell variables first (the secrets are the ones in the Vercel project):

```bash
API=https://api.mtd.name.ng
CRON_SECRET=…   # from Vercel → mtd-cloud → CRON_SECRET
```

### 4.1 Health and database

- [x] `[agent]` `curl -s $API/api/health` → `{"ok":true,…}`, and the status page's
      `Database … connected`. **Done** — `postgres · connected`, twice, a day
      apart.
- [x] `[agent]` Confirm the driver in the response says **postgres**, not
      `sqlite` — SQLite in production would mean `DATABASE_URL` is missing and
      every request writes to a file that disappears with the lambda. **Done** —
      postgres.
- [x] `[agent]` Confirm the schema is the deployed one: 9 tables
      (`accounts`, `magic_links`, `sessions`, `vaults`, `vault_history`,
      `push_subscriptions`, `reminders`, `catalogue_reviews`, `audit_log`).
      **Done** — `information_schema` lists all nine.

### 4.2 Sessions

- [x] `[owner]` Ask for a sign-in link and open it. **Done** — the mail arrived
      from `reminders@mtd.name.ng`, and the callback signed in.
- [x] `[agent]` The database afterwards: `magic_links.used_at` set once,
      one `accounts` row with `is_owner = 1` (matched `OWNER_EMAIL`), one
      `sessions` row expiring sixty days out. **Done.**
- [x] `[agent]` Click the same link again → `400 link_invalid`. **Done.**
- [ ] `[owner]` In a browser: open
      `https://api.mtd.name.ng/api/auth/session` after signing in →
      `{"signedIn":true,"account":{…}}`, and `https://api.mtd.name.ng/admin`
      opens. This is the one step an agent cannot take, because the cookie
      belongs to your browser, not to a fetch tool.
- [ ] `[owner]` Reload `mtd.name.ng` → Settings still shows the address. The
      cookie is `httpOnly` on `api.`, so a page cannot read it and a reload
      cannot lose it.
- [ ] `[owner]` Sign out in the app, reload the API URL → `{"signedIn":false}`.

### 4.3 The vault

- [ ] `[owner]` Settings → **Backup that stays encrypted** → choose a passphrase →
      save a few dates.
- [ ] **Verification:** the server holds ciphertext only. Check in Supabase →
      Table editor → `vaults`: the `ciphertext` column is base64 noise, and there
      is no passphrase column anywhere.
- [ ] `[owner]` **Restore** on a second browser (or after clearing storage) with
      the same passphrase → the dates return.
- [ ] `[owner]` Restore with a *wrong* passphrase → a clear "that passphrase does
      not open this backup" message, not a crash.
- [ ] `[owner]` **Delete the backup** → Supabase `vaults` and `vault_history` rows
      for that account are gone (refresh the table view).

### 4.4 Reminders, email and the clock

- [x] **Worker run** — a due reminder was inserted for the owner's address and
      `/api/cron/reminders` was called: `{considered:1, sent:1, failed:0}`, the
      row came back `status='sent'` with `sent_at` and one attempt, and the mail
      arrived. **Done.**
- [ ] `[owner]` Turn reminders on in the app and schedule one for ~10 minutes
      ahead, with your address — the path through the UI rather than through
      the worker.
- [ ] **Verification:** the mail arrives within a couple of minutes of the time.
      If it does not, ask the agent: the Supabase `pg_cron` job
      `mtd-reminders` runs every minute and calls
      `/api/cron/reminders?secret=…`; a wrong or rotated secret makes it 401
      silently.
- [x] `[agent]` **Idempotency, before the double send.** Two schedulers call the
      same endpoint: Supabase `pg_cron` every minute *and* `vercel.json`'s daily
      cron at 06:00 UTC. **Done, and it was not safe as written:** a second pass
      found nothing due (`considered: 0`), but two passes *in the same second*
      both read the same `pending` row. Fixed — the claim is now
      `UPDATE … SET attempts = attempts + 1 WHERE id = ? AND status = 'pending'
      AND attempts = ?`, so exactly one caller changes a row and the loser
      delivers nothing. Test: "gives one reminder to exactly one of two workers
      that both found it".
- [ ] `[agent]` Then remove the duplicate: delete the `crons` block from
      `apps/cloud/vercel.json` (Hobby cannot run it more often than daily anyway)
      and keep the minute clock in Supabase as the only scheduler. Re-deploy.
- [ ] `[owner]` Cancel a reminder in the app before it fires → it never arrives.

### 4.5 Push

- [ ] `[owner]` In the web app (Chrome on Android, or a desktop browser), turn on
      notifications when asked → `push_subscriptions` gains a row.
- [ ] `[owner]` Schedule a reminder with channel **push** for ~5 minutes ahead →
      the notification appears; `reminders.status` becomes `sent`.
- [ ] `[owner]` Deny the permission instead → the app says so plainly and keeps
      working (this is the accessibility-and-honesty requirement, not a nicety).
- [ ] `[owner]` iOS Safari: push only works for a PWA installed to the home
      screen. Expect nothing in a Safari tab — that is Safari, not a bug.

### 4.6 The operator console

- [ ] `[owner]` Open `https://api.mtd.name.ng/admin` while signed in as
      `OWNER_EMAIL` → the review list loads.
- [ ] `[owner]` Sign in as any *other* address → the console refuses.
- [ ] `[owner]` Approve one catalogue record, then check `catalogue_reviews` and
      `audit_log` gained rows.

### 4.7 Rate limits and errors

- [ ] `[agent]` `for i in $(seq 1 25); do curl -s -o /dev/null -w "%{http_code} "
      -X POST $API/api/auth/request -H 'content-type: application/json' -d
      '{"email":"probe@example.com"}'; done` → the first 20 answer `200`/`429`
      (5 per address per hour), then `429` with `code":"rate_limited"`.
- [ ] `[agent]` `curl -s $API/api/cron/reminders` with no secret → `401`.
- [ ] `[agent]` `curl -s -X POST $API/api/vault -d 'not json'` → `400 bad_json`,
      no stack trace, no table name in the message.
- [ ] `[agent]` `curl -sI -X OPTIONS $API/api/vault -H 'Origin: https://evil.example'`
      → no `access-control-allow-origin`. With `https://mtd.name.ng` → the
      header echoed back.

---

## 5. Phase 4 — Code gaps between "built" and "shippable"

These are `[agent]` work in this repository. Each is small, each blocks something.

### 5.1 Account deletion (blocks Play, and the policy already promises it)

- [ ] `[agent]` `DELETE /api/account` in `apps/cloud/app/api/account/route.ts`:
      require session, delete `vaults`, `vault_history`, `reminders`,
      `push_subscriptions`, `sessions`, `magic_links` for the account, write one
      `audit_log` row, clear the cookie, return `{ok:true}`.
- [ ] `[agent]` Call it from Settings → "Delete my account and everything on the
      server", behind a confirm step that names what goes.
- [ ] `[agent]` A public page `site/delete-account.html` — Play requires a
      **web-reachable** deletion route for any app that creates accounts, and
      this app does, optionally. Link it from `/support` and the footer.
- [ ] **Verification:** create an account, store a vault, schedule a reminder,
      delete the account, then look in Supabase: zero rows across all seven
      tables for that address; the session endpoint answers `signedIn:false`.

### 5.2 Expiry and housekeeping

- [ ] `[agent]` Confirm a nightly sweep exists for `magic_links` (used or
      expired) and `sessions` (expired); if not, add it to the cron route so the
      tables do not grow forever.
- [ ] `[agent]` Cap `ciphertext` and history growth (vault history is already a
      five-snapshot ring buffer — prove the prune runs by pushing six versions).

### 5.3 Release metadata

- [ ] `[agent]` `app.json`: `version` `0.1.0` → **`1.0.0`**; `android.versionCode`
      stays `1` (`autoIncrement` in `eas.json` owns it from the first EAS build).
- [ ] `[agent]` Add `CHANGELOG.md` with an `## 1.0.0` section written in the
      product's voice, not "initial release".
- [ ] `[agent]` Add `site/.well-known/security.txt` (contact `support@`,
      expiry, canonical URL) — cheap, and it is what a security researcher looks
      for before writing to a stranger.

### 5.4 Documentation drift (each line is a claim that is now false)

- [ ] `docs/08-launch.md` §0: website "not yet deployed" → **live**; gate "154
      tests" → 175 mobile + 40 server; "Network code in the app: none" → the
      optional client in `src/platform/cloud.ts`.
- [ ] `docs/08-launch.md` §0b: "Project name `mtd`" → `mtd-app`, and the framework
      field is unset (Vercel rejected `"other"`), build/install/output do the work.
- [ ] `docs/11-server.md`: test count `39` → `40`; add the account-deletion route
      to the endpoint list once it exists.
- [ ] `README.md`: the "What exists today" table and the gate description.

---

## 6. Phase 5 — Web release QA

The web build is the product for everyone who will not install an app, and for
every store reviewer who clicks the privacy link first.

- [ ] `[agent]` Lighthouse (mobile, throttled) on `https://mtd.name.ng/` —
      targets: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
      Record the four numbers in `docs/12-roadmap.md` when they pass, so the next
      regression is visible.
- [ ] `[agent]` `npx @axe-core/cli https://mtd.name.ng/` and on `/privacy`,
      `/terms`, `/support`, `/about`, `/404` → zero violations of series A/AA.
- [ ] `[owner]` Keyboard-only pass: Tab from address bar through the whole app —
      focus is always visible, the tab order follows the layout, and Escape
      closes a sheet.
- [ ] `[owner]` Browser zoom 200% and 400% on a 1366-wide laptop: nothing
      clipped, nothing overlapping, no horizontal scroll on the legal pages.
- [ ] `[owner]` iOS Safari and Android Chrome: the app opens, the date sheets are
      usable, the keyboard does not cover Save.
- [ ] `[owner]` Install as an app (Chrome: **Install**; Safari: **Add to Home
      Screen**), then open it in airplane mode → it opens, and a second-visit
      offline load works.
- [ ] `[owner]` Deploy a throwaway change, reload with the network on: the new
      version appears on the next navigation (the worker is network-first for
      navigations) and old caches are dropped.
- [ ] `[agent]` Verify the response headers on `/` and `/sw.js`:
      `curl -sI https://mtd.name.ng/sw.js` → `cache-control: public, max-age=0,
      must-revalidate`; `/_expo/*` → `immutable`; `Content-Security-Policy`
      contains `connect-src 'self' https://api.mtd.name.ng` and nothing else.
- [ ] `[owner]` Cloudflare → **Caching → Configuration**: *Browser Cache TTL* on
      **Respect Existing Headers**. A fixed value there re-introduces a stale
      shell that points at a deleted bundle.
- [ ] `[agent]` Optional, and only if offload ever matters: one Cache Rule —
      eligible for cache, Edge TTL 1 month — matching
      `starts_with(http.request.uri.path, "/_expo/")` or `... "/assets/"`, with a
      Bypass rule for `/`, `/index.html`, `/sw.js`, `/sw-register.js`,
      `/manifest.webmanifest`. The exact table is in `docs/11-server.md`.
- [ ] `[owner]` Link preview: paste `https://mtd.name.ng/` into WhatsApp,
      Telegram, Slack and X → the OG image (`og.png`) and the title render.
- [ ] `[owner]` A typo'd URL (`/calender`) → the app's own 404, not Chrome's.

---

## 7. Phase 6 — Android, the store, and Google's clock

**This phase is the calendar.** Start the 14-day test the day the first internal
build installs, and treat every other phase as running beside it.

### 7.1 Decide the account type before paying

- [ ] `[owner]` **Organization account** (needs a D-U-N-S number, 1–5 business
      days, free to obtain) → the 12-tester rule does not apply.
- [ ] `[owner]` **Personal account** → the rule applies: 12 testers, 14
      continuous days, then an application Google reviews for up to 7 days.
- [ ] `[owner]` Either way: **Google Play Console → $25 one-time → identity
      verification** (government ID + address; can take 48 h, sometimes longer).
      Do this today; it is the other queue nobody can skip.

### 7.2 The build

- [ ] `[agent]` `cd apps/mobile && npx eas init` (binds the project to the EAS
      account, writes `extra.eas.projectId` into `app.json`).
- [ ] `[owner]` `npx eas login` and `npx eas credentials` → **Android →
      production → keystore: generate** (let Google Play App Signing hold the
      upload key after first upload; download and store the `.jks` and its
      passwords in a password manager — losing them means a new package name).
- [ ] `[agent]` `npx eas build --profile production --platform android` → an
      **AAB** (`eas.json` sets `buildType: app-bundle`; `preview` stays APK).
- [ ] `[agent]` `npx eas build --profile preview --platform android` → an APK for
      the internal test and for §7.5.
- [ ] **Verification:** the AAB installs via Play's internal track and launches;
      `versionCode` incremented; the package is `com.markthedate.app`.

### 7.3 The listing, form by form

`docs/09-store-listing.md` has the copy. This phase is the order to paste it in.

- [ ] `[owner]` Play Console → **Create app**: name `Mark The Date`, default
      language English (United Kingdom), *App*, *Free*.
- [ ] `[owner]` **App content → Privacy policy**:
      `https://mtd.name.ng/privacy`.
- [ ] `[owner]` **App content → Data safety**: no data collected, no data shared;
      *is data encrypted in transit* answered for the optional server only; the
      account is optional. The full answer set is in `docs/09` §"Data safety
      form" — answer it from that text, it has been checked against the app.
- [ ] `[owner]` **App content → Content rating** questionnaire (IARC): no user
      content, no ads, no purchases, references a support email → expect *Everyone*.
- [ ] `[owner]` **App content → Target audience**: 13+, not designed for children
      (the policy says so; keep the two consistent).
- [ ] `[owner]` **App content → App access**: this app needs none for the core
      experience; state that reminders are optional and require only an email
      link, and give a working test address if a reviewer needs to see the
      signed-in state.
- [ ] `[owner]` **Store listing** graphics, exactly to spec: icon 512×512,
      feature graphic 1024×500, at least 4 phone screenshots (16:9 or 9:16),
      short description ≤ 80 characters, full description ≤ 4000.
      Screenshots come from a real device build, not a browser.
- [ ] `[owner]` **Countries**: start with Nigeria, United Kingdom, Ireland,
      Canada, United States — expand after the first week.
- [ ] `[agent]` `docs/09` release notes pasted into **What's new**.

### 7.4 The clock

- [ ] `[owner]` **Testing → Closed testing → Create track**, upload the AAB.
- [ ] `[owner]` Add **15–20** testers (not 12: two dropping out costs two weeks),
      by email list or Google Group. Internal-test opt-ins do not count toward
      closed testing — testers must opt out of internal first.
- [ ] `[owner]` Send the opt-in link; confirm each tester has *accepted* in
      **Testers** (an address on a list counts for nothing until they join).
- [ ] `[wait]` **14 consecutive days.**
- [ ] `[owner]` Keep a running log while it runs: build number, what changed, what
      testers reported, what you changed because of it. The application form asks
      exactly this, and reconstructing it on day 15 is miserable.

### 7.5 What the testers must actually do — the device checklist

From `docs/07-android.md` §7 and `docs/08-launch.md` §5, condensed to what a
tester can be handed as instructions:

- [ ] `[device]` Permission is asked only when reminders are switched on, never at
      launch.
- [ ] `[device]` A 09:00 reminder fires; it survives a reboot; it survives a night
      on a charger in Doze.
- [ ] `[device]` Tapping a notification opens the right date — cold start and warm.
- [ ] `[device]` Airplane mode: everything works; no error banner.
- [ ] `[device]` 200% font scale on a 320 pt device: nothing clipped.
- [ ] `[device]` TalkBack through Home → add a date → save → notification.
- [ ] `[device]` Install v1.0.0 over a build with data; the dates are still there.
- [ ] `[device]` Delete a date; the scheduled reminder for it disappears.

### 7.6 Production

- [ ] `[owner]` After 14 days: **Dashboard → Apply for production**, answering the
      four questions from the log.
- [ ] `[wait]` Review, usually ≤ 7 days.
- [ ] `[owner]` Release: **staged rollout 10%** → 48 h → 50% → 100%. Watch the
      Play Console *only*: there is no crash SDK by design, so the console is the
      entire remote signal.
- [ ] `[owner]` Set up **Play Console alerts** (email) for crashes and ANRs.

---

## 8. Phase 7 — Operations, so that being down is noticed before a user says so

- [ ] `[owner]` An uptime monitor (Cloudflare Health Checks, UptimeRobot, or
      Better Stack free) on two URLs, checked every 5 minutes, alerting to your
      email:
      - `https://mtd.name.ng/` expecting 200 and HTML
      - `https://api.mtd.name.ng/api/health` expecting 200 and `"ok":true`
- [ ] `[owner]` Alert routing: uptime → email; Play crash alerts → email. Both
      must reach an inbox that is actually read.
- [ ] `[owner]` Vercel → **Settings → Notifications**: deployment failed and
      domain misconfigured → email.
- [ ] `[owner]` Supabase → **Settings → Billing/Usage alerts**: set a threshold
      before the free plan's pause, and check that the project's backup retention
      is what you assume (Free-tier plans keep less than Pro; if there is no daily
      backup on the plan, the fallback is a weekly `pg_dump`, below).
- [ ] `[agent]` A restore drill written into `docs/11-server.md`, and run once:
      dump the schema and the tables to a file, restore into a scratch Supabase
      project, confirm row counts match. An untested backup is a hope.
- [ ] `[agent]` A rollback recipe, also in `docs/11-server.md`:
      - web: Vercel → Deployments → previous → **Promote** (instant, no rebuild)
      - API: same, then confirm `/api/health`
      - database: restore from the snapshot; state the tolerated data loss in
        minutes, honestly, next to the recipe.
- [ ] `[agent]` Secret rotation, written down: `SESSION_SECRET` (invalidates every
      session — acceptable, they can sign in again with a link),
      `CRON_SECRET` (rotate and update the Supabase `pg_cron` command in the same
      minute), `VAPID` (invalidates every push subscription — do not rotate
      casually), `RESEND_API_KEY` (create new, swap, delete old).
- [ ] `[agent]` An incident note: what "the site is down" looks like from the
      outside (Cloudflare page vs Vercel error vs API 500) and the first three
      commands to run for each.

---

## 9. Phase 8 — Merge, tag, and settle the repo

- [ ] `[agent]` Confirm the gate is green on the branch (`gh run list`).
- [ ] `[owner]` Merge `arena/41006c3e-mtd` → `main` (squash or merge; the history
      is readable either way).
- [ ] `[agent]` After the merge: both projects have `main` as their production
      branch, so the next push to `main` deploys production by itself. Until then,
      production deployments are created deliberately — `docs/11-server.md`
      §"The deployments, as they exist" says how.
- [ ] `[agent]` Protect `main`: require the `check` and `cloud` jobs, no force
      push, no direct pushes.
- [ ] `[agent]` Tag `v1.0.0` on the merge commit; release notes from
      `CHANGELOG.md`.
- [ ] `[owner]` Delete the empty `mtd-site` project (Vercel → project →
      Settings → Delete). Nothing points at it.
- [ ] `[agent]` Prune old deployments so the dashboard stays readable (Hobby
      expires them after a day anyway).
- [ ] `[agent]` Rotate the Supabase database password once, since it has appeared
      in chat and in this repo's session notes, then update `DATABASE_URL` in
      Vercel and redeploy. Do this before the app is public, not after.

---

## 10. Phase 9 — Launch day, and four weeks after

**Day 0**

- [ ] `[owner]` Push the 100% rollout when the uptime monitor is green and the
      API health page is green.
- [ ] `[agent]` Watch for the first hour: Vercel 5xx in the deployment's logs,
      Supabase connections, cron job runs (`select * from cron.job_run_details
      order by start_time desc limit 10`).
- [ ] `[owner]` Post once, somewhere real, with the URL — the site is the pitch.

**Days 1–7**

- [ ] `[owner]` Daily: Play Console (crashes, ANRs, uninstalls, reviews), uptime
      monitor history, the `support@` inbox.
- [ ] `[agent]` Daily: any 429 spikes (abuse), any `reminders.status='failed'`
      rows (a broken channel), any `audit_log` surprises.
- [ ] `[owner]` Answer every review for two weeks, even the one-star ones. With no
      analytics, review text is the only qualitative signal that exists.

**Days 8–30**

- [ ] `[agent]` Weekly cost check: Vercel usage (CDN requests, fast data transfer),
      Supabase (database size, egress), Resend (sends/day vs the free tier).
- [ ] `[agent]` Tighten DMARC to `p=quarantine` once reports are clean.
- [ ] `[owner]` Decide, with evidence, on the next three things — candidates are
      already specified: accounts and sync in the app, the console UI inside the
      app, iOS.

---

## 11. The gate: what "production ready" means here

The product is ready when **all** of these are true. Anything not listed is a
preference.

| # | Gate | Proved by |
|---|---|---|
| 1 | The site serves the app publicly, no login wall | opening it in a browser that has never seen the project |
| 2 | The API answers, with a real database | `https://api.mtd.name.ng/` says `postgres · connected` |
| 3 | A stranger can sign in by email and stay signed in | Phase 3.2 |
| 4 | An encrypted backup round-trips, and looks like noise on the server | Phase 4.3 |
| 5 | A reminder arrives, exactly once, by email and by push | Phase 4.4, 4.5 |
| 6 | The account can be deleted in-app *and* from a public page | Phase 5.1 |
| 7 | Every page and screen passes axe and a keyboard pass | Phase 6 |
| 8 | Offline works on the second visit | `npm run test:web` + a real airplane-mode check |
| 9 | CI is green on `main`, and `main` is protected | `gh run list` |
| 10 | An uptime monitor alerts on both hosts | Phase 7 |
| 11 | A backup has been restored once, on purpose | Phase 7 drill |
| 12 | The app is on Play, past review, on a staged rollout | Play Console |
| 13 | The privacy policy matches the code | `node site/scripts/check.mjs` |
| 14 | Every secret in `docs/11-server.md` is set and rotated once | the health page, read honestly |

---

## 12. Deliberately not in 1.0.0

Decisions, not omissions — each is written up in `docs/02-screens.md` or
`docs/03-build-plan.md`:

- Accounts and sync *inside the app* (the server exists; the app's screens do not).
- iOS. The App Store needs its own pass: `docs/09` §2 has the listing and the
  review notes, and push there needs an installed PWA.
- Shared calendars, widgets, wearables.
- Any analytics or crash SDK. The Play Console, the uptime monitor and the support
  inbox are the entire telemetry budget, and the policy says so.
- Payments. There is nothing to sell.

---

## Appendix A — Every secret, where it comes from, what breaks without it

| Key | Project | Source | If missing |
|---|---|---|---|
| `DATABASE_URL` | `mtd-cloud` | Supabase → Connect → pooler URLs (two hosts, comma-separated, `?sslmode=require`) | the server falls back to SQLite and forgets everything on the next cold start |
| `SESSION_SECRET` | `mtd-cloud` | generated | sessions cannot be signed — every request looks signed out |
| `CRON_SECRET` | `mtd-cloud` + the Supabase `pg_cron` command | generated | `/api/cron/reminders` answers 401, so no email or push reminder ever sends |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `mtd-cloud` | generated (rotating them kills every subscription) | push cannot be signed |
| `VAPID_SUBJECT` | `mtd-cloud` | `mailto:support@mtd.name.ng` | some push services reject the subscription |
| `OWNER_EMAIL` | `mtd-cloud` | the owner's address | nobody can open `/admin` |
| `APP_URL` | `mtd-cloud` | `https://mtd.name.ng` | links in emails point at the deployment URL, which is behind Vercel auth |
| `PUBLIC_API_ORIGIN` / `PUBLIC_API_HOST` | `mtd-cloud` | `https://api.mtd.name.ng` / `api.mtd.name.ng` | the magic link lands on the wrong host and the cookie is not sent |
| `ALLOWED_ORIGINS` | `mtd-cloud` | `https://mtd.name.ng`, the Vercel preview, `http://localhost:8081`, `http://localhost:4173` | the browser app cannot sign in (CORS refuses the credential) |
| `MAIL_FROM` | `mtd-cloud` | `Mark The Date <reminders@mtd.name.ng>` | Resend refuses the send, or it lands in spam |
| `RESEND_API_KEY` | `mtd-cloud` | Resend → API keys | sign-in links are logged instead of sent |
| Cloudflare API token | nowhere yet — only if the purge workflow is ever added | Cloudflare → My Profile → API Tokens | no automated cache purge |

---

## Appendix B — The DNS zone, in full

| Type | Name | Value | Proxy | Purpose |
|---|---|---|---|---|
| CNAME or A | `@` | Vercel (`cname.vercel-dns.com` / `216.198.79.1`) | proxied — works | the app |
| CNAME | `www` | `cname.vercel-dns.com` | DNS only | 301 → `@` |
| CNAME | `api` | `cname.vercel-dns.com` | **DNS only** | the API. Proxied did not work |
| TXT | `_vercel` | as Vercel shows | — | domain ownership |
| CNAME | `resend` | `resend-euw1.forge.rmta.net` | DNS only | return-path / bounces (what Resend issues) |
| CNAME | `send` | `send.forge.rmta.net` | DNS only | SPF, delegated to Resend |
| TXT | `resend._domainkey` | `p=MIGf…` (Resend's key) | — | DKIM for `mtd.name.ng` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:support@mtd.name.ng; pct=100` | — | anti-spoofing; tighten to `quarantine` after two clean weeks |
| MX | `@` | **one** of: Cloudflare Email Routing · Resend receiving | DNS only | so `support@` receives mail — never both |
| TXT | `@` | `v=spf1 include:_spf.mx.cloudflare.net ~all` (if Email Routing) | — | SPF for the inbox, separate from Resend's sending path |

Two SPF records on different names are correct. Two SPF records on the **same**
name are not — if Resend and Email Routing both want `@`, merge the `include:`
terms into one record.

---

## Appendix C — Verified, unverified, and how

| Claim | Status | How it was or will be established |
|---|---|---|
| The app renders at `mtd.name.ng` | **Verified** | fetched the live HTML from outside |
| `/privacy` renders and carries the corrected §10 | **Verified** | fetched it |
| `www` → 301 → apex | **Verified** | fetched `www` and was redirected |
| The deployed CSP allows `api.mtd.name.ng` and nothing else | **Verified** | the deployment's route table |
| Both projects build and deploy | **Verified** | `dpl_Ez9Z35WBbkwMcK1ZftT57TNkfhn6`, `dpl_3e126aAb1z9V4geCqsycWuDA4Qum`, both READY |
| `api.mtd.name.ng` answers | **Verified** | grey-clouded; the status page answers |
| The database is reachable from Vercel | **Verified** | `postgres · connected`, and `/api/auth/session` reads the real `sessions` table |
| The nine tables exist, with the right shapes | **Verified** | `information_schema` lists all nine; column counts 4–11 as designed |
| The sending domain is verified | **Verified** | Resend reports DKIM, both SPF CNAMEs and the domain green |
| A sign-in email actually arrives | **Verified** | one arrived in a Gmail inbox from `reminders@mtd.name.ng`; the SHA-256 of its token matched the `magic_links` row exactly |
| The link signs you in, and only once | **Verified** | first click set `used_at`, created the owner account (`is_owner = 1`) and a 60-day session; a second click answers `400 link_invalid` |
| The console is closed to strangers | **Verified** | `/api/admin/reviews` returns an error body without a session, not data — `requireOwner` guards it |
| The Supabase minute clock runs and delivers on its own | **Verified** | `cron.job` shows `mtd-reminders` at `* * * * *`, and it sent a due reminder at 18:44:00 with nobody calling the endpoint |
| Opening a sheet in a browser no longer kills the app | **Fixed, unverified in a browser** | `Sheet` called `findNodeHandle` from `onShow`; react-native-web's implementation throws, so the error unmounted the tree and every screen with a sheet went blank. The heading is now focused directly on the web (the ref is the element), handled only on native. Typecheck, lint, the build and the offline suite pass; the browser check is yours |
| A reminder arrives once | **Verified** | one due reminder: `sent:1`, then `considered:0` on a second pass; and the concurrent case is now a claim that only one worker can win |
| Push round-trips | **Unknown** | needs Phase 3.5 |
| Anything on a real Android device | **Unknown** | needs Phase 6 |
| Offline on a second visit in a real browser | **Proved in CI only** | `npm run test:web` runs the worker against a fake Cache API |
| Cache behaviour at the Cloudflare edge | **Unknown** | `cf-cache-status` in devtools, once the apex rules exist |

---

## Appendix D — The order to do it in, if you only have one free hour

1. Apply for Play Console and start identity verification (10 minutes; the queue
   runs while you sleep). `[owner]`
2. Grey-cloud `api`. `[owner]` (2 minutes)
3. Create the Resend account and add the domain. `[owner]` (10 minutes)
4. Paste the Resend records into Cloudflare; press Verify. `[owner]` (10 minutes)
5. ~~Create the API key, add `RESEND_API_KEY`, redeploy.~~ **Done.**
6. ~~Send yourself a sign-in link, and open `https://api.mtd.name.ng/`.~~
   **Done** — the link arrived and signed in. What is left is opening
   `https://api.mtd.name.ng/admin` in a browser that holds the cookie. `[owner]`

At the end of that hour the whole server side of the product is either working or
has told you exactly which row of its own status page is red — and Google's clock
is already running.

---

## Appendix E — The flows, state by state

Every screen and endpoint was walked through entry, loading, empty, success,
error and recovery. What is complete, what was fixed and what is still open is
in `docs/13-gaps.md` — read it before adding a feature, and re-read rule 3 when
writing any sentence a user will see.
