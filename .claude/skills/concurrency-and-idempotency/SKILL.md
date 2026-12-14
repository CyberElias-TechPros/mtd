---
name: concurrency-and-idempotency
description: Make a scheduled job safe to run twice, and a schedule safe to send twice. Use when touching the reminder worker, the cron, cloud reminder sync, retries, or any write that a retry could duplicate.
---

# Concurrency and idempotency

Two machines will run the same code at the same moment. The product's promise is
that a reminder arrives **once**; every design below exists to keep that true.

## Claim before delivering

```sql
UPDATE reminders SET attempts = attempts + 1
 WHERE id = ? AND status = 'pending' AND attempts = ?
```

Zero rows changed means somebody else won the race. That is not an error — it is
the mechanism. Implementation: `apps/cloud/src/lib/worker.ts` (`claimReminder`),
covered by `apps/cloud/test/cron.test.ts`.

Rules that follow from it:

- The claim is the **only** thing that decides delivery. Never check
  `status = 'pending'` in application code and then send.
- Never reset `attempts` to retry "just once more" — a retry loop without a
  ceiling is a mail bomb.
- A failed send must record `last_error` and leave a terminal state; a row that
  can fail forever will.

## Dedupe is not deletion

`createReminder` is idempotent by `dedupeKey`, which stops duplicates and removes
nothing. That produced the append-only bug: a deleted birthday kept its email and
a moved reminder kept both times.

**Any idempotent create needs a matching delete.** The pair is
`reconcileCloudReminders`: GET the held rows, diff with `planCloudReconcile`,
DELETE what no longer belongs, POST what is missing. Only touch rows whose
`dedupeKey` starts with `personal:` — never somebody else's schedule.

## Cron on a serverless host

- Vercel Hobby allows one cron a day, so the minute clock lives in the database:
  `cron.job` → `net.http_post` → `/api/cron/reminders`. Check it with
  `net._http_response`, which stores the response body.
- The worker must be reachable only with `CRON_SECRET`, and must return `401` —
  not an open door — when the secret is absent.
- Idempotency means the job can be triggered manually at any time without
  consequence. If it cannot, the design is wrong.

## Review checklist

- [ ] A second concurrent run cannot send the same reminder twice.
- [ ] A retried request cannot create a second row.
- [ ] Removing a date removes its scheduled send.
- [ ] The failure path is terminal and visible, not a silent loop.
- [ ] The test proves the race, not just the happy path.
