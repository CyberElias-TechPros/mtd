# The documents, and which one to trust

There are more words here than code, which is a liability unless the reader knows
which document is current. This index is that map. When two documents disagree,
the one listed **authoritative** wins, and the other is a bug to fix.

| Document | Authoritative for | State |
|---|---|---|
| [`../TRACKER.md`](../TRACKER.md) | **What is being done, what is done, and what "production ready" means.** Every task, every gate. | Live — updated by every pull request |
| [`15-audit.md`](15-audit.md) | **What is wrong**, with file paths and severities. The evidence behind every bug ID in the tracker. | Current as of `f6c3996` |
| [`11-server.md`](11-server.md) | The server: schema, endpoints, the clock, secrets, deployment | Current |
| [`06-content-and-coverage.md`](06-content-and-coverage.md) and [`14-catalogue-coverage.md`](14-catalogue-coverage.md) | The catalogue: where dates come from, what is provenanced, what is not covered | Current — 14 holds the measured numbers |
| [`04-design-system.md`](04-design-system.md) | Type, colour, spacing, motion, and the reason for each | Current |
| [`05-data-and-reminders.md`](05-data-and-reminders.md) | The local store, reminder planning, what a reminder may carry | Current |
| [`10-journeys.md`](10-journeys.md) | The seven core journeys, end to end | Current |
| [`../PRIVACY.md`](../PRIVACY.md) | The privacy claims. `site/privacy.html` is generated from the same words and a checker compares them | Current |
| [`17-completeness.md`](17-completeness.md) | What is still missing, in build order, by user story — the plan the tracker implements | Current |
| [`16-discovery.md`](16-discovery.md) | Being found: search, answer engines, the dated catalogue page, and what is deliberately not done | Current |
| [`09-store-listing.md`](09-store-listing.md) | The Play listing copy | Current |
| [`12-roadmap.md`](12-roadmap.md) | — | **Historical.** Superseded by `TRACKER.md`; kept for the reasoning |
| [`13-gaps.md`](13-gaps.md) | — | **Historical.** Superseded by `15-audit.md` |
| [`07-android.md`](07-android.md), [`08-launch.md`](08-launch.md) | — | Part historical: the procedures are current, the counts in them are not |
| [`01-product.md`](01-product.md), [`02-screens.md`](02-screens.md), [`03-build-plan.md`](03-build-plan.md) | — | Historical design record |

## The rule for adding a document

A document earns its place by answering a question the code cannot, and it must
name the code it describes. If a paragraph can be replaced by a script that fails
when the claim stops being true, the script is better: `site/scripts/check.mjs`,
`coverage.mjs` and `tokens:check` all exist because three documents had gone stale
in exactly the places a test could have caught.

**Every number in a document is a claim with an expiry date.** Test counts, country
counts and byte sizes belong in one of three places: a script's output, the
tracker's "where the project stands" table, or nowhere.
