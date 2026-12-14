# 11 · The server

The app is local-first. This document describes the second half: an optional
Next.js service that exists because two things a calendar must do cannot be done
by a page on its own.

1. **Wake up when the tab is closed.** A browser will not run JavaScript for a
   page nobody has open. A reminder that arrives at 08:00 needs something awake.
2. **Survive the device.** A backup you keep only in one browser's storage is a
   backup until the browser is cleared.

Nothing else needed a server, and nothing else got one. The catalogue still
ships in the bundle; the app still works signed-out; the fixed costs of an
account system are only paid by people who ask for one of those two features.

## Where it lives

| | |
|---|---|
| Code | `apps/cloud` — Next.js 15, App Router, TypeScript |
| Deployment | Vercel project `mtd-cloud`, root `apps/cloud`, `https://api.mtd.name.ng` |
| Database | Supabase Postgres (or any Postgres); SQLite for development and for the tests |
| Mail | Resend, over its HTTP API; logged and not sent when no key is configured |
| Push | Web Push with VAPID keys; `web-push` does the RFC 8291 encryption |
| Worker | `/api/cron/reminders`, called every minute by Supabase `pg_cron`; Vercel's own cron is a daily safety net |

`npm run migrate` applies `db/schema.sql`. Every statement is `IF NOT EXISTS`, so
running it twice is the same as running it once, and a deploy step can run it
without a migration ledger.

## What the server knows

This is the whole of it, and it is the reason the policy (app, website and
`PRIVACY.md`) says "by default nothing is collected" rather than "nothing".

| Table | Columns that could identify a person | What is *not* there |
|---|---|---|
| `accounts` | email, `is_owner` | name, phone, address, password |
| `magic_links` | email, a SHA-256 of the token | the token itself |
| `sessions` | a SHA-256 of the session token | the token, an IP, a fingerprint |
| `vaults` | an AES-GCM blob | any readable date — the key never arrives |
| `reminders` | a time, a channel, an optional label | what the date *is*, who it is about |
| `push_subscriptions` | endpoint, `p256dh`, `auth` | anything about the dates |
| `catalogue_reviews` | the public catalogue | anything about a person |
| `audit_log` | account id, action, target | the contents of anything changed |

Two deliberate omissions:

- **No IP storage.** Rate limiting is in memory, per instance, and forgotten. It
  stops a flood; it does not become a log of who visited.
- **No third-party SDK.** No analytics, no error tracker, no feature flags. A
  server that stores almost nothing should not ship four libraries that store
  more than it does.

## The vault

The client encrypts; the server stores. PBKDF2-SHA256 over a passphrase the
person chooses, then AES-256-GCM, then base64 — and only that base64 is sent.

The server's whole contribution is `version`: a client says which version it
started from, and a mismatch is a `409` carrying the server's copy, so two
devices produce a conflict someone can resolve instead of one silently eating the
other's afternoon. The last five snapshots are kept, encrypted the same way,
because a mistake deserves an undo.

What this buys, honestly: a database dump is worthless. What it costs: a
forgotten passphrase is a lost backup — there is no reset, because a reset would
mean we could decrypt it.

## Reminders

`POST /api/reminders` takes `{ channel, fireAt, label?, dedupeKey? }`. There is
no field for a date, a name or an occasion; `label` is free text a person typed
into a notification they asked for, capped at 120 characters, nullable.

- **Push** goes to every live subscription on the account. A `404/410` means the
  browser threw the subscription away, so the row is deleted rather than retried
  forever.
- **Email** goes through Resend with an unsubscribe link signed by
  `SESSION_SECRET`, so it works without signing in and cannot be forged.
- **Three strikes.** A failure increments `attempts`; at three the row moves to
  `failed` and stops being retried. One dead browser does not stop the email
  sitting next to it in the queue.
- **Idempotent.** `dedupeKey` makes a re-sent schedule a no-op, and the worker
  marks a reminder `sent` in the same request that delivers it, so a duplicate
  cron tick finds nothing to do.

## The review console

`/admin` is a page, not an app screen: reviewing a catalogue is a desk job.
Sign-in is the same emailed link; the session is an httpOnly cookie; only
`OWNER_EMAIL` gets in (`is_owner` in the database, set from configuration rather
than "whoever signed up first", which is a race, not a policy).

The queue is `catalogue_reviews`, uploaded from the app's own content file by a
release step, so there is one catalogue and not two. Every change is written to
`audit_log` with who did it and when.

## The clock, and the plan it runs on

Vercel's Hobby plan allows one cron run a day, which is not a reminder service.
The minute-by-minute clock therefore lives where the data does: `pg_cron` in
Supabase calls the endpoint with `pg_net`, every minute, with the `CRON_SECRET`.
The entry in `vercel.json` stays as a daily safety net for a week when the
database-side scheduler is broken — a reminder that arrives a few hours late is
better than one that never arrives.

The endpoint is idempotent, so the two clocks overlapping is harmless: whichever
runs first marks the reminder `sent` and the other finds nothing due. That
sentence used to be true only for two passes *one after the other*. Two passes
arriving in the same second both read the same `pending` row and both send, so
the claim is now a single conditional statement:

```sql
UPDATE reminders SET attempts = attempts + 1
 WHERE id = ? AND status = 'pending' AND attempts = ?
```

The `attempts = ?` is the value the worker read, so only one racer can match it,
and `run()` reports the row count that decides who won — one changed row means
one email. Marking sent and marking failed then record the outcome without
counting the attempt again. The attempt is spent at claim time on purpose: a
worker killed mid-send has used one of its three strikes rather than being
retried for ever. `apps/cloud/test/cron.test.ts` holds the interleaving —
"gives one reminder to exactly one of two workers that both found it" — because
this is the kind of bug that reappears when someone tidies the WHERE clause.

The schedule itself lives in the repository as **`apps/cloud/db/cron.sql`** — the
one canonical copy, with the secret as a `<CRON_SECRET>` placeholder — because a
schedule that exists only in a dashboard is lost with the next restored database
and nobody notices for a week. Run it once, in the Supabase SQL editor or with
`psql "$DATABASE_URL" -f apps/cloud/db/cron.sql`, after pasting the real secret:

```sql
select cron.unschedule('mtd-reminders')
 where exists (select 1 from cron.job where jobname = 'mtd-reminders');

select cron.schedule(
  'mtd-reminders',
  '* * * * *',
  $job$
  select net.http_post(
    url := 'https://api.mtd.name.ng/api/cron/reminders',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'authorization', 'Bearer <CRON_SECRET>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $job$
);
```

The secret travels in an `Authorization` header, never in the query string: a URL
ends up in an access log, a proxy's cache key and a `Referer`, and a reminder
clock's secret is worth more than the convenience. The worker answers 403 to a
request without it, and the answer is recorded in `net._http_response`:

```sql
select status_code, content, created from net._http_response order by created desc limit 10;
select * from cron.job_run_details order by start_time desc limit 20;
```

A 403 means the secret in the database and the one in the Vercel project have
drifted. No row at all means `pg_net` is missing or the database cannot reach the
internet.

## The deployments, as they exist

| What | Project | Root | URL |
|---|---|---|---|
| The app and its pages | `mtd-app` | `apps/mobile` | `mtd.name.ng` |
| The API and the console | `mtd-cloud` | `apps/cloud` | `api.mtd.name.ng` |
| The static site, if it is kept | `mtd-site` | `site` | — |

`mtd-app` builds with `node scripts/build-web.mjs` and serves `dist`; `mtd-cloud`
is a Next.js project on the same repository. Both track this branch until the
work lands on `main`, at which point the production branch is `main`.

Four details that are easy to lose an afternoon to:

- **Deployment protection.** Projects default to Vercel Authentication on preview
  deployments. Two consequences: the `*.vercel.app` aliases answer with a login
  page (which is fine and even useful — a cron job cannot click it, so it must
  use the custom domain), and **a custom domain bound to a git branch is a login
  wall**, because a branch-bound domain serves a preview. That was observed: with
  `mtd.name.ng` bound to `arena/…`, every visitor got `vercel.com/login`.
- **So domains are not branch-bound.** The apex and `api` each point at their
  project's *production* deployment. Until the work is merged, a production
  deployment is created deliberately:

  ```bash
  # after a push has produced a preview, promote the same commit explicitly
  # POST /v13/deployments  { name, project, target: "production", gitSource: {…} }
  ```

  After the merge, pushes to `main` do this on their own and nothing below is
  needed.
- **Removing the apex needs `www` first.** Vercel refuses to detach a domain
  while another domain redirects to it: remove `www`, then the apex, then add
  both back.
- **`mtd-site`** still exists and no longer holds the apex; it is kept as a
  preview of the static pages only, and can be deleted without losing anything.

### DNS, as the account needs it

Hostnames live in Cloudflare for `mtd.name.ng`. The apex is proxied and works
through the proxy; **the `api` record must be DNS only (grey cloud)**, and it did
not work orange. Evidence, for whoever meets it again: Vercel reported
`misconfigured: false` and `verified: true` for `api.mtd.name.ng` while every
request to it failed at the edge, through the same Cloudflare zone and settings
that served the apex from Vercel without complaint. Suspicion is the zone's
certificate coverage for the subdomain under `Full (strict)`, but the point is
symmetric: with no cacheable response and an IP-based rate limiter to preserve
(see below), there was never a reason to proxy it.

| Type | Name | Value | Proxy |
|---|---|---|---|
| CNAME | `api` | `cname.vercel-dns.com` | **DNS only** |
| CNAME | `www` | `cname.vercel-dns.com` | DNS only |
| A / CNAME | `@` | `216.198.79.1` or `cname.vercel-dns.com` | proxied (works) |

Check with `vercel domains inspect api.mtd.name.ng` or the dashboard; the API is
live the moment `misconfigured` turns false. `https://api.mtd.name.ng/` is the
page that answers with the database, mail and push status in words.

**As it stands:** grey-clouded, answering, and all four rows green —
`postgres · connected` from `eu-west-2`, `Mail · Resend`, `Push · VAPID keys
present`, `Worker · secret set`. Mail is no longer a claim about configuration:
a sign-in link arrived in a real inbox from `reminders@mtd.name.ng`, and opening
it produced owner account, session, and cookie.

### What one sign-in proves

The link is the cheapest end-to-end test the product has, because it crosses
every boundary at once: Resend accepts the message, DKIM survives Gmail, the
token reaches a URL on a different host from the app, and the database records
what happened. The four things to look at afterwards, in Supabase → SQL editor:

```sql
select email, used_at, expires_at from magic_links order by created_at desc limit 3;
select email, is_owner, created_at from accounts order by created_at desc limit 3;
select created_at, expires_at, revoked_at from sessions order by created_at desc limit 3;
```

A good sign-in looks like: `used_at` set to the second the link was clicked and
not before; one `accounts` row whose `is_owner` is 1 because `OWNER_EMAIL`
matched, not because it was first; one `sessions` row expiring sixty days later
with a user agent on it. Then click the same link again — the answer must be
`400 link_invalid`, because `consumeMagicLink` claims the row with
`UPDATE … WHERE used_at IS NULL` and reads the timestamp back before it trusts
the win. If a second click signs anyone in, the whole model is broken and the
`used_at` column will show it.

Two traps in testing this. The callback is a `303`, so a client that follows
redirects shows you the app's landing page rather than the response — the
evidence is in the database, not in what the browser renders. And a fetch tool
that caches will happily serve the first `303` again; add a junk query parameter
(`&n=1`) to be sure the endpoint was actually hit, or a green result proves
nothing.

The cookie is host-only on `api.mtd.name.ng`, `HttpOnly`, `SameSite=Lax`,
`Secure`. Because `mtd.name.ng` and `api.mtd.name.ng` share a registrable
domain, that is *same-site* — the app's `credentials: 'include'` calls carry it
without `SameSite=None`, and no page script can read it.

### The connection string, and the one parameter that breaks it

Paste what Supabase prints, `?sslmode=require` and all, because the code strips
it — `withoutSslMode()` in `src/lib/db.ts`. The reason is worth knowing before it
costs an afternoon again: `pg` merges a parsed connection string *over* the object
it is handed, so that parameter replaces the `ssl` option this repository sets
deliberately, and since pg 8.16 `require` means "verify the certificate chain".
Supabase's pooler presents a chain the Node runtime cannot complete, so every
query fails with `SELF_SIGNED_CERT_IN_CHAIN` on a deployment whose configuration
looks entirely correct.

When the status page says `Database unreachable`, read the reason instead of
guessing:

```
https://api.mtd.name.ng/?diagnose=<CRON_SECRET>
```

It prints the hosts that were tried, the driver's error code, and the driver's own
sentence. `28P01` is a wrong password, `ENOTFOUND` a wrong host, `ECONNREFUSED` a
wrong port, `SELF_SIGNED_CERT_IN_CHAIN` the parameter above. Without the secret in
the URL the page says only `unreachable · <code>`, which is enough to tell a
stranger nothing they can use.

## A CDN in front of a CDN

Cloudflare already sits in front of the apex, so the question that keeps arriving
is whether to push more of the product through it — orange-cloud the API, cache
pages for a day, move the images to R2. The answer differs per hostname, and the
reasons are specific to this deployment rather than general.

**`api.mtd.name.ng` stays grey.** Three reasons, in order of how much they cost
when ignored:

1. **There is nothing to cache.** Every API response is `cache-control: no-store`
   (`src/lib/http.ts`): sessions, vault rows, the console. A CDN in front of it
   would forward every byte and add nothing but a hop.
2. **It would quietly break the rate limiter.** Vercel overwrites
   `x-forwarded-for` with the address that connected to it and refuses to forward
   an outside value. Behind the proxy that address is a Cloudflare edge, so every
   visitor behind that edge shares one bucket — the sign-in limit becomes one
   20-per-hour budget for a whole city. `cf-connecting-ip` looks like the fix and
   is not: on Hobby the origin is also reachable directly, so anyone can send
   that header and mint a fresh bucket per request. `clientIp()` in
   `src/lib/http.ts` is where this is written down; the per-address limit in the
   database is what actually bounds magic-link abuse.
3. **Certificates and verification are simpler without it.** Vercel can see a
   CNAME when nobody is in the middle. Behind the proxy the dashboard can report
   `misconfigured` on a domain that is serving perfectly, which is a bad thing to
   debug on a bad night.

If the API is ever actually abused, the order to reach for is: Vercel's own
firewall (mitigated traffic is not counted towards Hobby transfer), then the
per-address limits, then — last — orange-cloud the API and disable Bot Fight
Mode, which challenges `fetch()` and the crawlers that render link previews.

**`mtd.name.ng` is already orange-cloud, and that is safe here** for one
structural reason: that host has no server. It serves files to everybody
identically, sets no cookie, and holds no API, so there is no rule about
`session` or `rsc` to get wrong. The export is content-hashed.

If its cache is ever tuned, this is the rule set that fits:

| Rule | Match | Setting |
|---|---|---|
| Assets | `starts_with(http.request.uri.path, "/_expo/") or starts_with(http.request.uri.path, "/assets/")` | Eligible, Edge TTL 1 month, Browser TTL 1 year |
| Shell and worker | `http.request.uri.path in {"/" "/index.html" "/sw.js" "/sw-register.js" "/manifest.webmanifest"}` | Bypass cache |
| Pages | anything ending `.html` | standard (Cloudflare does not cache HTML by default) |

One setting behind all of that: **Caching → Browser Cache TTL** must stay on
*Respect Existing Headers*. A fixed figure there overrides the shell's
`max-age=0` and re-introduces the stale shell by a different route.

Why bypass the shell rather than cache it for a day: this is a single-page app
whose bundle names are hashes. A cached `index.html` pointing at the previous
deploy's bundle is a blank page, and the service worker already makes navigations
network-first (`apps/mobile/web/sw.js`) for exactly that reason. Caching the
assets is the whole win, and it is small, because they already carry
`immutable` in the browser and are precached by the worker.

What not to switch on, and what it would break: **Rocket Loader** (rewrites
scripts; the CSP refuses it and React breaks), **Email Address Obfuscation** and
**Web Analytics** (both inject a third-party script, which the CSP blocks and
`PRIVACY.md` promises does not exist — the policy would have to change first;
the symptom in the console is a refusal to load
`static.cloudflareinsights.com/beacon.min.js`, and it means Web Analytics is on
for the zone. Turn it off rather than loosening `script-src`: the block is the
policy working, not a bug),
**Bot Fight Mode** (challenges `fetch()` and link-preview crawlers), and
**R2 for media** (there is nothing to move: `dist/` is 3.2 MB, the largest file
is a 1.2 MB bundle, and cross-origin assets would break the worker's precache and
`img-src 'self'`).

The generic Cloudflare-on-Vercel checklist, mapped onto this repo:

| Common advice | Here |
|---|---|
| Cache pages, Edge TTL 1 day | No — stale shell pointing at a deleted bundle |
| Cache `/_next/static/` | `/_expo/` and `/assets/` |
| Bypass `/api/`, `/.well-known/`, `rsc` header, session cookie | The apex has no `/api/`, no RSC, and the session cookie is scoped to `api.mtd.name.ng` — the rules would be empty |
| `images: { unoptimized: true }`, move media to R2 | No `next/image` anywhere in the product, and nothing big enough to move |
| Swap Vercel Analytics for Cloudflare Web Analytics | Neither exists; that is the promise, not an oversight |
| `prefetch={false}` on link-heavy pages | No Next.js `Link` in the app and no prefetching to suppress |
| Host it on Workers instead | The static half could move to Cloudflare Pages for free later; the API cannot (Next route handlers, `pg`, cron). Two vendors for one product is a cost at this size |

Whether any of it is worth doing comes down to numbers. Hobby includes 100 GB of
Fast Data Transfer and a million CDN requests a month. A first visit costs about
3.2 MB; a repeat visit costs roughly nothing, because the assets are immutable
and the worker serves them offline. That is on the order of thirty thousand new
visitors a month before the allowance is interesting — at which point the honest
answer is a paid plan, not a proxy.

Note also that Hobby is for personal, non-commercial use. Nothing about a CDN
changes that.

## Running it

```bash
cd apps/cloud
cp .env.example .env      # fill in DATABASE_URL and SESSION_SECRET at minimum
npm install
npm run migrate
npm run dev               # http://localhost:3000
npm test                  # 56 tests, SQLite, no network
```

Without `DATABASE_URL` the server uses SQLite at `MTD_DB_PATH` (default
`:memory:`), which is a development convenience and nothing else: one process,
one disk, no backups.

## What only the owner can supply

Everything below is a secret or a decision, and none of it can be generated by a
build:

| Thing | Where | Why it cannot be automated |
|---|---|---|
| `RESEND_API_KEY` | Resend → API keys → Vercel env | An account only the owner can create. Until it is set, sign-in emails are logged and not sent. |
| A verified sending domain | Resend → Domains | `mtd.name.ng` must be verified in Resend (SPF + DKIM records) or mail from `reminders@mtd.name.ng` is refused. |
| `OWNER_EMAIL` | Vercel env | Set to the Vercel account's address; change it if the console should open for a different inbox. |
| DNS for `api.` | Cloudflare | The record is above. |
| VAPID keys | Already generated and set | Rotating them invalidates every existing push subscription; that is the only cost. |

## What is deliberately absent

- **No sign-in for the app itself.** The app works, entirely, signed out. An
  account is only ever created by someone turning on reminders or a backup.
- **No plaintext sync.** Not a limitation of effort: a server that can read your
  dates is a server that can be asked for them.
- **No IP log, no device graph, no "last seen from" map.** None of it is needed
  to deliver a reminder.
- **No data sales, no ad tech, no "partners".** There is nothing to sell and
  nobody to sell it to.
