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
runs first marks the reminder `sent` and the other finds nothing due.

```sql
-- once, in the Supabase SQL editor
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'mtd-reminders',
  '* * * * *',
  $$
  select net.http_get(
    url := 'https://api.mtd.name.ng/api/cron/reminders?secret=<CRON_SECRET>'
  );
  $$
);
```

`select * from cron.job_run_details order by start_time desc limit 20;` is the
first place to look when a reminder did not arrive.

## The deployments, as they exist

| What | Project | Root | URL |
|---|---|---|---|
| The app and its pages | `mtd-app` | `apps/mobile` | `mtd.name.ng` |
| The API and the console | `mtd-cloud` | `apps/cloud` | `api.mtd.name.ng` |
| The static site, if it is kept | `mtd-site` | `site` | — |

`mtd-app` builds with `node scripts/build-web.mjs` and serves `dist`; `mtd-cloud`
is a Next.js project on the same repository. Both track this branch until the
work lands on `main`, at which point the production branch is `main`.

Three details that are easy to lose an afternoon to:

- **Deployment protection.** Team projects default to SSO protection on every
  deployment *except* those behind a custom domain. That is why the API must be
  reached at `api.mtd.name.ng` and not at its `*.vercel.app` alias: the alias
  answers a bot with a login page, and a cron job cannot click it.
- **The apex is bound to this branch** while the work is on it, so the domain
  follows the branch alias rather than `main`. Re-point it when the branch is
  merged.
- **`mtd-site`** still exists and no longer holds the apex; it is kept as a
  preview of the static pages only, and can be deleted without losing anything.

### DNS, as the account needs it

Hostnames live in Cloudflare for `mtd.name.ng`. Cloudflare's proxy is on for the
apex today; records added for the API should be **DNS only** (grey cloud), which
is what Vercel expects for a subdomain it terminates TLS for.

| Type | Name | Value | Proxy |
|---|---|---|---|
| CNAME | `api` | `cname.vercel-dns.com` | DNS only |
| CNAME | `www` | `cname.vercel-dns.com` | DNS only |
| A / CNAME | `@` | `216.198.79.1` or `cname.vercel-dns.com` | as it is |

Check with `vercel domains inspect api.mtd.name.ng` or the dashboard; the API is
live the moment `misconfigured` turns false.

## Running it

```bash
cd apps/cloud
cp .env.example .env      # fill in DATABASE_URL and SESSION_SECRET at minimum
npm install
npm run migrate
npm run dev               # http://localhost:3000
npm test                  # 39 tests, SQLite, no network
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
