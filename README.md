# Mark The Date

**Remember what matters. Celebrate with purpose.**

Mark The Date is a personal and global observance companion. It helps people discover what day it is around the world, remember the personal dates that matter to them, and find a thoughtful way to mark each occasion — a gift, a message, an experience, a kindness, or community service.

The name replaces the earlier working title **Daymark**. Nothing in the product scope, strategy, or architecture changed with the rename; only the name did. See [the rename record](docs/00-name-change.md) for what that touches.

---

## What the product does

| Capability | What it gives the user |
| --- | --- |
| Global observance discovery | Public holidays, religious occasions, cultural celebrations, awareness days, and historical commemorations, with sources and verification status |
| Personal remembrance | Birthdays, anniversaries, milestones, memorials, and custom dates for family, friends, work, church, or community — with advance reminders |
| Practical inspiration | Curated gift, celebration, message, and experience ideas across budget levels, including no-cost options |
| Meaningful action | Accessible kindness, volunteering, and charitable ideas tied to an occasion |

The central promise: a person should always be able to answer three questions.

1. What meaningful occasions are happening today or soon?
2. What important personal occasion should I prepare for?
3. What thoughtful thing could I do about it?

## Delivery posture

- Mobile-first, Android-first validation, architecture that supports iOS.
- React Native, Expo, TypeScript, with a managed backend (Supabase as working candidate).
- Local-first personal data; accounts optional and introduced only for synchronization and recovery after the local product proves value.
- Phased, verified content coverage with visible limitations — never a claim of exhaustive global coverage.
- Curated recommendations before rules-based matching, and rules-based before any AI.
- Free-tier-first validation, with spending gated on evidence.

## Documentation

The plan is the project's source of truth and is maintained as these documents:

1. [Rename record — Daymark → Mark The Date](docs/00-name-change.md) — what the name change touches.
2. [Refined master product plan (v2.0)](docs/01-refined-master-plan.md) — the proposed execution baseline: strategy, scope, architecture, content, roadmap, metrics, risks.
3. [Comprehensive app master plan](docs/02-comprehensive-master-plan.md) — the detailed reference across strategy, requirements, UX, engineering, data, security, business, launch, and operations.
4. [App planning framework](docs/03-app-planning-framework.md) — the reusable 24-area framework, with Mark The Date as the worked example.
5. [Complete screen inventory](docs/04-screen-inventory.md) — every screen and state, phased across MVP, V1, and V2, with the navigation model.
6. [Capability expansion](docs/05-capability-expansion.md) — what else the product could offer, scored and sequenced, with the features and business lines deliberately refused.

## Status

Concept and planning stage. The next actions are, in order: audit the prototype, validate the proposition with users, fix the content standard, prove local-first behaviour on real devices, validate the stack with a small proof of concept, finalize the MVP backlog, build quality controls in from the start, and run a controlled pilot.

## Naming rules

- Written in full as **Mark The Date** — capital M, T, D. Not "Mark the Date", not "MarkTheDate" in prose.
- Short form in UI where space is tight: **MTD**.
- The package, bundle, database, and analytics identifiers derived from the name are listed in the [rename record](docs/00-name-change.md).
