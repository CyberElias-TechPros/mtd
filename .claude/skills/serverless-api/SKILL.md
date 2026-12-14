---
name: serverless-api
description: Design route handlers on Vercel that fail honestly, validate everything, and stay safe under retries. Use when adding or changing anything in apps/cloud/app/api, or when a response shape or status code is in question.
---

# Serverless API

Harmonised from API design principles, Node backend patterns, Next.js App Router
patterns and auth implementation patterns, then narrowed to a serverless host
where every request may be a cold start and every client may retry.

## Consensus

1. **Validate at the edge of the handler.** Parse and check the body, refuse with
   a specific code. Never let a `TypeError` become a 500 — a 500 tells the client
   "retry", and retrying a malformed request is pointless.
2. **Status codes carry meaning.** 400 wrong request, 401 not signed in, 403
   signed in but not allowed, 404 absent, 409 conflict, 413 too large, 429 too
   fast, 502 upstream failed. This repo's `HttpError` + `route()` wrapper exists to
   make that consistent, and `CloudError` carries `status` to the client so the UI
   can distinguish "wrong" from "down".
3. **Rate limit by identity, not just IP.** Requests are cheap to forge; limits
   belong on the thing being protected (`rateLimit('auth:ip:…')` here).
4. **No secrets in code; no logs of secrets.** Log the shape of a failure, never
   the token.
5. **Every response is explicit about success.** `{ ok: true, … }` or an error
   body with a code — never an empty 200 that the client must interpret.

## Where the sources disagree

- **Framework ceremony.** Upstreams assume Express/Fastify with middleware
  stacks. **Call:** this is Next.js route handlers with a tiny `route()`
  wrapper — no global middleware, no framework beyond the platform.
- **Pagination everywhere.** API design guides say "always paginate". **Call:**
  paginate where a collection can grow (`reminders`, future `catalogue`), not
  where it is bounded by design (`/api/health`).
- **GraphQL vs REST.** Never in doubt here: REST, because the client is offline-
  first and a schema-driven query layer buys nothing when there are nine routes.

## In this repo

- `src/lib/http.ts` — `route()`, `readJson()` with a hard byte cap, `HttpError`,
  `rateLimit`, `clientIp`, `preflight`.
- `src/lib/origins.ts` — the CORS allow-list. A credentialed origin is a trust
  decision: when a domain is no longer ours, remove it (`ALLOWED_ORIGINS`).
- `GET /api/health` is the diagnostics surface: database, mail transport, push,
  and — behind `CRON_SECRET` — the reason a database is unreachable.
- Cold starts: no in-memory caches across requests; state lives in Postgres.

## Checklist

- [ ] Body validated, size capped, refusal has a code.
- [ ] Auth checked before work, authorisation checked before data.
- [ ] Status code is the true one (not 500 for a client mistake).
- [ ] Retry-safe: a repeated call cannot duplicate a row or an email.
- [ ] Nothing secret appears in a log line or an error response.
