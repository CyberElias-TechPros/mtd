# Mark The Date — mobile app (scaffold)

Expo + React Native + TypeScript. This is the build foundation: the design system from the Stitch export, the official mark, core components, navigation, the dual-core Home, and the system and edge states. Screens beyond Home are deliberately thin.

**Status:** scaffold, sample data, no persistence. Everything below was verified locally (§3).

---

## 1. Run it

```bash
cd apps/mobile
npm install
npx expo start          # then press a for Android, i for iOS, or scan with Expo Go
npm run web             # browser preview on http://localhost:8081
```

Requires Node 20+. `npm run typecheck` runs the TypeScript check.

## 2. What is built

| Area | State |
| --- | --- |
| Design tokens | `src/theme/tokens.ts` — light + dark, contrast-verified values from `design/tokens.json` |
| Theme | `src/theme/ThemeProvider.tsx` — follows OS appearance, honours reduced motion |
| Components | `Text`, `Button`, `Card`, `Chip`, `DatePill`, `TextField`, `Sheet`, `SectionHeader`, `OccasionCard`, `SourceLine` |
| Brand | `BrandMark` / `BrandLockup` (react-native-svg), vector master at `design/brand/mark.svg`, icon / adaptive icon / splash / favicon in `assets/` |
| States | `StateView` (empty, error, permission, conflict) and `InlineBanner` (offline, stale, info, warning), catalogued live in the internal System states screen |
| Navigation | 5 tabs (Home, Calendar, Explore, My Dates, Ideas) + Settings, System states, and Observance detail on the stack |
| Home | The three dual-core bands: today in the world, coming up for you, where they meet |
| Explore | Local search over the sample set, with a coverage statement |
| Calendar | Combined agenda, public and personal in one truthful view |
| My Dates | List, plus the add-date sheet with validation and a local-storage explanation |
| Ideas | Curated list with budget, effort, and requirement flags |
| Settings | Region, notifications, privacy, about |
| Observance detail | Date rule, scope, sources, verification state, ways to mark it |

**Deliberately stubbed:** persistence, recurrence, reminders, backend content, accounts, sync, calendar import/export, media, analytics. Each is a later step in the build order, not an oversight.

## 3. Verified

Run on this branch:

- `npx tsc --noEmit` — **clean**, zero errors, `strict: true`.
- `npx expo export --platform android` — **bundled**, 947 modules, 2.4 MB Hermes bundle before batch 2; re-run after every merge.
- `npx expo start --web` — serves the app as a browser preview in the compact layout (docs/10 §7).
- Versions pinned against the registry: Expo SDK 58.1.2, React Native 0.89.0, React 19.3.1, React Navigation 7, TypeScript 5.9.3.

## 4. Decisions baked into the code

- **Date-only semantics.** `src/utils/dates.ts` parses through `Date.UTC` and compares calendar days, so "3 days away" is the same answer in Lagos, London, and Auckland at any hour. Birthdays are dates, not instants.
- **Public vs personal on three channels.** `Chip` forces an icon plus a word for `public` and `personal`, so the distinction survives greyscale and colour blindness. Colour is never the only signal.
- **Sample data says so.** Home carries a "sample content, not a verified catalogue" banner, and Explore states the coverage position. The prototype must not imply verified global coverage.
- **Trust in the card, not a footnote.** `SourceLine` and the verification chip sit on the card itself.
- **Accessibility is in the primitives.** Text-scaling caps (`caption`/`overline` at 1.6x, everything else 2x), accessible labels on every interactive element, 48 pt minimum targets, visible focus, reduced-motion sheets, and errors as text with `accessibilityRole="alert"`.
- **Amber is a surface, never small text.** `accentFill` is used behind dark ink at 8.6:1, per the verified token rules.

## 5. Brand

The mark comes from the supplied logo, not from the export's letters "MTD". Three places, one geometry:

| Where | What |
| --- | --- |
| `design/brand/mark.svg` | Vector master — edit this first |
| `src/components/BrandMark.tsx` | In-app rendering (react-native-svg); same paths, themeable ink |
| `design/brand/icons/` + `assets/` | Icon, adaptive icon, splash, favicon |

After changing the master, rerun `cd design/brand && npm install && npm run generate`. It rewrites both the design copies and `apps/mobile/assets/`, so nothing is hand-exported.

The mark's own colours (`#FAF5F1` cream, `#E7B49F` ribbon, `#3D251B` ink, `#0D3630` dial) are recorded in `tokens.ts` as `brandAsset` and are **not** UI tokens. The UI palette stays the export's, which is contrast-verified; the two are within a few units of each other by design. See `docs/08-design-system.md` §3.

## 6. Structure

```
apps/mobile
├── App.tsx                    navigation container + theme
├── index.ts                   Expo entry
├── app.json                   name, slug, scheme (mtd), bundle ids
└── src
    ├── components/            the component set + BrandMark, StateView, InlineBanner
    ├── data/mock.ts           sample data + intersection helper
    ├── navigation/            tabs, stack, typed navigation
    ├── screens/               Home, Explore, Calendar, MyDates, Ideas, Settings, detail
    ├── theme/                 tokens + provider
    └── utils/dates.ts         date-only maths
```

## 7. Not built, and why

The batch-2 web shell (sidebar, 1024 pt stage) is **specified, not built**. Its geometry lives in `layout` tokens and its conditions in [docs/10-responsive-strategy.md](../docs/10-responsive-strategy.md) §7: content index, accounts, and a reason to be at a desk come first. The Editorial console (`code-22`) is an internal tool and stays out of the app bundle.

## 8. Next steps, in order

1. **Local database + date semantics** — schema for personal dates, recurrence rules, and reminders; migrations. This is the step that makes `PER-01` real.
2. **Reminder scheduling** — local notifications, permission flows, duplicate prevention, time-zone and DST cases.
3. **Content read path** — fetch observances from the backend, cache for offline, show staleness honestly.
4. **Onboarding** — country → first content → first personal date → reminder permission, in that order.
5. **Then** the remaining MVP screens from `docs/04-screen-inventory.md`.

Building screens before step 1 means every screen gets rewritten when the data model lands.
