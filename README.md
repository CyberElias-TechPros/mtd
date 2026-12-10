# Mark The Date

**Remember what matters. Celebrate with purpose.**

**Know what today means — for the world, and for the people you love.**

Mark The Date is built on two equal cores. **Global discovery** tells you what today is around the world: public holidays, religious and cultural occasions, awareness days, and commemorations, each with its sources. **Personal remembrance** keeps the dates that matter to you — birthdays, anniversaries, milestones, memorials — with reminders you control. Both feed one action layer: a gift, a message, an experience, a kindness, or community service.

Neither half is a funnel to the other. They share one occasion model, one calendar, and one set of actions, which is what makes serving both affordable. See [the dual-core decision](docs/06-dual-core-decision.md).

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
   - [Appendix: flat screen list](docs/04a-screen-list.md) — every screen in one list, with phase tags.
6. [Capability expansion](docs/05-capability-expansion.md) — what else the product could offer, scored and sequenced, with the features and business lines deliberately refused.
7. [Dual-core decision](docs/06-dual-core-decision.md) — why both halves are equal, the shared occasion model, and what would make the team reverse it.
8. [Events and social scope](docs/07-events-social-scope.md) — group invitations and RSVP: recommended; public listings: gated to verified hosts; public media: refused for now, with reasons and the minimum defensible version.
9. [Design system foundation](docs/08-design-system.md) — verified colour tokens, type scale, 40 components, and the build order for the first 30 routes. Machine-readable in [`design/tokens.json`](design/tokens.json).
10. [Stitch merge record](docs/09-stitch-merge.md) — both export batches (28 screens) folded into the token system: what was adopted, what was corrected, and what is still missing.
11. [Responsive strategy](docs/10-responsive-strategy.md) — why the mobile app is the product of record, the two-shell contract, breakpoints, and the conditions for building the web shell.
12. [Data model and local storage](docs/11-data-model.md) — the personal-date record, SQLite schema and constraints, migrations, recurrence semantics, and what is still deliberately missing.
13. [Reminders](docs/12-reminders.md) — planning versus scheduling, reconciliation triggers, the permission matrix, and the device checks still to run.
14. [Content, dates, and coverage](docs/13-content-and-coverage.md) — structured date rules (including Easter both ways and lunar honesty), the cache and its freshness, ranked search, and coverage measured against the countries it claims.

## Code

The app lives in [`apps/mobile`](apps/mobile/README.md) — Expo SDK 58, React Native, TypeScript. It ships the design tokens, the core component set, the official mark and icon set, five-tab navigation, the dual-core Home, the system and edge states as live components, **working local persistence** (personal dates in SQLite, recurrence computed from a rule), **scheduled reminders** (local notifications planned from lead times, reconciled on launch, foreground, and every edit), and **a public catalogue with real date rules** (nth-weekday, Easter computus both ways, and lunar dates that report their gap instead of guessing) behind a cache that states its own age.

The brand is drawn from the supplied logo: a vector master at [`design/brand/mark.svg`](design/brand/mark.svg), rendered in-app with `react-native-svg`, and exported to icon, adaptive icon, splash, and favicon by one script. The mark's colours are recorded beside the UI palette, not instead of it — see [the design system](docs/08-design-system.md) §3.

The Stitch export arrived in two batches: 14 phone screens, then 14 web, state, and editorial screens. The theme was identical across all 28. The web shell is specified, not built — see [the responsive strategy](docs/10-responsive-strategy.md).

Tests run without a framework or a device: `npm run check` typechecks, runs 50 unit tests over date rules, search ranking, coverage, store, and reminder planning, and executes the schema against a real SQLite engine. Reminder *delivery* still needs a phone — the checklist is in [docs/12](docs/12-reminders.md) §8. Accounts and backend content are next.

```bash
cd apps/mobile && npm install && npx expo start
npm run check   # typecheck + 50 tests + 16 schema checks
```

## Status

Concept and planning stage. The next actions are, in order: audit the prototype, validate the proposition with users, fix the content standard, prove local-first behaviour on real devices, validate the stack with a small proof of concept, finalize the MVP backlog, build quality controls in from the start, and run a controlled pilot.

## Naming rules

- Written in full as **Mark The Date** — capital M, T, D. Not "Mark the Date", not "MarkTheDate" in prose.
- Short form in UI where space is tight: **MTD**.
- The package, bundle, database, and analytics identifiers derived from the name are listed in the [rename record](docs/00-name-change.md).
