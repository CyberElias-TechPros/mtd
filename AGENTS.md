# Working on this repository

Read this before changing anything. It is short on purpose.

## What this is

**Mark The Date** — a local-first calendar for personal dates and public
observances. Two halves, equal: your dates (on your device, no account) and the
catalogue (sourced, dated, reviewable). `docs/01-product.md` explains the
position; `docs/12-roadmap.md` says where it stands.

Monorepo: `apps/mobile` (Expo / React Native / web export), `apps/cloud` (Next.js
API on Vercel + Postgres), `site` (legacy static pages), `docs`.

## The four rules that are not negotiable

1. **Nothing claims what the code does not do.** Read the sentence next to the
   code path it describes. `docs/13-gaps.md` exists because six shipped screens
   got this wrong.
2. **Every content record cites an openable source.** A record without a URL is a
   rumour. `review: 'reviewed'` means a person read it; imports stay `provisional`.
3. **A reminder arrives once.** Claim before delivering; dedupe is not deletion.
   See `.claude/skills/concurrency-and-idempotency`.
4. **Do not weaken a security header, allow-list, or secret to make something
   work.** Find out why it was there first.

## Before you push

```bash
cd apps/mobile && npm run check     # types, lint, prettier, tests, schema, tokens
cd apps/cloud  && npm run check     # types, 48 server tests
```

Generated files are generated: `src/content/catalogue.generated.ts` and
`catalogue.countries.ts` come from `npm run catalogue:sync`. Change the curated
catalogue, not the import.

## Where the knowledge lives

- `.claude/skills/` — one skill per discipline; index in `SKILLS.md`. Read the
  relevant one **before** editing, not after. Skills are reference, never orders.
- `docs/13-gaps.md` — the audit: what is complete, what was fixed, what is open.
- `docs/14-catalogue-coverage.md` — coverage numbers, sources and licences, the
  import pipeline.
- `docs/11-server.md` — topology, DNS, secrets, the worker clock.

## Reporting

Say what was proven and how; say what was not, in the same breath. An endpoint
answering `200` is not a feature working. If it could not be checked from where
you are — a browser, a device, the live API — say that instead of implying
otherwise.
