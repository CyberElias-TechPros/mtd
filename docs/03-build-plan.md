# Build plan

What has shipped, what ships next, and the order that keeps the app honest. This
replaces `03` (a generic planning checklist that also claimed "72 checkpoints
across 12 workstreams" while describing 24 areas) and the sequencing parts of
`05`.

---

## 1. Order, and why it is this order

| # | Step | State | Why here |
| --- | --- | --- | --- |
| 1 | Local database + schema | Done | Nothing else can be trusted until a date survives a relaunch |
| 2 | Reminders | Done | The wedge is lead time; without it the app is a list |
| 3 | Content read path | Done | The public half needs a cache, rules and search before screens |
| 4 | Onboarding | **Next** | First run is currently a tab with an empty state, which is not a product |
| 5 | Accounts and sync | Later | Paid, and pointless before retention |
| 6 | Editorial pipeline | Later | One reviewer can carry 48 records; not 5,000 |
| 7 | Web shell | Later | Specified in docs/02 §5, not built |

Two rules govern the order:

1. **Data before decoration.** A screen over an unfinished store is a demo.
2. **One half at a time.** The personal half works end to end before the public
   half gets more surface, because a user who cannot save a date will not read
   about World Water Day.

## 2. What "next" means concretely

Onboarding, because the first run currently starts at an empty list with a
button, and the product's whole claim is that it will remember for you:

- one screen that says what the app does, in the wedge's words;
- three templates (birthday, anniversary, memorial) — no sample people;
- the notification permission asked *at the moment a reminder is created*, not
  on launch, with the refusal path written out;
- a first date created before the user reaches the tabs, so Home is never empty.

Done when: a fresh install reaches Home with one real date and one scheduled
reminder, and a refused permission leaves the date in place.

## 3. The gate every change passes

`npm run check` in `apps/mobile`, mirrored by CI on every push:

```
typecheck (tsc --noEmit, strict + noUncheckedIndexedAccess)
  → lint (eslint --max-warnings=0)
  → format (prettier --check)
  → tests (154, node:test, including the store contract on real SQLite)
  → schema (16 checks against a real SQLite engine)
  → tokens (design/tokens.json must match src/theme/tokens.ts)
  → export (android + web bundles must build)
  → android manifest (9 guarantees, asserted after a real prebuild)
```

A change that lowers any of those numbers needs a reason in the commit message.
The numbers are in the root README and are meant to be updated, not admired.

## 4. Release boundaries

**Now — the wedge, single player.** Personal dates, reminders, the curated
catalogue read path, ideas, export, settings, honest states. No account, no
network, no analytics.

**V1 — accounts and sync.** Household sharing, cloud backup, multi-device. This
is the paid tier; everything before it stays free. It also unlocks the editorial
console's first real input: review history.

**V2 — shared occasions.** Invitations without hosted media (docs/01 §6). Gated
on moderation capacity, which is a staffing decision, not an engineering one.

Nothing in V1 or V2 is designed in detail here on purpose: the shape of the
product after the first metric arrives should be decided by that metric.

## 5. Money, briefly

| Cost | Now | At 10k monthly users |
| --- | ---: | ---: |
| App store fees | $99/yr | $99/yr |
| Hosting (static catalogue + sync) | $0 | ~$40/mo |
| Push/local notifications | $0 (local only) | $0 |
| Editorial review | founder hours | ~2 days/month |
| Analytics | $0 (none) | $0 (still none) |

The product is cheap while it is local-first, and that is a design property, not
an accident: every server feature is also a recurring cost and a breach surface.
The plan only adds one when the metric says it will pay for itself.

## 6. The planning checklist, kept

The 24 areas from the earlier framework are still the checklist to walk before
locking a decision. They are listed here because the walk is useful; the earlier
"72 checkpoints across 12 workstreams" count was invented and is gone.

**Strategy:** 1 vision · 2 problem and value · 3 users · 4 market · 5 business
model · 6 metrics and validation.
**Definition:** 7 features · 8 requirements · 9 journeys · 10 information
architecture · 11 UX and accessibility · 12 content and localisation.
**Engineering:** 13 architecture · 14 data lifecycle · 15 integrations · 16
security and privacy · 17 performance · 18 notifications and offline.
**Delivery:** 19 plan and budget · 20 quality · 21 release management · 22
acquisition · 23 support · 24 analytics and maintenance.

Where each area is answered: 1–6 here and in docs/01, 7–10 in docs/02, 11–12 in
docs/04 and docs/06, 13–18 in docs/05 and docs/06, 19–24 in this file.

## 7. Conditions for building the web shell *out*

The app already runs in a browser (docs/02 §5) — that was never the expensive
part, because it is the same components. What is deferred is the work that only
makes sense once there is an audience for it: the wide layout, and an editorial
console. All three must hold first: the reminder→action metric is measured and
healthy on mobile; accounts exist (a desktop session with the *same* data is the
whole value, and there is no sync without one); and someone other than the
founder runs the editorial review, because a console for one reviewer is a
weekend spent on an audience of one.
