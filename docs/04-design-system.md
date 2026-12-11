# Design system

Colour, type, spacing, components, and the accessibility floor. This replaces
`08`, `09` and `10`, which described one system in three places and disagreed
about whether the target minimum was 44 or 48.

---

## 1. Where it came from

The Stitch export is the visual source of truth: 28 screens in two batches, one
shared Material 3 theme. It was **merged, not redesigned** — the palette, type
scale and radii are the export's; what was added is what the export does not
have (states, the personal/public distinction, the coverage panel). Every
divergence is recorded in §7 rather than fixed silently.

The logo arrived in batch 2. Its three colours are **recorded, not promoted**:
they live in `brandAsset` in `theme/tokens.ts` and are used by the mark, icon and
splash — they replace no semantic token.

## 2. Tokens

One source of truth in code: `apps/mobile/src/theme/tokens.ts`. `design/tokens.json`
is **generated** from it by `npm run tokens:write` and verified by
`npm run tokens:check`, which CI runs. This used to be a hand-maintained copy,
and it drifted a whole redesign behind while still claiming the current version
number — so it is now a build artefact, and a mismatch fails the gate instead of
misleading a designer.

| Group | Tokens |
| --- | --- |
| Backgrounds | `canvas`, `surface`, `surfaceRaised`, `surfaceSunken` |
| Text | `textPrimary`, `textSecondary`, `textMuted`, `textDisabled` |
| Borders | `borderSubtle`, `borderDefault`, `borderStrong` (**interactive**), `borderFocus` |
| Brand | `brand`, `brandStrong`, `brandTint`, `onBrand` |
| Accent | `accentFill`, `accentText` |
| Semantics | `success`, `warning`, `danger`, `info` |
| Distinction | `publicTint`/`publicLabel`, `personalTint`/`personalLabel` |
| Content review | `reviewedBg`/`reviewedFg`, `provisionalBg`/`provisionalFg` |
| Errors | `dangerBg`/`dangerFg` |

Light and dark are both complete. Dark ships only when the visual review is
scheduled; the tokens are not the blocker.

## 3. Contrast, as a rule rather than a hope

- **Every text pair is at least 4.5:1**, both schemes, checked by computation.
- **Interactive boundaries are at least 3:1**: controls use `borderStrong`, never
  the decorative hairline, which is why an outlined button is visibly heavier
  than a card edge.
- **State is never colour alone.** Public/personal carry an icon and a word;
  reviewed/provisional carry an icon, a word and a tone; errors carry an icon, a
  title and an action.
- **`textDisabled` is held to 4.5:1 too**, although WCAG exempts disabled text.
  It is used for the small all-caps footer lines, which are content rather than a
  disabled control; at the old value those measured 3.8:1 and 3.5:1 in dark mode.
  It is dimmer than `textMuted` by lightness, not by failing AA.
- There is no exception left to declare. The old note about amber at 2.1:1
  described the previous palette: `warning` is now `#8A5200`, which clears 4.5:1
  on cream, and the amber *tint* is only ever a background.

## 4. Type and spacing

Bodoni Moda for display, the platform sans for body, a mono face for metadata
labels. Five sizes with fixed line heights; no fluid type in the app.

Spacing is a 4 pt scale (`xxs` 4 → `xxl` 40). Page margin 24 pt, gutter 16 pt,
card padding 16 pt, radius from 8 pt (inputs) to pill (chips, buttons, avatars).

## 5. Targets, and the number that used to be a lie

The previous docs claimed "48 pt minimum targets" while the category chips were
40, the banner action 32 and the banner close 28. They are now:

| Control | Visual | Effective target |
| --- | --- | --- |
| Button | 48 | 48 |
| Chips (`ChoiceChips`) | 48 | 48 |
| Text field | 48 | 48 |
| Settings row | 48 | 48 |
| Banner action, banner close | 48 | 48 + 8 hitSlop |
| Header icon buttons | 36 | 52 (8 pt hitSlop) |
| Bottom tab item | 64 × full width | — |
| Calendar day cell | 44 | 44 |

`theme.sizing` carries `touchIOS: 44` and `touchAndroid: 48`; every control above
meets the larger of the two, so the claim does not depend on the platform. The
old components were fixed, not explained.

## 6. Components

`Text`, `Button` (4 variants), `Chip` (8 tones), `ChoiceChips`, `TextField`,
`Card`, `Sheet`, `InlineBanner` (5 tones), `StateView`, `Skeleton`, `SectionHeader`,
`DatePill`, `OccasionCard`, `PersonalDateCard`, `BrandMark`, `ErrorBoundary`.

Rules they all follow: accessible name and role; one primary action per surface;
loading states use skeletons so layout does not jump; destructive actions need a
confirmation with the object named ("Delete Ada's birthday", not "Delete").

`ErrorBoundary` is deliberately **not** theme-aware: if the crash happened inside
the theme provider, a boundary that needs the provider would crash with it. It
draws with the light tokens and promises the one true thing — the dates are on
disk and nothing was deleted.

## 7. Divergences from the export, recorded

| Divergence | Why |
| --- | --- |
| Control borders darkened to `borderStrong` | The export's outline was 1.7:1 against its surface |
| Amber never on the canvas | 2.1:1 as text; kept for fills only |
| "Reviewed"/"Provisional" replaces "Verified" | The badge claimed human review the process did not have |
| Empty, error, offline and stale states added | The export designed the happy path only |
| Coverage panel added to Explore | A curated catalogue must not imply global coverage |
| Icon-only tab items avoided | Icon-only navigation is a guessing game in greyscale |
| Mark used once per screen, not as a watermark | The export repeated it; repetition read as branding over content |

## 8. Accessibility baseline

Checked per release: accessible name and role on every control; reading order
equals visual order; decorative icons hidden from the tree; no colour-only
meaning; visible focus and correct focus trapping in sheets; 200% text scaling
without clipping; reduced motion honoured; errors announced with a recovery
action; no unlabelled badges.

What is **not** verified here: an actual screen reader pass on a device, and
dynamic type at 200% on Android. Both are on the list in docs/03 §2 and neither
should be claimed until someone has done them.

---

## 9. v0.4.0 — "almanac"

The first version of this system was correct and quiet to the point of
disappearing: one cream canvas, one card with a 1 pt grey outline, no
elevation, no imagery, no motion. It read as a form, not a product. v0.4.0
keeps the semantics and changes the language.

### 9.1 What changed

| Area | Before | Now |
| --- | --- | --- |
| Palette | cream + terracotta, one accent | ember (primary), gold (a day worth marking), rose (personal), teal (public), mint (reviewed) |
| Elevation | none; a 1.7:1 hairline | three shadow levels (`soft`, `lifted`, `hero`) plus a frosted dock |
| Colour fields | flat fills | tokenised gradients: hero ramp, gold rules, page wash, aurora blooms |
| Type | 30 pt display ceiling | 72 pt hero numeral, 34 pt display, mono eyebrows at 1.6 tracking |
| Imagery | a Material glyph in an arch | three drawn scenes for empty states, plus engraving-style SVG in the covers |
| Motion | sheet fade only | staggered reveals, spring press on every control, animated segmented indicator, staggered dock, save burst, exit animation |
| Chrome | stock tab bar, fixed 64 pt | floating frosted dock, safe-area derived, filled/outlined icons |
| Feedback | none | haptics on selection, save and delete |

### 9.2 Rules that still hold

1. **Contrast is measured, not asserted.** `src/theme/contrast.test.ts` fails
   the gate if any text pair drops below 4.5:1 or any control boundary below
   3:1. Two pairs failed in the previous palette (a 1.7:1 card outline and a
   2.66:1 disabled label); the gold accent failed the first draft of this one.
2. **Colour never carries meaning alone.** Public/personal, reviewed/provisional
   and every category still ship a word and a glyph.
3. **Motion is decoration.** Anything that moves also exists without moving:
   `Reveal`, `Sparkle`, the sheet and the segmented indicator all read
   `reduceMotion` and hold still.
4. **The hero is the exception, not the rule.** One dark surface per screen at
   most (Home, and the observance cover). Everything else is paper.

### 9.3 New components

`Page`, `PageHeader`, `Aurora`, `Reveal`, `Tappable`, `Sparkle`,
`SegmentedControl`, `DateBadge`, `AppTabBar`, `SkeletonCard`, and a rewritten
`Card` / `Chip` / `Button` / `Sheet` / `TextField` / `StateView` /
`InlineBanner` / `DatePill` / `SectionHeader` / `OccasionCard`.

### 9.4 Imagery

`assets/illustrations/` holds three 640 pt JPEGs (145 KB total) drawn in the
palette for the empty states: dates, search, ideas. They are empty-state art
only — a photograph would imply the catalogue is photographic, and it is not.
