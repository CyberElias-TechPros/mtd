---
name: email-deliverability
description: Send mail that arrives. Use when configuring Resend, changing MAIL_FROM, debugging a sign-in link that never came, setting DNS records, or deciding whether an email problem is code or reputation.
---

# Email deliverability

Mail is the only channel this product has for sign-in. When it fails, the failure
looks like "the login is broken", which sends people to the wrong file.

## Where mail is configured

- `apps/cloud/src/lib/mail.ts` — transport. `mailTransport()` returns `'resend'`
  when `RESEND_API_KEY` is set, else `'log'` (which prints instead of sending —
  useful locally, useless in production).
- `GET /api/health` reports `mail: "resend" | "log"`. Read this first.
- `MAIL_FROM` = `Mark The Date <reminders@mtd.name.ng>`; `APP_URL` decides the
  link's host.

## Debug order (cheapest first)

1. `/api/health` → is the transport `resend`?
2. Did the API return `502 mail_failed`? That means Resend answered non-2xx and
   the body is in the function log.
3. Is the sending domain verified in Resend (`mtd.name.ng`, not just the apex)?
4. DNS: `TXT resend._domainkey` (DKIM), `CNAME resend`, `CNAME send`.
5. Reputation: hundreds of test sends to one address is a deliverability problem.

## The DNS this domain needs

- `TXT _dmarc` — `v=DMARC1; p=none; rua=mailto:support@mtd.name.ng; pct=100`.
  Without it, other receivers guess, and guesses trend to spam.
- **No MX on the apex** if Resend added one: it collides with Cloudflare Email
  Routing and silently stops `support@` receiving.
- Keep `send.` and `resend.` CNAMEs exactly as Resend issues them.

## Verifying that mail works

An endpoint returning 200 proves nothing. This does:

```sql
-- the row must go pending -> sent, once
SELECT id, status, attempts, sent_at, last_error FROM reminders WHERE id = ?;
-- and the worker's own words
SELECT created, status_code, left(content, 200) FROM net._http_response
 ORDER BY created DESC LIMIT 3;
```

Then confirm arrival in a real inbox, from the real `MAIL_FROM`, with the real
subject. If you cannot check the inbox, say so rather than claiming delivery.

## Anti-patterns

- Assuming an empty-looking key means no key: `sensitive` values read back as `""`.
- Changing `MAIL_FROM` to a domain that is not verified — mail silently drops.
- Testing sign-in in production with an address you do not control.
- Sending from a `no-reply@` mailbox when the product promises a human answers.
