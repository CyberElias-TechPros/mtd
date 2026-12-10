# Mark The Date — mobile app (scaffold)

Expo + React Native + TypeScript. This is the build foundation: theme, core components, navigation, and the dual-core Home. Screens beyond Home are deliberately thin.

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
| Navigation | 5 tabs (Home, Explore, Calendar, My Dates, Ideas) + Settings and Observance detail on the stack |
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
- `npx expo export --platform android` — **bundled**, 947 modules, 2.4 MB Hermes bundle.
- Versions pinned against the registry: Expo SDK 58.1.2, React Native 0.89.0, React 19.3.1, React Navigation 7, TypeScript 5.9.3.

## 4. Decisions baked into the code

- **Date-only semantics.** `src/utils/dates.ts` parses through `Date.UTC` and compares calendar days, so "3 days away" is the same answer in Lagos, London, and Auckland at any hour. Birthdays are dates, not instants.
- **Public vs personal on three channels.** `Chip` forces an icon plus a word for `public` and `personal`, so the distinction survives greyscale and colour blindness. Colour is never the only signal.
- **Sample data says so.** Home carries a "sample content, not a verified catalogue" banner, and Explore states the coverage position. The prototype must not imply verified global coverage.
- **Trust in the card, not a footnote.** `SourceLine` and the verification chip sit on the card itself.
- **Accessibility is in the primitives.** Text-scaling caps (`caption`/`overline` at 1.6x, everything else 2x), accessible labels on every interactive element, 48 pt minimum targets, visible focus, reduced-motion sheets, and errors as text with `accessibilityRole="alert"`.
- **Amber is a surface, never small text.** `accentFill` is used behind dark ink at 8.6:1, per the verified token rules.

## 5. Brand swap point

When the Stitch code export lands, replace `brand`, `accent`, and `occasion.*` in **both** schemes in `src/theme/tokens.ts` — that is the only file that names a colour. Then re-verify every pair in `docs/08-design-system.md` §3 before merging.

## 6. Structure

```
apps/mobile
├── App.tsx                    navigation container + theme
├── index.ts                   Expo entry
├── app.json                   name, slug, scheme (mtd), bundle ids
└── src
    ├── components/            the component set
    ├── data/mock.ts           sample data + intersection helper
    ├── navigation/            tabs, stack, typed navigation
    ├── screens/               Home, Explore, Calendar, MyDates, Ideas, Settings, detail
    ├── theme/                 tokens + provider
    └── utils/dates.ts         date-only maths
```

## 7. Next steps, in order

1. **Local database + date semantics** — schema for personal dates, recurrence rules, and reminders; migrations. This is the step that makes `PER-01` real.
2. **Reminder scheduling** — local notifications, permission flows, duplicate prevention, time-zone and DST cases.
3. **Content read path** — fetch observances from the backend, cache for offline, show staleness honestly.
4. **Onboarding** — country → first content → first personal date → reminder permission, in that order.
5. **Then** the remaining MVP screens from `docs/04-screen-inventory.md`.

Building screens before step 1 means every screen gets rewritten when the data model lands.
