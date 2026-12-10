# Decision record — dual-core: personal remembrance *and* global discovery

**Status:** Decided
**Date:** 2026-12-10
**Supersedes:** the open question in [capability expansion §12.1](05-capability-expansion.md), which recommended personal remembrance leading.

---

## The decision

Mark The Date serves **both halves as equal, first-class cores**:

1. **Global discovery** — what today means in the world: observances, holidays, cultural and religious occasions, awareness days, commemorations.
2. **Personal remembrance** — what today means to you: birthdays, anniversaries, milestones, memorials, and the actions attached to them.

Neither is a funnel to the other. Neither is a marketing surface. Neither is deferred to a later release. A user may arrive for one and never use the other, and the product must still be coherent in both cases.

**What this decision is not:** two apps in one shell, a mode switch, or a tab that exists so the other half has somewhere to live. The two halves must share one spine (§3), or "both" becomes the dilution that kills products in this category.

---

## Why both is defensible

The halves are not adjacent products. They are the same question at two scopes:

| | Global discovery | Personal remembrance |
| --- | --- | --- |
| The question | What does this day mean? | What does this day mean *to me*? |
| The atom | A date with meaning | A date with meaning |
| The source | Verified editorial | The user's own life |
| The value when fresh | Novelty and learning | Preparation and care |
| The value over years | Breadth of coverage | Accumulated history |

Because they share the atom, they share calendars, reminders, detail layouts, and the entire idea and action layer. That reuse is what makes serving both affordable rather than double.

### The portfolio logic

The two halves fail in opposite ways, which is exactly why holding both is stronger than either alone:

- **Discovery alone** is a reference product: used in bursts, forgotten between uses, easily replaced by a search engine. High novelty, weak retention.
- **Remembrance alone** is a utility: high retention among people with many dates to track, but a small addressable audience and almost no organic discovery. It is hard to explain in a store listing and hard to share.
- **Together**, discovery is the acquisition surface — shareable, searchable, culturally interesting, cheap to explain — and remembrance is the retention surface — private, recurring, and increasingly hard to replace.

Acquisition without retention churns. Retention without acquisition never starts. Both, sharing one spine, is the only configuration where each half subsidises the other's weakness.

### When "both" fails

It fails in four recognisable ways, all of which the commitments in §5 are designed to prevent:

1. **Two data models.** Public and personal dates diverge in shape, so detail screens, reminders, and search get built twice and drift.
2. **A mode switch.** The user is asked to choose which product they are using. They will choose once and never revisit.
3. **One half starved.** Usually discovery becomes a static content library nobody maintains, or remembrance stays a three-screen afterthought.
4. **Privacy collapse.** Personal dates leak into "trending" or "people like you" surfaces, which is the single unrecoverable error in this product.

---

## The spine: one occasion model

Both halves resolve to the same client-side concept, an **occasion**: a date with meaning, a description, a scope, and optional actions.

| Attribute | Public occasion | Personal occasion |
| --- | --- | --- |
| Origin | Editorial, verified | User-created |
| Visibility | Public | Private by default |
| Date semantics | Date-only, timed, multi-day, rule-based | Date-only, timed, multi-day, rule-based |
| Recurrence | Rule-based, annually recalculated | User-defined, including one-off |
| Provenance | Source, verification status, last reviewed | Ownership, device, sync state |
| Actions | Ideas, kindness, cultural context | Ideas, gifts, messages, kindness |
| Editing | Editorial workflow | The user, immediately |

**Logical unification, physical separation.** The two share a shape, a detail layout, a reminder engine, and an action layer — but they do not share storage. Public content is served from the backend and cached; personal data lives on the device unless the user explicitly syncs. Unification is a client-model and interface decision, never a reason to put private data in a shared table.

**One rule that follows immediately:** no personal occasion may appear in public search, discovery feeds, recommendations to other users, or analytics. That is enforced by visibility, and tested, not assumed.

---

## What the user sees

### Home is the merge point

Home carries both halves in a fixed structure, so the product's identity is legible in three seconds:

1. **Today in the world** — the leading observance or two for the user's chosen region.
2. **Coming up for you** — the next personal dates, with preparation prompts.
3. **Where they intersect** — a combined row when a personal date falls on an observance ("Ada's birthday falls on Eid this year; the office will be closed").

That third band is the whole thesis in miniature: neither half alone could produce it.

### The rest of the structure

| Surface | Half | Behaviour |
| --- | --- | --- |
| Explore | Public only | Browsable with no account, no personal data, fully shareable |
| My Dates | Private only | Never appears in Explore, search, or share surfaces |
| Calendar | Both | Combined by default, with a toggle and a non-colour visual distinction |
| Ideas and actions | Shared | Attaches to either half; the same engine, different context |
| Search | Public by default | Personal records are searched in My Dates, not globally |

### Onboarding order matters

The order below is deliberate: it earns the first "aha" before asking for anything private.

1. **Country** — one tap, zero effort, and it makes Home immediately useful.
2. **Show real content** — the user sees today's observances before adding any personal data or creating an account.
3. **Invite one personal date** — after the value is visible, with a clear skip. Explains local-only storage at the point of entry.
4. **Offer reminders** — in context, once there is something to be reminded about.

A user who stops after step 2 has a working product. A user who completes step 3 has a product with a reason to return. Neither is forced.

---

## Identity and copy

One sentence, both halves, no "and also" energy:

> **Know what today means — for the world, and for the people you love.**

Tagline remains *Remember what matters. Celebrate with purpose.*

**Store subtitle constraints:** the leading half in a store listing should be chosen by market testing, not by preference — discovery language ("holidays, festivals and awareness days worldwide") and remembrance language ("never forget a birthday") attract measurably different users. Both listings should exist as A/B variants; the product behind them is identical.

---

## Commitments this decision creates

| # | Commitment | Why it exists |
| --- | --- | --- |
| 1 | **Parity rule** — every capability built for one half is explicitly considered for the other, and the decision documented either way | Prevents the drift that turns "both" into "one plus a leftover tab" |
| 2 | **No mode switch** — the user is never asked which product they are using | Mode switches are where dual products go to die |
| 3 | **Both halves ship in Release 1** — if scope must be cut, cut breadth within each half, never one half entirely | A deferred half never returns with equal standing |
| 4 | **Separate storage, shared model** | Privacy cannot depend on discipline; it depends on architecture |
| 5 | **No cross-half ranking** — personal data never influences what public content is promoted, and public content never dictates which personal dates matter | Protects both trust and privacy |
| 6 | **Equal quality bar** — public content is cheaper to seed, but the personal flows get equal design, accessibility, and testing attention | Effort is not 50/50; the quality bar is |
| 7 | **Dual activation is measured** — users who engage both halves compared against single-half users | The hypothesis is that dual users retain better; it must be tested, not assumed |

### The metric to test

**Dual activation:** a user who has (a) opened or searched at least one observance, and (b) added at least one personal date. Compare D30 and D365 retention against single-half users.

If dual users do not retain better, the "both" thesis is wrong in practice even if it reads well on paper — and the response is to concentrate on the stronger half, not to keep both out of loyalty to a plan document. State this now so the decision stays falsifiable.

---

## Consequences for the existing plan

| Document | Change |
| --- | --- |
| [Refined plan §2](01-refined-master-plan.md) | Positioning rewritten as dual-core rather than "a companion that combines" |
| [Refined plan §3](01-refined-master-plan.md) | Initial market approach covers both halves, with the acquisition/retention roles named |
| [Comprehensive plan §2](02-comprehensive-master-plan.md) | Positioning aligned to the same sentence |
| [Comprehensive plan §9](02-comprehensive-master-plan.md) | Tab label aligned to "My Dates"; Home described as the merge point |
| [Screen inventory](04-screen-inventory.md) | Home composition defined; onboarding order fixed; two open questions resolved |
| [Capability expansion §12](05-capability-expansion.md) | Decision 1 marked resolved by this record |

---

## Risks introduced, and what holds them

| Risk | Level | What holds it |
| --- | --- | --- |
| Dilution: two adequate halves instead of one excellent product | High | The spine (§3) and the parity rule; a shared model means shared work, not doubled work |
| Content maintenance starves while personal features grow | High | Discovery is the acquisition surface; staffing it is a launch condition, not an afterthought |
| Personal features starve because content is more visible | Medium-high | Equal quality bar; personal flows are in every release gate |
| Privacy leakage between halves | High | Physically separate storage; visibility enforced in the client model and tested |
| Store listing confuses two audiences | Medium | Two listing variants, one product; measure conversion per variant |
| Team attention splits | Medium | One roadmap, one backlog, both halves in every release; no parallel product lines |

---

## What would make us reverse this

Stated in advance, so the decision can be revisited on evidence rather than mood:

- Dual-activated users show **no retention advantage** after two cohort cycles.
- Discovery content costs more to maintain than the acquisition it produces.
- Personal-feature usage concentrates in a small minority while discovery carries the product.
- The store listing test shows one audience converts so much better that the other is dead weight.

Any of these means concentrating on one half — with the other retained as a supporting surface rather than an equal core. That would be a new decision record, not a quiet drift.
