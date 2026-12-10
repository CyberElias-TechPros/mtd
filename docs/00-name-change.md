# Rename record — Daymark → Mark The Date

**Status:** Applied
**Scope:** Product name only. Strategy, scope, architecture, roadmap, and risks are unchanged.

## Decision

The product's name is **Mark The Date**. Every earlier reference to *Daymark* now reads *Mark The Date*.

| Field | Value |
| --- | --- |
| Product name | Mark The Date |
| Tagline | Remember what matters. Celebrate with purpose. |
| Short form | MTD |
| Repository | `mtd` (unchanged) |
| Former working title | Daymark (retired) |

## Writing rules

- Use **Mark The Date** in prose and headings, with capitals on all three significant words.
- Use **MTD** only where space is constrained — tab labels, app icon context, compact badges — never as the primary name in a store listing.
- Avoid "the Mark The Date app" as a default phrasing; "Mark The Date" already reads as the product.
- The possessive is *Mark The Date's*.
- Do not abbreviate to "Mark" or "Date" in UI copy; both read as ordinary words.

## Identifiers derived from the name

Proposed technical identifiers. Confirm each before first release, and treat them as expensive to change once published.

| Layer | Proposed value | Notes |
| --- | --- | --- |
| Repo / project slug | `mtd` | Already in use; safe to keep. |
| npm package | `mark-the-date` or `@mtd/app` | Private package; choose the scoped form if the app never publishes. |
| Expo slug | `mark-the-date` | Must match the store listing name closely enough not to confuse reviewers. |
| Android application ID | `com.markthedate.app` | Cannot change after first Play Store release. |
| iOS bundle identifier | `com.markthedate.app` | Same constraint. |
| Supabase project | `mark-the-date-prod` / `-dev` | Separate projects per environment. |
| Database schema prefix | none needed | Tables are unprefixed; the database is single-product. |
| Analytics event prefix | `mtd_` | Keeps events attributable if the team later ships another product. |
| Design token prefix | `mtd-` | CSS variables, Figma libraries. |
| Notification channel IDs (Android) | `mtd_personal_reminders`, `mtd_observances` | User-visible in system settings, so keep them readable. |
| Support address | `support@` on the chosen domain | Domain choice is part of the trademark/domain check below. |

## Pre-launch naming checks

These are not yet done, and should be completed before any public store listing, marketing, or contract uses the name.

1. **Trademark screening** — search the relevant registers in the intended launch markets for "Mark The Date" and close variants in software/app classes. "Mark the date" is an ordinary English phrase, which affects both how protectable it is and how crowded the space may be; get a professional opinion before spending on brand assets.
2. **App store name availability** — check that the exact store listing name is usable on Google Play and the App Store, and that it is not already occupied by a similar app in the same category.
3. **Domain and handles** — confirm a domain and the social handles the team wants. Do not publish links to a domain that is not yet held.
4. **Search collision** — check whether the phrase is dominated by unrelated results, and whether users will be able to find the app by name.
5. **Accessibility of the name** — screen readers read "Mark The Date" naturally; confirm no ambiguity when spoken in notification text, where the phrase can sound like an instruction.
6. **Notification copy** — because the name reads as a verb phrase, notification and store copy must not produce lines like "Mark The Date: your reminder". Write around it.

## What changed in this repository

- `README.md` — rewritten around the new name.
- `docs/01-refined-master-plan.md` — the refined plan, renamed.
- `docs/02-comprehensive-master-plan.md` — the comprehensive plan, renamed.
- `docs/03-app-planning-framework.md` — the reusable framework, renamed and using Mark The Date as the worked example.
- No code, schema, or configuration existed at the time of the rename, so no migration or redirect was required.
