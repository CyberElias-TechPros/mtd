# Stitch merge record — batch 1

**Status:** Merged into tokens, components, and Home.
**Originals:** [`design/stitch/`](../design/stitch/) (14 HTML exports, 220 KB).
**Design system of record:** [docs/08-design-system.md](08-design-system.md) · [`design/tokens.json`](../design/tokens.json)

---

## 1. What arrived

**14 files, not 15.** Worth checking whether one failed to upload.

| File | Screen | Our IDs |
| --- | --- | --- |
| `code-6` | Home | HOME-01 |
| `code-2` | Add Personal Date | PER-03, PER-05, PER-06 |
| `code-3` | Calendar & My Dates | CAL-01, CAL-02, PER-01 |
| `code-4` | Explore & Search | OBS-01, OBS-05, OBS-06, OBS-07 |
| `code-8` | Observance Detail | OBS-08, OBS-09, OBS-10 |
| `code-7` | Ideas & Saved | IDEA-01, IDEA-02, SAV-01 |
| `code-11` | Personal Date & Idea Detail | PER-02, IDEA-02 |
| `code-9` | Onboarding & Setup | ONB-01 … ONB-07, ONB-09 |
| `code-12` | Settings & Privacy | SET-01 … SET-11, PRV-01, PRV-04, PRV-05, PRV-09 |
| `code-5` | Help, Report & Privacy | SUP-01 … SUP-06, PRV-02, PRV-03 |
| `code-14` | Sign In & Create Account | ACC-02, ACC-03, ACC-04, ACC-05 |
| `code` | Accounts & Sync | ACC-01, ACC-06 … ACC-12 |
| `code-13` | Shared Occasion & RSVP | SHR-01 … SHR-08 |
| `code-10` | OS Widgets & Notification Actions | OS surfaces, not screens |

All 14 share an **identical theme block** (same MD5), which is why the merge is a single palette rather than fourteen decisions.

## 2. What the export defines

| Axis | Export |
| --- | --- |
| Palette | Material 3 tonal, warm terracotta primary `#43241A`, teal tertiary `#0F322F`, cream surfaces `#FFF8F6` |
| Display type | **Bodoni Moda** SemiBold — high-contrast serif |
| Body type | **Inter** 400/500/600 |
| Mono type | **Source Code Pro** 500 — dates, counts, scope tags |
| Type scale | display 30/36 → label-sm 11/14 |
| Radius | 4 / 8 / 12 / 16 / 24 / full |
| Spacing | 4 / 8 / 16 / 24 / 32 / 40, page margin 24 |
| Motion | 120 state, 240 enter, 160 exit, `cubic-bezier(0.2,0,0,1)` |
| Elevation | **None** — tonal surfaces with hairline outlines |
| Shell | Sticky app bar (`MTD / DEC 10`), 5-tab bottom nav, content `max-w-md` |
| Components | Pills (filled / outlined / tonal), 16-radius cards, arch-masked hero, divided two-line lists, mono countdown pills |

## 3. Decisions taken

### Adopted as-is

- The palette, including the cream canvas rather than white. It is warmer than my draft and reads as "occasion" rather than "spreadsheet".
- The three-family type system. The serif display is the single biggest differentiator — every competitor in this category looks like a utility; this does not.
- Mono for dates and counts, with tabular figures. It is a small detail that makes lists of dates look deliberate.
- Tonal elevation with no shadows.
- The 16 pt card radius and the pill vocabulary.
- Tab order: **Home, Calendar, Explore, My Dates, Ideas**. The export puts Calendar second, where people reach for it most; my draft had Explore second. Theirs is better.
- Material Icons, replacing the Ionicons in my scaffold, so the app matches the export's icon language.

### Corrected, with reasons

1. **Interactive borders.** The export outlines inputs with `outline-variant` (`#D5C3BD`), which is **1.62:1** against the canvas. The 3:1 non-text minimum applies to control boundaries, so inputs and icon buttons now use `border.strong` (`#83746F`, 4.3:1 light / 5.8:1 dark). Decorative card outlines stay subtle — a card is not a control.
2. **Amber removed.** My earlier draft used amber as the accent; the export uses the teal tertiary, which also carries the verified and public semantics more coherently. No amber remains.
3. **Serif fallback rule.** Bodoni Moda is Latin-only. Any display string containing another script falls back to Inter, because a serif with missing glyphs reads as broken rather than elegant. This matters for Yoruba, Arabic, Amharic and Devanagari from day one.
4. **Photography replaced with tone + symbol.** The export's hero uses Google-hosted stock images. Shipping those would carry licensing risk (and an external dependency in a local-first app), so the arch mask now holds a tonal fill and a glyph until we commission imagery. **This is a decision to revisit, not a placeholder to forget** — the arch is designed for a photograph.

### Added, because the export does not have it

| Addition | Why |
| --- | --- |
| **"Where they meet" band on Home** | The dual-core intersection (personal date falling on an observance) is our thesis and is absent from the export, which treats the halves as adjacent sections |
| **Sample-content label** | Prototype honesty: the export presents content as if verified |
| **Verification chip on the hero, and source line** | Traceability belongs on the card, not only in detail |
| **Text-scaling caps and accessible labels** | The export has good ARIA but no scaling or focus plan |
| **Reduced-motion sheet** | Not addressed in the export |

## 4. Discrepancies worth a decision

1. **The export designs features we deferred.** `code-13` (Shared Occasion & RSVP) is V2 scope that the [events assessment](07-events-social-scope.md) gates behind approval; `code` and `code-14` are V1 accounts. The designs are useful and can stay in the repository — but nothing gets built from them until those decisions are made. Designing ahead is fine; building ahead is how scope escapes.
2. **Widgets are OS surfaces, not screens.** `code-10` is a widget and notification design. It belongs in the inventory as a surface (V1), not as app routes, and it changes the release plan only if the widget ships with MVP.
3. **The export's Home is one half short.** It shows world observance, personal dates, and an action card — but no intersection. Ours adds the fourth band; that is the one place this merge deliberately diverges from the visual source.
4. **Filter chips are presentational in the export.** `All / Personal / World / Service` sit above the content but do nothing. In our build they are static for now; making them functional requires the content read path, so it lands with backend content.
5. **The export uses Material Symbols; we use Material Icons.** React Native has no Material Symbols font bundled, and adding a 4 MB icon font for glyph parity is not worth it at this stage. Visually close, functionally identical.

## 5. What changed in the code

| File | Change |
| --- | --- |
| `src/theme/tokens.ts` | Palette, type scale, font families, radius, spacing, motion replaced |
| `App.tsx` | Fonts loaded through `useFonts`; app waits for them so no text flashes in a fallback face |
| `src/components/Text.tsx` | Families instead of `fontWeight`; caps per variant; `tabular` prop |
| `src/components/Button.tsx` | Pill geometry, filled/outlined/destructive, `borderStrong` on outlines |
| `src/components/Card.tsx` | 16 radius, tonal tones (`low`/`lowest`/`high`), outline instead of shadow |
| `src/components/Chip.tsx` | Filled / outlined / tonal / public / personal / verified variants |
| `src/components/DatePill.tsx` | Mono, tabular, tonal countdown pill |
| `src/components/SectionHeader.tsx` | Inter title + mono meta or action, replacing the uppercase overline |
| `src/components/TextField.tsx` | 16 radius, raised surface, strong border, mono option for dates |
| `src/components/Sheet.tsx`, `OccasionCard.tsx`, screens | Icon set migrated to Material Icons |
| `src/navigation/RootNavigator.tsx` | Tab order and styling to match the shell |
| `src/screens/HomeScreen.tsx` | Rebuilt: app bar, serif headline, filter chips, arch hero, divided personal list, intersection band, action card, mono sample label |

## 6. For batch 2

Send the rest and they will be folded the same way. Useful to know in advance:

- **Which screens are missing from batch 1?** Mapping against the inventory, the gaps look like: search results with filters applied, calendar week view, saved-items empty states, the observance source sheet, sync status and conflict resolution detail, and any error/offline surfaces.
- **Do you want states designed, or should I design them?** The export is happy-path only. Empty, loading, error, offline, permission-denied and destructive confirmation are the states that decide whether the product feels finished, and none of them appear in batch 1.
- **Imagery:** if you have licensed or commissioned photographs, send them; otherwise the tonal arch stands.
- **Logo:** the wordmark in the export is the letters "MTD". If a real mark exists, it changes the app bar and the icon.

---

# Batch 2 — web shell, system states, editorial

Batch 2 arrived as 14 more single-file exports plus the official logo (`code-15` … `code-28`, `screen.jpeg`). All 14 share the **same** Tailwind theme hash as batch 1 (`f074476e80`): no new colours, type, radii, or spacing. The theme is settled; this batch is new *screens* and a new *shell*, not a new visual direction.

## 7. What arrived

| File | Screen | Shape | Our IDs |
| --- | --- | --- | --- |
| `code-15` | System & Edge States (Android) | mobile | The 12 states in docs/04 |
| `code-16` | Web Accounts, Sync & Conflicts | web | ACC-01, ACC-06 … ACC-12 |
| `code-17` | Web Calendar & My Dates | web | CAL-01, CAL-02, PER-01 |
| `code-18` | Web Explore & Observance Detail | web | OBS-01, OBS-05 … OBS-10 |
| `code-19` | Web Help, Reports & Privacy Centre | web | SUP-01 … SUP-06, PRV-02, PRV-03 |
| `code-20` | Web Home | web | HOME-01 |
| `code-21` | Web Ideas & Saved | web | IDEA-01, IDEA-02, SAV-01 |
| `code-22` | Internal Editorial & Coverage | internal | ADM-01, ADM-02, ADM-06 |
| `code-23` | Web Onboarding & Setup | web | ONB-01 … ONB-09 |
| `code-24` | Web Personal Date Detail | web | PER-02 |
| `code-25` | Web Settings, Privacy & Help | web | SET-01 … SET-11 |
| `code-26` | Web Shared Occasion & Guest RSVP | web | SHR-01 … SHR-08 |
| `code-27` | Web Sign In & Create Account | web | ACC-02 … ACC-05 |
| `code-28` | Web System, Offline & Empty States | web | The 12 states in docs/04 |

Provenance copies are in `design/stitch/`. The set totals 28 files and 532 KB.

## 8. What the export defines

The finding that matters: **it is one design in two shells, not two designs.**

| Axis | Batch 1 (mobile) | Batch 2 (web) | Status |
| --- | --- | --- | --- |
| Theme file | `f074476e80` | `f074476e80` | Identical — adopted once |
| Palette | M3 tonal, terracotta, teal | Same | Unchanged |
| Type | Bodoni Moda / Inter / Source Code Pro | Same | Unchanged |
| Navigation | 5-tab bottom bar | 6-item 256 pt sidebar | **New shell** — specified, not built |
| Stage | `max-w-md` (448) | `max-w-5xl` (1024) | **New** — [`docs/10`](10-responsive-strategy.md) |
| Grid | Single column | `lg:grid-cols-2` / `3` | **New** — breakpoint tokens added |
| IA | Home, Calendar, Explore, My Dates, Ideas (+ Settings) | Home, Calendar, Explore, My Dates, Ideas, Settings | **Same destinations** |
| States | Happy path only | Offline, stale, empty, error, conflict, permission | **The gap, now closed** |

## 9. Decisions taken

### Adopted

| Element | Decision |
| --- | --- |
| Theme | Not re-extracted: verified byte-identical to batch 1 and left untouched |
| Information architecture | Confirmed — the six sidebar items are the five tabs plus Settings, so no navigation rethink |
| Web shell geometry | Recorded as `layout` tokens (256 sidebar, 1024 stage, 768/1024/1280 breakpoints) |
| State vocabulary | Adopted, then rewritten as live components (below) |
| Editorial console | Adopted as an **internal tool**, not a user screen |
| Logo | Adopted as the brand mark; drawn as vector, exported to the icon set |

### Corrected

| In the export | Correction | Reason |
| --- | --- | --- |
| States as static mock screens | Built as `StateView` / `InlineBanner` and wired into real screens | A state that only exists in a design file is not a state the product can reach |
| "You're offline" with no consequence | Copy names what still works | Otherwise users force-quit to check |
| Everything announced the same way | `alert` for errors, `summary` for connection loss | Losing signal should not interrupt a reading position |
| Sidebar "Sign in to sync" as a top-level item | Deferred to V1 | Accounts must not look like the way in |
| Three-column web Home | Not built | The extra column holds nothing until content exists |

### Added, because the export does not have it

| Addition | Why |
| --- | --- |
| `BrandMark`, `BrandLockup`, app icon, adaptive icon, splash, favicon | The export's identity was the letters "MTD"; a real mark now exists |
| `StateView` with mandatory action | Every state offers a way out; the export had dead ends |
| `InlineBanner` with dismissal and retry | Offline is a temporary condition, so it must be dismissible and retryable |
| `SystemStatesScreen` (internal) | Makes each state reviewable in the running app instead of in a mock |
| `layout` + `brandAssets` token groups | Gives the second shell a contract before it exists |
| Responsive strategy ([docs/10](10-responsive-strategy.md)) | The export implies a shell switch and never says when |

## 10. The logo

Supplied as `screen.jpeg`, 1024 × 1024. Sampled colours: cream `#FAF5F1`, terracotta `#E7B49F`, brown `#3D251B`, teal `#0D3630`. Composition: an arch (the day framed), a bookmark ribbon carrying the date, a thin dial sweep, and a filled teal disk (the day itself).

| Decision | Detail |
| --- | --- |
| Vector master | [`design/brand/mark.svg`](../design/brand/mark.svg) — 512 unit art, mark centred optically |
| In-app | `BrandMark` (react-native-svg) — same geometry, so it is crisp at every size and themes with the app |
| Raster outputs | `design/brand/icons/` and `apps/mobile/assets/`: `icon.png` 1024, `adaptive-icon.png` 1024, `splash-icon.png` 512, `favicon.png` 48 |
| Regeneration | `cd design/brand && npm install && npm run generate` — one script, no manual exports |
| UI palette | **Unchanged.** The logo cream is five units from the app canvas `#FFF8F6`; the logo brown is two units from `brand` `#43241A`. The token set stays the export's, and the logo colours are recorded as `brandAssets` for the mark, icon, and print only |
| Decorative-only colour | `ribbon` `#E7B49F` is 1.9:1 on cream — never text, never a meaningful icon |
| Dark mode | The mark adapts: ink follows the text colour, the disk follows the teal accent, and the ribbon keeps its terracotta |

## 11. What changed in the code

| File | Change |
| --- | --- |
| `design/brand/mark.svg` | New — vector master of the mark |
| `design/brand/generate.mjs`, `package.json` | New — reproducible raster export to icons and app assets |
| `apps/mobile/assets/*.png` | New — icon, adaptive icon, splash, favicon |
| `apps/mobile/app.json` | Icon, splash (cream ground), adaptive icon, web favicon |
| `src/components/BrandMark.tsx` | New — `BrandMark`, `BrandLockup` |
| `src/components/StateView.tsx` | New — empty, offline, error, permission states |
| `src/components/InlineBanner.tsx` | New — offline, stale, info, warning banners |
| `src/screens/SystemStatesScreen.tsx` | New — internal catalogue of every state, live |
| `src/screens/HomeScreen.tsx` | App bar now leads with the mark instead of the letters "MTD" |
| `src/screens/MyDatesScreen.tsx` | Real empty state with a working action |
| `src/screens/SettingsScreen.tsx` | Brand lockup in About; Internal section linking to system states |
| `src/navigation/{types,RootNavigator}.tsx` | `SystemStates` route |
| `src/theme/tokens.ts` | `brandAsset` and `layout` groups added below the existing scale |
| `design/tokens.json` | v0.3.0 — `brandAssets`, `layout`, `state` groups |

## 12. Discrepancies worth a decision

1. **The export ships two Homes.** Web Home (`code-20`) and mobile Home (`code-6`) have the same three bands in different arrangements. We kept one component and one content order; the web shell will rearrange it, not fork it.
2. **`code-22` is not a user screen.** Editorial queue, regional coverage, and the observance editor are staff surfaces. They stay out of the app bundle and out of the user IA.
3. **`code-27` (sign in) and `code-26` (RSVP) imply accounts and a backend.** Both are V1. Building either now would create an empty flow.
4. **The web set has no empty *account* states** (no account, no sync target, not invited). They will be designed when accounts exist; the components to build them from now do.
5. **Receipts:** two hexes in the logo are close enough to existing tokens to be confusing (`brand` `#43241A` vs logo brown `#3D251B`; canvas `#FFF8F6` vs logo cream `#FAF5F1`). Recorded, not merged, so nobody "fixes" one without the other.

## 13. What is still missing, and what it blocks

| Missing | Blocks | Planned home |
| --- | --- | --- |
| ~~Local persistence~~ | **Done** — SQLite + localStorage behind one interface; see [docs/11](11-data-model.md) | Shipped |
| Content index | Search results, calendar population, observance detail | After persistence |
| Reminder scheduling and permission flow | The reminder promise — lead times are stored, nothing fires yet | Next |
| Onboarding flow in-app | First-run personalisation (`code-23` specifies it) | MVP |
| Editorial console | Content entry at any scale | Internal, post-content |
| Web shell | Accounts, sync, RSVP host view | V1, conditions in [docs/10 §7](10-responsive-strategy.md) |
