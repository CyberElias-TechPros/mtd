---
name: database
description: Change the Postgres schema, queries and pools without breaking the promise that a reminder arrives once. Use when writing SQL, adding a table or index, touching the claim, or debugging a query that times out.
---

# Database

Harmonised from Postgres table design, SQL optimisation and database-migration
skills, filtered through one rule this app cannot bend: **the database is the
place where a reminder is guaranteed to be delivered once.**

## Consensus

1. **`snake_case`, unquoted, plural tables.** Unquoted identifiers fold to lower
   case; mixing case buys a lifetime of quoting bugs.
2. **Constraints are documentation the database enforces.** `NOT NULL`,
   `UNIQUE`, `CHECK`, and foreign keys with deliberate `ON DELETE`. A rule that
   only exists in application code is a rule that will be violated by the next
   script.
3. **Text for civil dates.** This schema stores `YYYY-MM-DD` as `text` on purpose:
   a `date` type invites a timezone that a birthday does not have.
4. **Index what you filter and sort by, and nothing else.** Every index is a write
   cost. `reminders (status, fire_at)` exists because the worker's claim filters
   on exactly those two.
5. **Migrations are additive and reversible.** Add column → backfill → switch
   reads → drop old, in separate deploys. Never a destructive change in the same
   release as the code that depends on it.
6. **Connection pooling is a correctness feature.** Serverless means many short
   connections; a pooler is not an optimisation.

## Where the sources disagree

- **Surrogate UUIDs vs identity.** Upstream defaults to `BIGINT IDENTITY` or
  `uuidv7()`. **Call:** opaque `text` ids generated in application code, because
  ids are exported to a client and pasted into backup files — sequential ids leak
  volume and collide on restore.
- **ORM vs SQL.** Upstreams discuss ORMs. **Call:** raw SQL through a thin `Db`
  interface (`get`/`run`), because the one query that must be exactly right —
  the claim — is a conditional `UPDATE`, and ORMs hide row counts.
- **Migrations tooling.** No migration framework here; the schema is verified by a
  harness that builds it in SQLite (`npm run verify:schema`, 16 checks).

## In this repo

- The durable claim, which must not be rewritten casually:
  `UPDATE reminders SET attempts = attempts + 1 WHERE id = ? AND status = 'pending' AND attempts = ?`
  Zero rows changed means somebody else won — that is the mechanism.
- Nine tables; `catalogue_reviews` and `audit_log` still hold zero rows, which is
  a fact worth knowing before trusting them.
- The worker's schedule lives *in* the database (`cron.job` → `net.http_post`),
  and its results are queryable in `net._http_response`.

## Checklist

- [ ] Change is additive; a rollback exists.
- [ ] New filter/sort has an index, and the index has a reason.
- [ ] Constraints encode the rule, not a comment.
- [ ] The claim still returns a row count and is still conditional.
- [ ] `npm run verify:schema` passes; a test covers the new query.
