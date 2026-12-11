# Mark The Date — mobile app (scaffold)

Expo + React Native + TypeScript. This is the build foundation: the design system from the Stitch export, the official mark, core components, navigation, the dual-core Home, and the system and edge states. Screens beyond Home are deliberately thin.

**Status:** personal dates, reminders, and a sourced public catalogue behind a caching layer. Notification _delivery_ needs a device (§3); onboarding is the next step ([docs/03](../../docs/03-build-plan.md) §2).

---

## 1. Run it

```bash
cd apps/mobile
npm install
npx expo start          # then press a for Android, i for iOS, or scan with Expo Go
npm run web             # browser preview on http://localhost:8081
```

Requires Node 22.5+ (`node:sqlite` is used by the schema check and the store tests). `npm run check` runs typecheck, lint, format check, tests and the schema check.

## 2. What is built

| Area              | State                                                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Design tokens     | `src/theme/tokens.ts` — v0.4.0, light + dark, gradients + shadow levels; contrast is enforced by `theme/contrast.test.ts`                                                                                                                                                                        |
| Theme             | `src/theme/ThemeProvider.tsx` — colours, gradients, shadows, motion; follows OS appearance (overridable in Settings), honours reduced motion; preference persisted in `theme/themePreference.ts`                                                                                                 |
| Components        | `Page`, `PageHeader`, `Card`, `Chip`, `Button`, `Tappable`, `Reveal`, `SegmentedControl`, `DateBadge`, `DatePill`, `Sheet`, `TextField`, `ChoiceChips`, `SectionHeader`, `OccasionCard`, `StateView`, `InlineBanner`, `Skeleton`, `Sparkle`, `Aurora`, `AppTabBar`, `BrandMark`, `ErrorBoundary` |
| Brand             | `BrandMark` / `BrandLockup` (react-native-svg), vector master at `design/brand/mark.svg`, icon / adaptive icon / splash / favicon in `assets/`                                                                                                                                                   |
| Imagery           | Three empty-state scenes in `assets/illustrations/` (640 pt JPEG, 145 KB total), drawn in the palette; covers use engraved SVG instead of bitmaps                                                                                                                                                |
| States            | `StateView` (empty, error, permission, conflict) and `InlineBanner` (offline, stale, info, warning), catalogued live in the internal System states screen                                                                                                                                        |
| Navigation        | 5 tabs (Home, Calendar, Explore, My Dates, Ideas) + Settings, System states, and Observance detail on the stack                                                                                                                                                                                  |
| Home              | Dark cover with today, a merged and filterable timeline, intersections in gold, one no-cost idea                                                                                                                                                                                                 |
| Explore           | Ranked search over the cached catalogue (name, country, alias, category, description), category filters, computed coverage, stale-content banner                                                                                                                                                 |
| Calendar          | Month grid with public/personal marks, month paging, selected day, both halves on one grid                                                                                                                                                                                                       |
| My Dates          | Stored list sorted by next occurrence, add/edit/remove with validation, recurrence, and reminder lead times                                                                                                                                                                                      |
| Ideas             | Curated list with budget, effort, and requirement flags                                                                                                                                                                                                                                          |
| Settings          | Appearance (persisted), reminders, your data, about, internal states — no row that lies about what it does                                                                                                                                                                                       |
| Observance detail | Date rule, scope, sources, verification state, ways to mark it                                                                                                                                                                                                                                   |

| Data | `src/domain/occurrence.ts` (recurrence maths), `src/data/schema.ts` (SQLite DDL + queries), `store.native.ts` (SQLite), `store.ts` (localStorage, web preview), `personalDatesRepository.ts` (one shared snapshot) |
| Content | `src/content/catalogue.ts` (48 curated records with sources), `contentRepository.ts` (cache-first load, staleness, refresh), `src/domain/observance.ts` (date rules, search, coverage) |
| Reminders | `src/domain/reminders.ts` (planning, pure), `src/notifications/scheduler.native.ts` (expo-notifications), `androidChannels.ts` (channel constants asserted by `channels.test.ts`), `scheduler.ts` (web: unsupported), `reminderService.ts` (reconcile on launch, foreground, and every edit) |

**Deliberately stubbed:** a remote content source (the seam exists), accounts, sync, calendar import/export, media, analytics. The catalogue covers 20 of 195 countries — [docs/06](../../docs/06-content-and-coverage.md) §6 explains how coverage is measured. Each is a later step in the build order, not an oversight. Persistence and recurrence are no longer on that list — see [docs/05](../../docs/05-data-and-reminders.md).

## 3. Verified

Run on this branch:

- `npm run typecheck` — **clean**, zero errors, `strict: true`.
- `npm test` — **50 passing**: 14 recurrence and date arithmetic, 17 observance date rules / search ranking / coverage / fixture integrity, 10 reminder planning, 6 store behaviour, 3 freshness wording and TTL.
- `npm run verify:schema` — **16 checks** against a real SQLite engine: migrations apply and re-run, nulls round-trip, `created_at` is preserved, meta upserts are idempotent, and eight invalid writes are rejected by the constraints.
- `npx expo export --platform android|web` — **bundles** on both; the web bundle contains the localStorage store and **no** SQLite or expo-notifications code, which is the platform split working.
- **Not verified here:** notification delivery. No device or simulator exists in this environment; the device checklist is in [docs/05](../../docs/05-data-and-reminders.md) §8.
- `npx expo start --web` — browser preview in the compact layout ([docs/02](../../docs/02-screens.md) §5), with real persistence across reloads.
- Versions pinned against the registry: Expo SDK 58.1.2, React Native 0.89.0, React 19.3.1, React Navigation 7, TypeScript 5.9.3.

## 4. Storage in one paragraph

Personal dates are stored in SQLite on device (`expo-sqlite`, schema in `src/data/schema.ts`, forward-only migrations tracked by `user_version`). The web preview uses localStorage behind the same interface, because SQLite on the web needs COOP/COEP headers this preview cannot set. Occurrences are computed from a rule plus an anchor rather than stored, so changing a rule never rewrites history. Full rationale, edge cases, and constraints: [docs/05](../../docs/05-data-and-reminders.md).

## 5. Reminders in one paragraph

A reminder is derived, not stored: `fire date = next occurrence − lead days`, at 09:00 local. `src/domain/reminders.ts` plans them (pure, tested), `scheduler.native.ts` carries them to the OS behind an `mtd:` identifier prefix so only our notifications ever get cancelled, and `reminderService.ts` reconciles on launch, on foreground (throttled), and after every date change (debounced). Reminders stay off until the user turns them on — no launch-time permission prompt. Web reports `unsupported` rather than pretending. Details and the device checklist: [docs/05](../../docs/05-data-and-reminders.md).

## 6. Content in one paragraph

`src/content/catalogue.ts` holds 48 curated records with structured date rules and a source URL each; `src/domain/observance.ts` computes them (fixed, nth-weekday, Easter offset both computus ways) and refuses to guess lunar dates; `contentRepository.ts` loads from cache, stamps the fetch time, and reports staleness. Search is ranked and accent-insensitive; coverage is computed and names the countries with nothing. A backend replaces one function body. Details: [docs/06](../../docs/06-content-and-coverage.md).

## 7. Decisions baked into the code

- **Date-only semantics.** `src/utils/dates.ts` parses through `Date.UTC` and compares calendar days, so "3 days away" is the same answer in Lagos, London, and Auckland at any hour. Birthdays are dates, not instants.
- **Public vs personal on three channels.** `Chip` forces an icon plus a word for `public` and `personal`, so the distinction survives greyscale and colour blindness. Colour is never the only signal.
- **Sample data says so.** Home carries a "sample content, not a verified catalogue" banner, and Explore states the coverage position. The prototype must not imply verified global coverage.
- **Trust in the card, not a footnote.** `SourceLine` and the verification chip sit on the card itself.
- **Accessibility is in the primitives.** Text-scaling caps (`caption`/`overline` at 1.6x, everything else 2x), accessible labels on every interactive element, 48 pt minimum targets, visible focus, reduced-motion sheets, and errors as text with `accessibilityRole="alert"`.
- **Amber is a surface, never small text.** `accentFill` is used behind dark ink at 8.6:1, per the verified token rules.

## 8. Brand

The mark comes from the supplied logo, not from the export's letters "MTD". Three places, one geometry:

| Where                             | What                                                           |
| --------------------------------- | -------------------------------------------------------------- |
| `design/brand/mark.svg`           | Vector master — edit this first                                |
| `src/components/BrandMark.tsx`    | In-app rendering (react-native-svg); same paths, themeable ink |
| `design/brand/icons/` + `assets/` | Icon, adaptive icon, splash, favicon                           |

After changing the master, rerun `cd design/brand && npm install && npm run generate`. It rewrites both the design copies and `apps/mobile/assets/`, so nothing is hand-exported.

The mark's own colours (`#FAF5F1` cream, `#E7B49F` ribbon, `#3D251B` ink, `#0D3630` dial) are recorded in `tokens.ts` as `brandAsset` and are **not** UI tokens. The UI palette stays the export's, which is contrast-checked; the two are within a few units of each other by design. See [docs/04](../../docs/04-design-system.md) §2.

## 9. Structure

```
apps/mobile
├── App.tsx                    navigation container + theme
├── index.ts                   Expo entry
├── app.json                   name, slug, scheme (mtd), bundle ids
└── src
    ├── components/            primitives (Page, Card, Chip, Button, Tappable, Reveal, Sheet, …), BrandMark, StateView, InlineBanner, Skeleton, ErrorBoundary
    ├── data/
    │   ├── personalDateStore.ts   the store contract (nothing is seeded)
    │   ├── sqliteStore.ts         the store logic, over a six-method engine
    │   ├── store.native.ts        expo-sqlite adapter (device)
    │   ├── storeContract.ts       the 11 cases both stores must pass
    │   ├── store.ts               localStorage implementation (web preview)
    │   ├── schema.ts              DDL, migrations, every query the store runs
    │   ├── export.ts              the JSON export the user copies
    │   ├── personalDatesRepository.ts  one snapshot, shared by every screen
    ├── content/
    │   ├── catalogue.ts           48 curated records with sources + ideas
    │   └── contentRepository.ts   cache-first load, staleness, refresh seam
    ├── domain/
    │   ├── occurrence.ts          recurrence maths (pure, tested)
    │   ├── observance.ts          date rules, ranked search, coverage (pure, tested)
    │   ├── content.ts             freshness rules and banner wording (pure, tested)
    │   ├── reminders.ts           reminder planning (pure, tested)
    │   ├── metrics.ts             reminder → action, the one metric (pure, tested)
    │   ├── openHistory.ts         the stored open dates, capped (pure, tested)
    │   └── personalDate.ts        record, validation, labels (pure, tested)
    ├── hooks/                 usePersonalDates, useUpcomingPersonalDates, useReminders, useContent
    ├── notifications/
    │   ├── scheduler.native.ts    expo-notifications (device)
    │   ├── scheduler.ts           web: reports unsupported
    │   └── reminderService.ts     reconcile on launch, foreground, and edits
    ├── navigation/            tabs, stack, typed navigation
    ├── screens/               Home, Explore, Calendar, MyDates, Ideas, Settings, detail, system states
    ├── theme/                 tokens + provider + appearance preference
    └── utils/dates.ts         display formatting helpers
scripts/                       verify-schema.mjs — the schema against real SQLite
```

## 10. Not built, and why

The batch-2 web shell (sidebar, 1024 pt stage) is **specified, not built**. Its geometry lives in `layout` tokens and its conditions in [docs/03](../../docs/03-build-plan.md) §7: content index, accounts, and a reason to be at a desk come first. The Editorial console (`code-22`) is an internal tool and stays out of the app bundle.

## 11. Next steps, in order

1. ~~**Local database + date semantics**~~ — **done**: [docs/05](../../docs/05-data-and-reminders.md).
2. ~~**Reminder scheduling**~~ — **done**: [docs/05](../../docs/05-data-and-reminders.md).
3. ~~**Content read path**~~ — **done** against a bundled catalogue, with the cache, staleness, search, and coverage in place: [docs/06](../../docs/06-content-and-coverage.md).
4. **Onboarding** — country → first content → first personal date → reminder permission, in that order. Sets the country Home and Explore should filter by.
5. **Remote catalogue** — replace the body of `refreshCatalog()`; the editorial console (ADM‑01/02/06) goes behind it.
6. **Then** the remaining MVP screens from `docs/02-screens.md`.

## 9. Android

The app targets Android from the same codebase. Native configuration lives in
`app.json` (permissions, adaptive + monochrome icon, splash, notification plugin,
scheme), `eas.json` (build profiles), and `scripts/assert-android-manifest.mjs`
(the nine manifest guarantees, run in CI). `npm run verify:android` generates
`android/` and checks them locally.

Full detail — channels, permission timing, edge-to-edge, predictive back, deep
links, and the device test list — is in [docs/07-android.md](../../docs/07-android.md).
