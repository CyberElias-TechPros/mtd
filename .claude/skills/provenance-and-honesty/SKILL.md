---
name: provenance-and-honesty
description: Read the copy against the code before calling anything done. Use when writing or changing user-facing text, adding content records, reviewing a diff, or claiming a feature works in a summary to the owner.
---

# Provenance and honesty

Four of the six fixes in `docs/13-gaps.md` were not missing features. The screens
rendered, nothing threw, and a sentence said something the code did not do:
"every reminder held for you was deleted", "delete all dates" that could not
delete, "for testing this build" in a shipped app.

**A test suite catches a broken function. Only reading the label next to it
catches a broken promise.**

## Before shipping any sentence a user can read

1. Find the code path the sentence describes. If you cannot point at it, delete
   the sentence.
2. Ask what happens in the failure state: network down, permission denied,
   database locked, cookie expired, link reused. If the copy claims success there,
   it is a lie.
3. Prefer the smaller true claim. `review: 'provisional'` on a record nobody read
   is worth more than a confident date that is wrong.

## Provenance in this repo

- Every record cites a `sources[].url` that a person can open. A record without
  one is a rumour.
- `review: 'reviewed'` means **a person opened the source**. A script may never
  set it; imports land as `provisional`.
- Imported records say they were imported, with the dataset and retrieval date
  (`src/content/catalogue.generated.ts` is generated — never hand-edited).
- Curated records win over imports. An import may add a day; it may not change
  one somebody read.

## What "I verified it" must mean

| Not verification | Verification |
|---|---|
| the endpoint returned 200 | the row went `pending → sent` and the mail arrived |
| the env var exists | the worker kept returning 200 after the redeploy |
| the test passes | the test would fail if you reverted the fix |
| the dashboard shows a value | the running system uses it |

**A masked value is not a missing value.** A `sensitive` variable reads back as
`""` through APIs and dashboards. `RESEND_API_KEY` was recorded as missing on
exactly that mistake, and the register had to be corrected.

## Reporting to the owner

State what was proven and how, then what was **not** — in the same message, not
in a footnote. "No real import has run; this sandbox reaches only GitHub" is worth
more than a green checkmark. Never claim browser or device verification that did
not happen.
