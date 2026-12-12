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
| 4 | Onboarding | **Done** | Three steps before the tabs; the permission dialog only on a press |
| 5 | Accounts and sync | Later | Paid, and pointless before retention |
| 6 | Editorial pipeline | Later | One reviewer can carry 48 records; not 5,000 |
| 7 | Web shell | Later | Specified in docs/02 §5, not built |

Two rules govern the order:

1. **Data before decoration.** A screen over an unfinished store is a demo.
2. **One half at a time.** The personal half works end to end before the public
   half gets more surface, because a user who cannot save a date will not read
   about World Water Day.

## 2. What "next" meant, and what shipped

The first run used to start at an empty list with a button, and the product's
whole claim is that it will remember for you. The plan was one screen, three
templates, permission at the moment a reminder is created, and a first date
before the tabs. What shipped (`src/screens/OnboardingScreen.tsx`):

- **three steps, not one**: what it keeps (with two sample rows, no sample
  people), whether it may notify, and where the dates live — in that order,
  because that is the order the questions arise;
- **the permission dialog only on a button press.** It never appears at launch,
  and the refusal path is written out in the same place, with a way into system
  settings;
- **skippable at every step**, and skipping is the same stored flag as finishing
  — one intro, never two;
- **it hands over to the form**, not to an empty list: the last button opens Add
  a date with the anchor empty, so the first thing a new person sees is the
  thing they came to do;
- **templates stay in the form** where they already were, rather than being
  duplicated into the intro as a fourth screen.

Deliberate departure from the plan: the app does not create a date *for* you
before the tabs. Seeding a stranger's calendar with our idea of a first date is
the kind of helpfulness that reads as a data-entry error. `Home` is not empty on
a first run either — it opens on today's observances — so nothing is lost.

Done when: a fresh install reaches the form in three taps, and a refused
permission leaves every date in place with a notice that says so. Both now hold,
and the second is what `MyDatesScreen`'s reminder notice exists for.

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
