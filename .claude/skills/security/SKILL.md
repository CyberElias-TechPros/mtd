---
name: security
description: Threat-model a change, handle credentials and sessions correctly, and never weaken a header to make something work. Use when adding auth, an endpoint, a third-party call, a secret, or any change to CORS, CSP or cookies.
---

# Security

Harmonised from threat-modelling (STRIDE, attack trees), security-requirement
extraction, auth implementation patterns and secrets management. Most of those
assume an enterprise stack; what survives is the method, not the tooling.

## The method (consensus)

1. **Name the asset, then the adversary.** What can be lost: dates (private),
   account email, the vault's contents, the ability to send mail as this domain.
   Adversaries that exist here: a stranger with the URL, a hostile origin, a
   leaked secret, a stolen session cookie.
2. **STRIDE per entry point.** Spoofing (magic link), Tampering (reminder rows),
   Repudiation (audit_log), Information disclosure (vault), Denial of service
   (auth rate limit), Elevation (admin console).
3. **Secrets never enter the repository.** Not in a fixture, not in a doc, not in
   a log line, not in an error body.
4. **Every secret has a type that matches its sensitivity.** A `sensitive` value
   cannot be read back — and therefore cannot be accidentally pasted into chat.
5. **Least privilege per credential.** The cron secret only triggers the worker;
   the session cookie only identifies a person; the vault key never leaves the
   client.

## Where the sources disagree

- **Vault/KMS/Secrets Manager vs platform env vars.** Upstreams assume a secrets
  manager. **Call:** Vercel env vars typed `sensitive`, because a one-person
  product does not need a second system that can be misconfigured; the type is
  the control.
- **JWT sessions vs server-side sessions.** **Call:** opaque session rows in
  Postgres with an httpOnly cookie — revocable, and revocation is the feature.
- **CSP strictness vs convenience.** Some guides suggest `unsafe-inline` for
  speed. **Call:** never. `connect-src 'self' https://api.mtd.name.ng` is the
  privacy claim, enforced. When a beacon breaks, turn the beacon off.

## In this repo — the specific traps

- **Open redirect.** Any `next=` parameter must start with a single `/`. `//evil`
  is a different host. Validated twice (client and `safeNext()` server-side).
- **Magic links.** Random 32-byte token, stored hashed, single use, 30-minute
  expiry, and the same response whether or not the address exists (no enumeration
  oracle).
- **CORS.** `ALLOWED_ORIGINS` with credentials means those origins can act as the
  user. Deleting a stale domain from that list is a security fix, not tidying.
- **Admin.** `/admin` opens only for `OWNER_EMAIL`; the rest see 404, not 403 —
  don't confirm the console exists to strangers.
- **Vault.** PBKDF2 → AES-256-GCM, versioned, conflict-detected; the server can
  not decrypt it, and the copy must keep saying so.

## Checklist

- [ ] Asset, adversary and entry point written down.
- [ ] Input validated; output escaped; no secret in a log.
- [ ] Session/token single-use where it should be, expiring, revocable.
- [ ] No header, origin or permission relaxed to make a thing pass.
- [ ] Failure response does not confirm what exists.
