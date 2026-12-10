# Mark The Date — Design system foundation

**Status:** Foundation. Tokens are defined and contrast-verified; screens are not yet designed.
**Machine-readable source:** [`design/tokens.json`](../design/tokens.json)
**Depends on:** [screen inventory](04-screen-inventory.md) · [dual-core decision](06-dual-core-decision.md)

> **Status:** the Stitch export (batch 1, 14 screens) has been merged. The palette, type scale and radius below are the export's, not my earlier proposal. Merge record: [docs/09-stitch-merge.md](09-stitch-merge.md). Originals kept in [`design/stitch/`](../design/stitch/).

---

## 1. What this document is for

Design tokens and component rules, defined before screens, so that:

- every screen uses the same spacing, type, and colour, and none of it is re-decided per screen;
- accessibility is a property of the system rather than a review pass at the end;
- your Stitch directions can be applied as **visual identity** on top of a structure that already handles states, dark mode, and text scaling.

The order matters. Visual design applied to a system with defined states is fast to build. Visual design applied to loose screens means every state gets reinvented per screen.

---

## 2. Design principles

These come from the product principles, translated into interface rules.

| Principle | Interface rule |
| --- | --- |
| **Calm, not festive** | Restrained colour, generous whitespace. The occasion supplies the emotion; the interface does not compete with it |
| **Trust is visible** | Verification status and source are part of the card layout, not buried in a detail screen |
| **Private by default, visibly** | Personal data looks different from public data — and says so in words, not only in colour |
| **Culturally neutral** | No national flags as decoration, no default feast imagery, no colour that means celebration everywhere (white, red, and green all carry opposite meanings somewhere) |
| **Restraint in motion** | Movement explains a change; it never decorates or delays |
| **No dark patterns** | No countdown pressure on gifts, no guilt copy, no dismiss-resistant prompts, no fake urgency |
| **Readable first** | Every text/background pair meets WCAG 2.2 AA; no text over imagery without a guaranteed scrim |

---

## 3. Colour

Adopted from the Stitch export (batch 1). Material 3 tonal palette with a warm terracotta primary and a teal tertiary. The full token set lives in [`design/tokens.json`](../design/tokens.json).

### Core palette

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg.canvas` | `#FFF8F6` | `#161311` | App background — warm paper, never pure white |
| `bg.surface` | `#FBF2EF` | `#1F1B19` | Content cards |
| `bg.surfaceRaised` | `#FFFFFF` | `#231F1D` | Inputs, list containers, nav bar |
| `bg.surfaceSunken` | `#F5ECE9` | `#110D0C` | Wells, arch masks, quiet fills |
| `text.primary` | `#1F1B19` | `#EAE1DE` | Body and headings |
| `text.secondary` | `#504440` | `#D5C3BD` | Supporting copy |
| `text.muted` | `#6E5A53` | `#9D8D88` | Metadata, mono labels |
| `border.subtle` | `#EFE6E4` | `#2D2928` | Dividers |
| `border.default` | `#D5C3BD` | `#504440` | Decorative card outline |
| `border.strong` | `#83746F` | `#9D8D88` | **Interactive** control boundaries |
| `brand.default` | `#43241A` | `#EDBBAB` | Primary actions, filled chips |
| `brand.strong` | `#2E1810` | `#FFDBCF` | Links, pressed states |
| `brand.tint` | `#F5DAD1` | `#57453F` | Selected states |
| `accent.fill` | `#C6EAE5` | `#274845` | Tonal chips, verified state, public half |
| `accent.text` | `#00201E` | `#C6EAE5` | Text on the tonal fill |
| `occasion.personalTint` | `#F5DAD1` | `#57453F` | Personal half |
| `occasion.personalLabel` | `#3D2D27` | `#F8DDD4` | Personal text |
| `semantic.danger` | `#BA1A1A` | `#FFB4AB` | Destructive, failed |
| `semantic.warning` | `#8D4E00` | `#FFC46B` | Provisional, stale |
| `semantic.success` | `#1B5E20` | `#8FD9A8` | Confirmed, saved |

### Brand assets

The logo arrived with batch 2 (`screen.jpeg`) and is now the source of the mark. Its colours are **recorded, not promoted**: they are for the mark, icon, splash, store art, and print, and they do not replace a single semantic token.

| Token | Value | Use | Constraint |
| --- | --- | --- | --- |
| `brandAssets.cream` | `#FAF5F1` | Logo ground, icon and splash background | Five units from `bg.canvas` `#FFF8F6`; the canvas stays authoritative for UI |
| `brandAssets.ribbon` | `#E7B49F` | Bookmark ribbon in the mark | 1.9:1 on cream — **decorative only**, never text or a meaningful icon |
| `brandAssets.ink` | `#3D251B` | Wordmark, arch line | Two units from `brand` `#43241A`, so UI text uses `brand` |
| `brandAssets.dial` | `#0D3630` | The teal disk (the day itself) | Same teal family as `accent.text` `#00201E` |

Why no re-theme: re-deriving the palette from the logo would have moved the canvas by five units and the primary by two — no perceptible gain — while invalidating 32 verified contrast pairs. The export's palette and the logo's are already the same palette. Vector master: [`design/brand/mark.svg`](../design/brand/mark.svg); in-app: `BrandMark`; rasters: `npm run generate` in `design/brand`.

In dark mode the mark adapts rather than inverting: ink follows the text colour, the disk follows the teal accent, and the ribbon keeps its terracotta. The ribbon is the one colour the brand cannot lose.

### Verified contrast

Computed, not asserted. AA requires 4.5:1 for body text and 3:1 for large text and control boundaries.

| Pair | Ratio | Verdict |
| --- | ---: | --- |
| Body on canvas | 16.3:1 | Pass AAA |
| Secondary on canvas | 8.9:1 | Pass AAA |
| Muted on canvas | 6.2:1 | Pass AA |
| Body on card | 15.5:1 | Pass AAA |
| Brand text on canvas | 16.0:1 | Pass AAA |
| On-brand on brand fill | 13.9:1 | Pass AAA |
| Personal chip | 9.9:1 | Pass AAA |
| Tonal / verified chip | 13.3:1 | Pass AAA |
| Provisional chip | 6.8:1 | Pass AA |
| Success on canvas | 7.5:1 | Pass AAA |
| Warning on canvas | 6.2:1 | Pass AA |
| Danger on canvas | 6.2:1 | Pass AA |
| Body on dark canvas | 14.4:1 | Pass AAA |
| Secondary on dark canvas | 10.9:1 | Pass AAA |
| Muted on dark canvas | 5.8:1 | Pass AA |
| On-brand on dark brand fill | 7.7:1 | Pass AAA |
| Personal chip (dark) | 7.0:1 | Pass AA |
| Tonal chip (dark) | 7.8:1 | Pass AAA |
| Provisional chip (dark) | 8.9:1 | Pass AAA |

### Two corrections to the export

1. **Control borders were too faint.** The export outlines inputs with `outline-variant`, which is **1.62:1** against the canvas — below the 3:1 non-text minimum. Inputs and icon buttons now use `border.strong` (4.3:1 light, 5.8:1 dark). Decorative card outlines stay subtle, which is legitimate: a card is not a control.
2. **Amber is gone.** My earlier draft used amber as the accent; the export uses the tertiary teal, and teal carries the verified/public semantics more coherently. Nothing amber remains in the tokens.

### Public versus personal

Distinguished by three channels, never colour alone: a **word** ("Public" / "Personal"), an **icon** (globe / person), and a **tonal family** (teal / warm). Under greyscale and for a colour-blind user, the distinction survives.

### The rule for borders

`border.subtle` and `border.default` are decoration only. Anything a user is expected to *operate* — input, toggle, button, focused element — uses `border.strong` or a filled brand surface.

## 4. Typography

Three families, all OFL-licensed and loaded through `@expo-google-fonts`:

| Family | Use | Why |
| --- | --- | --- |
| **Bodoni Moda** (SemiBold) | Display, h1, h2 | A high-contrast serif gives the product an editorial, unhurried voice that no calendar utility has |
| **Inter** (Regular, Medium, SemiBold) | Titles, body, labels | Excellent at small sizes and across scripts |
| **Source Code Pro** (Medium) | Dates, counts, metadata | Tabular figures; "DEC 10" and "4d" stop jittering in lists |

| Style | Size / line | Family | Use |
| --- | --- | --- | --- |
| `display` | 30 / 36 | Bodoni | The date itself on Home; one per screen |
| `h1` | 26 / 32 | Bodoni | Screen titles |
| `h2` | 24 / 30 | Bodoni | Observance names, hero titles |
| `h3` | 18 / 24 | Inter SemiBold | Card titles |
| `titleMd` | 16 / 22 | Inter SemiBold | List row titles, section headers |
| `bodyLg` / `body` | 16 / 24 | Inter Regular | Reading text |
| `callout` | 14 / 21 | Inter Regular | Secondary rows |
| `caption` | 13 / 18 | Inter Regular | Descriptions, metadata |
| `label` | 14 / 20 | Inter Medium | Buttons, actions |
| `labelSm` | 11 / 14 | Inter Medium | Chips, tab labels |
| `mono` | 12 / 16 | Source Code Pro | Dates, counts, scope tags |

**Fonts are named weight files,** so no `fontWeight` is applied anywhere — setting one asks the platform to synthesise a weight that already exists as a file, which looks smeared on Android.

**Text scaling**
- Honour the OS setting to **200%**; layouts reflow rather than truncate.
- `caption`, `labelSm` and `mono` cap at 160% to protect dense rows.
- No fixed-height text containers; minimum heights only.
- Buttons and chips grow with their label.

**Script coverage**
- Bodoni Moda covers Latin only. Where a display string contains a non-Latin script, fall back to Inter for that string — a serif with missing glyphs looks broken, not elegant.
- Arabic, Hebrew, Urdu: line height +15%, RTL mirroring, logical properties only.
- Devanagari, Ethiopic: +1px optical size.
- Yoruba, Igbo, Vietnamese: verify stacked diacritics render without clipping in Inter's fallback.

## 5. Spacing, radius, elevation, motion

**Spacing** — 4-point scale: `0, 4, 8, 12, 16, 24, 32, 40`. Screen gutter 16, page margin 24, section gap 24. Nothing uses a value outside the scale.

**Radius** — `4` (inputs inside containers), `8`, `12`, `16` (cards, inputs), `24`, `999` (pills). Cards and inputs both use 16; pills are everywhere the export uses `rounded-full`.

**Elevation** — **tonal, not shadowed.** Cards separate from the canvas by surface lightness plus a hairline outline. Dark mode uses lightness only. This is a genuine improvement on my earlier draft, which used soft shadows.

**Motion**

| Duration | Use |
| --- | --- |
| 120 ms | State changes: press, toggle, selection |
| 240 ms | Surface enter: sheets, modals |
| 160 ms | Surface exit |
| 320 ms | Ceiling |

Easing: `ease-out` for state, `cubic-bezier(0.2, 0, 0, 1)` for enter, `cubic-bezier(0.3, 0, 1, 1)` for exit. **Reduced motion:** opacity cross-fades only.

## 6. Layout and density

- **Phone-first.** Single column below 600 pt; two-column lists above; no tablet-specific design until there is usage evidence.
- **Comfortable** density by default (row height 56). **Compact** (44) offered in Settings for calendar-heavy users — visual height shrinks, hit area does not.
- **Touch targets:** 44 pt iOS, 48 dp Android, minimum. Row actions that appear on swipe must also exist in a visible menu — swipe-only actions are inaccessible.
- **Safe areas:** respect notches, gesture bars, and keyboard insets. Bottom sheets never trap content under the keyboard.
- **Empty space is a feature:** Home shows at most two observances and three personal dates before a "see all". Density is the enemy of calm.

---

## 7. Component inventory

Forty components. Each needs anatomy, states, tokens, accessibility behaviour, and a dark-mode check before it is considered done.

**Foundation**
`Text` · `Icon` · `Surface` · `Divider` · `Chip` · `Badge`
States: default, pressed, focus, disabled, loading. Every interactive component needs all five.

**Navigation**
`BottomTabBar` (5 items, label + icon, no icon-only states) · `Header` (title, back, actions) · `SearchField` · `SegmentedControl` · `FilterBar` (shows active filter count) · `Sheet` · `FullScreenModal` · `Breadcrumb` (hidden on phones)

**Occasion content**
`OccasionCardPublic` (name, date, category, verification badge, public chip) · `OccasionCardPersonal` (name, date, countdown, personal chip, reminder icon) · `ObservanceRow` · `DatePill` (relative day: Today / Tomorrow / in 9 days) · `VerificationBadge` (Verified / Provisional / Under review) · `SourceLine` (source name, type, last reviewed) · `IntersectionRow` *(the dual-core band: personal date meeting an observance)* · `SectionHeader` · `Skeleton` · `EmptyState`

**Input**
`DatePicker` · `DateRangePicker` · `TimePicker` · `RecurrencePicker` (one-time, annual, custom, leap-day handling) · `ReminderPresets` (on the day, 1 day, 3 days, 1 week, custom) · `TextField` · `TextArea` (character count) · `Select` · `Toggle` · `Checkbox` · `RadioGroup` · `NumberStepper` · `TagInput` (personal categories)

**Feedback**
`InlineBanner` (offline, stale, provisional) · `ErrorBlock` (what failed, retry, keep the rest usable) · `Toast` · `ProgressBar` · `ConfirmDialog` · `DestructiveSheet` (states consequences: what is deleted, including scheduled reminders) · `PermissionPrompt` (explains, then asks; never asks first)

**Action layer**
`IdeaCard` (title, budget chip, effort, requirement flags) · `BudgetChip` (including "No cost") · `RequirementFlag` (equipment, training, supervision, permission) · `SaveAction` · `DismissAction` · `ReportControl` (always reachable, never hidden in a menu)

**System**
`OfflineBar` · `StaleBadge` · `ForceUpdateScreen` · `MaintenanceScreen` · `RateLimitedNotice`

---

## 8. Component-to-screen mapping for the first 30 routes

What to build first, and with which components — so the scaffold has an order.

| Route | Components needed |
| --- | --- |
| Onboarding (3) | `Header`, `SegmentedControl`, `Chip`, `PermissionPrompt`, `Text`, `Button` |
| Home | `OccasionCardPublic`, `OccasionCardPersonal`, `IntersectionRow`, `SectionHeader`, `DatePill`, `OfflineBar`, `BottomTabBar` |
| Explore + observance detail (5) | `OccasionCardPublic`, `SearchField`, `FilterBar`, `Chip`, `VerificationBadge`, `SourceLine`, `Sheet` |
| Calendar (2) | `DatePill`, `SegmentedControl`, `Sheet`, `Chip`, `EmptyState` |
| My Dates + add/edit (3) | `OccasionCardPersonal`, `DatePicker`, `RecurrencePicker`, `ReminderPresets`, `TextField`, `TextArea`, `DestructiveSheet`, `Toast` |
| Ideas hub + detail (3) | `IdeaCard`, `BudgetChip`, `RequirementFlag`, `Chip`, `ReportControl`, `SaveAction` |
| Saved | `OccasionCardPublic`, `IdeaCard`, `EmptyState` |
| Settings (3) | `Header`, `Toggle`, `RadioGroup`, `Select`, `Divider` |
| Privacy + legal (4) | `Text`, `Sheet`, `ConfirmDialog`, `DestructiveSheet`, `Header` |
| Support (2) | `TextField`, `TextArea`, `Select`, `Toast` |
| System states | `InlineBanner`, `ErrorBlock`, `EmptyState`, `Skeleton`, `OfflineBar` |

**Build order consequence:** `OccasionCardPublic`, `OccasionCardPersonal`, `DatePill`, `Chip`, `Sheet`, `TextField`, and `Button` appear in almost every route. Getting those seven right first is worth more than designing forty screens.

---

## 9. Accessibility baseline

Applies to every component, checked per release:

- Every interactive element has an accessible name, role, and hint where the action is ambiguous.
- Reading order matches visual order; decorative icons are hidden from screen readers.
- Nothing communicates meaning through colour alone.
- Focus is visible, ordered, and trapped correctly in sheets and modals.
- Text scaling to 200% without clipping or overlap.
- Reduced motion honoured.
- Targets at platform minimum, with 8 pt spacing between adjacent targets.
- Errors are announced, described in text, and paired with a recovery action.
- Tab bar has no icon-only item and no unlabeled badge.

---

## 10. Merging the Stitch designs

**Batch 1 merged** — 14 screens. What was done, in order:

1. Extracted the shared theme (identical across all 14 files) — palette, type scale, radii, spacing, motion.
2. Mapped it onto the semantic tokens, keeping our component API.
3. Re-verified every pair; corrected the control-border contrast (§3).
4. Rebuilt tokens, components and Home in the export's language.
5. Added what the export does not have: the dual-core intersection band, the sample-content label, and states for empty, error, offline.

**Batch 2 merged** — 14 screens: the web shell, the system and edge states, and the editorial console. Same theme file as batch 1 (`f074476e80`), so nothing in §3–§5 changed. What did change:

1. **A second shell, specified not built.** 256 pt sidebar, 1024 pt stage, 768/1024/1280 breakpoints — recorded as `layout` tokens and governed by [the responsive strategy](10-responsive-strategy.md).
2. **The states gap closed.** `StateView` and `InlineBanner` are real components, wired into My Dates, and catalogued live in the internal System states screen.
3. **The logo became assets.** Vector master, in-app mark, icon set, splash, favicon — no manual exports.
4. **Editorial reclassified.** `code-22` is an internal tool, not a user screen, and stays out of the app bundle.

Full record: [docs/09 §7–13](09-stitch-merge.md).

## 11. Open questions

1. ~~**Does the Stitch direction have a brand colour already?**~~ **Answered:** yes — the export's palette, confirmed by the logo. Adopted in §3, not decorated.
2. ~~**Is there a logo and wordmark?**~~ **Answered:** yes — supplied, vectorised, and shipped as mark plus icon set. The tab bar carries icons; the mark appears once per screen (app bar, About). The wordmark is set in Bodoni Moda rather than drawn as paths, so it stays crisp at every size.
3. **Serif or sans for the display style?** A serif display would differentiate visually from calendar utilities; it also needs extended-Latin coverage for diacritics.
4. **Illustration or photography?** Illustration is culturally safer and cheaper to license; photography implies a stock-library cost and representation decisions.
5. **Does dark mode ship in Release 1?** The tokens support it; shipping it doubles visual review, so decide explicitly rather than by default.
6. **Density default** — comfortable, with compact as a setting? That is the recommendation.
7. **When does the web shell ship?** Four conditions in [docs/10 §7](10-responsive-strategy.md); the short version is that content and accounts must exist first.
8. **Do the logo hexes become the UI tokens at some later date?** Only if the palette is ever re-cut for print-and-screen parity; today the difference is imperceptible and re-cutting would invalidate the verified pairs.
