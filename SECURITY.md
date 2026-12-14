# Security

## Reporting a vulnerability

Open a private security advisory on GitHub ("Security" → "Report a
vulnerability"), or email the maintainer listed on the repository's GitHub
profile. Please do not open a public issue for a vulnerability.

Include what you did, what happened, and what you expected — a reproduction is
worth more than a severity rating. Expect an acknowledgement within a few days.

## Supported versions

The latest released build of the app, and the deployment that serves it. There
is no long-term release branch: a fix ships as the next release, not as a patch
on an old one.

## What is deployed, and therefore what can be attacked

Two Vercel projects and one Supabase database.

| Component | What it is | Attack surface |
|---|---|---|
| `mtd.name.ng` | The app exported to the web, plus five static pages, served from one origin with no third-party requests | The browser, and anything that can inject into it |
| `api.mtd.name.ng` | Next route handlers: sessions, an encrypted vault, reminders, a review console, a cron worker | Every endpoint below |
| Supabase Postgres | Accounts, hashed session and link tokens, ciphertext, reminder times, push subscriptions | Reached only by the API; the connection string is a secret |

There is no native mobile client for the server: the app's Android build is
local-first and makes no network request at all. The web build's optional account
is the only thing that leaves a device, and only after the person turns it on.

## The threat model

| Surface | What we do | What we do not do |
|---|---|---|
| Personal dates | Stored in SQLite (device) or `localStorage` (browser); exported only when asked, as plain text the person can read | No telemetry, no analytics, no third-party SDK, no remote HTML |
| Sessions | Random 32-byte tokens; only their SHA-256 is stored; `HttpOnly`, `SameSite=Lax`, `Secure` in production; 60-day expiry; revocable | No password, so no password database and no reset flow |
| Sign-in links | 32-byte token, 30 minutes, single use, claimed with a conditional update so one link cannot mint two sessions; per-address and per-IP limits | No "remember this link", no link that survives use |
| The vault | AES-256-GCM with a key derived on the client from a passphrase the server never sees; versioned writes claim the version they read | The server cannot read, index or search it; it cannot restore it for you |
| Reminders | A time, a channel and one optional word; the dedupe key is the client's | The date itself, the person, the relationship, the note |
| Email | Resend over HTTPS; unsubscribe links are HMAC-signed and cancel on `POST`, not on link preview | No open tracking pixel, no click tracking |
| Push | VAPID, per-subscription keys, dropped on 404/410 | No user identifier beyond the account row |
| The console | Owner-only, decided by `OWNER_EMAIL` at account creation — never "the first person to sign up" | No public admin route, no shared password |
| The worker | `CRON_SECRET` in an `Authorization` header, compared in constant time | No secret in a query string, no unauthenticated run |
| Accounts | Deletion is a real delete across every table, plus a web page that describes it | No soft delete pretending to be one |

## What we deliberately do not have

Encryption at rest on the device, biometrics, a PIN, and an audit of the app's
own binary. A calendar on a phone is protected by the phone's lock screen, and
adding a second lock to a list of birthdays would be security theatre.

## If you find something

The two failures that matter most to this product are **a reminder delivered
twice** and **a personal date leaving a device without being asked**. A report
about either is worth interrupting a release for.
