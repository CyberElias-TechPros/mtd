---
name: testing
description: Prove a change works, including the failure states, without trusting a green suite. Use when adding tests, fixing a bug, or deciding what "verified" means before reporting.
---

# Testing

Harmonised from debugging-strategies, parallel-debugging, testing philosophies and
this repo's own habit of testing the worst state rather than the happy one.

## Consensus

1. **A test that cannot fail is not a test.** Before trusting a new one, revert the
   fix and watch it go red. (This is how the `dedupeKey` and `next=` tests earned
   their place.)
2. **Test the boundary, not the mock.** Pure functions get unit tests; the
   interesting integration is the real thing — SQLite with the real schema, a
   service worker harness, a CLI run against recorded fixtures.
3. **Bug fixes start with a failing test.** The claim race, the sheet crash, the
   offline navigation: each has a test that fails without its fix.
4. **Reproduce before theorising.** State the reproduction steps; then form one
   hypothesis at a time and cite evidence (`file:line`, a log line, a query
   result) rather than narrating a theory.
5. **Green is not done.** The suite does not cover: a browser, a device, denied
   permissions, an expired cookie, a worker mid-update. Say which one you checked.

## Where the sources disagree

- **Coverage targets.** Upstreams quote percentages. **Call:** no number; the
  question is "does a test exist that would catch this class of regression". 193
  tests with the right ones beats 400 with the wrong ones.
- **Mocking strategy.** Upstream favours heavy mocks. **Call:** mock only time and
  network boundaries; everything else runs for real.
- **Jest vs runner.** This repo uses `node --test` with TypeScript stripping —
  fast, no config, no transform layer. `npm test` is the only entry point.

## In this repo

- `npm test` — 193 tests across domain, data, content, catalogue, navigation,
  theme, notifications.
- `npm run verify:schema` — runs the real schema against real SQLite (16 checks).
- `npm run test:web` — a service-worker harness: precache, offline navigation,
  cache handover, unreachable subresource.
- `apps/cloud`: 48 tests including the concurrency claim (`test/cron.test.ts`).
- Fixtures live next to the code they describe (`src/catalogue/__fixtures__/`).

## Debugging order that wastes the least time

1. Reproduce deterministically; write the failing test if possible.
2. Read the actual error, in full, before the theory.
3. Narrow with evidence (query the table, read the response body, check the env).
4. Fix the cause; leave the test that would have caught it.
5. If it cannot be verified from here, say so — "tested against fixtures, not the
   live API" is an honest result.

## Checklist

- [ ] The new test fails without the change.
- [ ] The failure state, not just the happy path, is covered.
- [ ] Full suite run (`npm run check`), not just the touched file.
- [ ] Anything unverified is named in the report.
