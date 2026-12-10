# Mark The Date — Design system foundation

**Status:** Foundation. Tokens are defined and contrast-verified; screens are not yet designed.
**Machine-readable source:** [`design/tokens.json`](../design/tokens.json)
**Depends on:** [screen inventory](04-screen-inventory.md) · [dual-core decision](06-dual-core-decision.md)

> **On the Stitch project:** I could not open `stitch.google.com/projects/17355624448584812507` — Stitch projects sit behind Google sign-in, and I will not sign in as you. §10 sets out exactly what to export so these foundations can be merged into your existing screens rather than replacing them.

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

Two themes, one semantic layer. Screens reference **semantic** tokens (`text.secondary`, `bg.surface`, `occasion.publicTint`), never raw hex, so a theme change is one file.

### Core palette

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg.canvas` | `#FDFBF8` | `#12100E` | App background — warm paper, not pure white |
| `bg.surface` | `#FFFFFF` | `#1B1815` | Cards, sheets, list surfaces |
| `bg.surfaceSunken` | `#EFEAE5` | `#0C0A09` | Wells, grouped list backgrounds |
| `text.primary` | `#14110F` | `#F5F1EC` | Body and headings |
| `text.secondary` | `#3A3532` | `#D9D2CB` | Supporting copy |
| `text.muted` | `#6B625C` | `#A39A93` | Metadata, timestamps |
| `border.default` | `#D6CFC9` | `#332E2A` | Cards, dividers |
| `brand.default` | `#4B45B8` | `#B8B3F0` | Primary actions, links |
| `brand.strong` | `#3A3596` | `#D5D2FA` | Pressed state, text on tint |
| `brand.tint` | `#E8E6FB` | `#2A2752` | Selected states, subtle fills |
| `accent.fill` | `#E9A13B` | `#E9A13B` | Celebration accents — **fills only** |
| `accent.text` | `#8A5200` | `#F3BE6A` | When accent must be text |
| `occasion.publicLabel` | `#0B5F59` | `#7FD8CF` | Public / discovery label |
| `occasion.publicTint` | `#DDF1EF` | `#0E2E2C` | Public chip background |
| `occasion.personalLabel` | `#5A2F92` | `#C9A9EE` | Personal / private label |
| `occasion.personalTint` | `#F0E8FA` | `#241636` | Personal chip background |
| `semantic.success` | `#1E7A46` | `#6FCF97` | Confirmed, saved, delivered |
| `semantic.warning` | `#8A5200` | `#F3BE6A` | Provisional, stale, needs attention |
| `semantic.danger` | `#B3261E` | `#F2938C` | Destructive, failed |
| `semantic.info` | `#1F5FA8` | `#8AB8EE` | Neutral information |

### Verified contrast

Computed, not asserted. WCAG 2.2 AA requires 4.5:1 for body text and 3:1 for large text and UI component edges.

| Pair | Ratio | Verdict |
| --- | ---: | --- |
| Body text on canvas | 18.2:1 | Pass AAA |
| Secondary text on canvas | 11.7:1 | Pass AAA |
| Muted text on canvas | 5.8:1 | Pass AA |
| Brand text on canvas | 9.6:1 | Pass AAA |
| Brand on canvas (UI/large) | 7.2:1 | Pass AA |
| Text on brand tint | 15.4:1 | Pass AAA |
| Accent text on canvas | 6.2:1 | Pass AA |
| Text on accent fill | 8.6:1 | Pass AAA |
| Public label on canvas | 7.3:1 | Pass AA |
| Public label on public tint | 6.4:1 | Pass AA |
| Personal label on canvas | 9.0:1 | Pass AA |
| Personal label on personal tint | 7.8:1 | Pass AA |
| Success on canvas | 5.2:1 | Pass AA |
| Warning on canvas | 6.2:1 | Pass AA |
| Danger on canvas | 6.3:1 | Pass AA |
| Info on canvas | 6.2:1 | Pass AA |
| Body text on dark canvas | 16.9:1 | Pass AAA |
| Body text on dark surface | 15.7:1 | Pass AAA |
| Muted on dark surface | 6.4:1 | Pass AA |
| Brand tint text on dark surface | 14.4:1 | Pass AAA |

**The rule that follows:** `accent.fill` is never used behind small text. Amber is a surface and an accent stroke; amber text only through `accent.text`.

### Public versus personal

Distinguished by **three** channels, never colour alone:

1. **Label** — the word "Public" or "Personal" in the chip, always present.
2. **Icon** — globe for public, person for personal.
3. **Treatment** — public uses an outline chip; personal uses a filled chip.

Under greyscale, and for a colour-blind user, the distinction survives. This is required by the accessibility plan and enforced in the component spec.

---

## 4. Typography

System fonts by platform, with a fallback stack that covers extended Latin, Arabic, Devanagari, and Ethiopic.

| Style | Size / line | Weight | Use |
| --- | --- | --- | --- |
| `display` | 34 / 40 | 600 | The date itself on Home; one per screen at most |
| `h1` | 28 / 34 | 600 | Screen titles |
| `h2` | 22 / 28 | 600 | Section headers, observance names |
| `h3` | 17 / 24 | 600 | Card titles, list group headers |
| `bodyLg` | 17 / 26 | 400 | Primary reading text |
| `body` | 16 / 25 | 400 | Default |
| `callout` | 15 / 21 | 400 | Secondary rows, chips |
| `caption` | 13 / 18 | 400 | Metadata, source lines |
| `overline` | 12 / 16 | 600, +0.8 tracking, uppercase | Band labels on Home — "TODAY IN THE WORLD" |

**Numerals:** tabular figures everywhere a date, count, or price appears, so columns and countdowns do not jitter.

**Text scaling rules**
- Scale with the OS setting up to **200%**; layouts reflow rather than truncate.
- `caption` and `overline` cap at 160% to protect dense rows.
- No fixed-height text containers anywhere. Minimum heights only.
- Buttons and chips grow with their label; the hit area never shrinks.

**Script-specific adjustments**
- Arabic, Hebrew, Urdu: line height +15%, right-to-left mirroring, logical properties only (`marginStart`, never `marginLeft`).
- Devanagari, Ethiopic: +1px optical size, avoid all-caps overline treatment.
- Yoruba, Igbo, Vietnamese: stacked diacritics — verify the fallback font renders combining marks without clipping, and give headings 2px extra line height.

---

## 5. Spacing, radius, elevation, motion

**Spacing** — 4-point scale: `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`. Screen gutter 16, card padding 16, section gap 24. Nothing uses a value outside the scale.

**Radius** — `6` (chips, inputs), `10` (cards), `14` (sheets), `20` (large surfaces), `999` (pills).

**Elevation** — light theme: soft, low-opacity shadows on cards and sheets. Dark theme: **no shadows**; depth comes from surface lightness (`#12100E` → `#1B1815` → `#262220`). Shadow-on-dark reads as dirt.

**Motion**

| Duration | Use |
| --- | --- |
| 120 ms | Micro feedback: press states, toggles |
| 180 ms | Standard transitions: screen content, list insertion |
| 240 ms | Sheets and modals |
| 320 ms | Ceiling. Nothing animates longer |

Easing standard `cubic-bezier(0.2, 0, 0, 1)`. **Reduced motion:** opacity cross-fades only — no translation, scale, or parallax. List transitions become instant.

---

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

## 10. Merging your Stitch designs

To upgrade your screens rather than replace them, export these and drop them into the workspace:

| Export | Why |
| --- | --- |
| **Screens as PNG** (each screen, not a contact sheet) | To match layout and visual identity |
| **HTML/CSS or code export**, if Stitch offers it for the project | Fastest route to real structure and real type/spacing values |
| **Figma file**, if the project links to one | Component-level work is faster from a file than from images |
| **Any palette or font choices already made** | So the tokens adapt to your direction rather than overwrite it |

Then the merge runs in this order:

1. **Extract your visual identity** — palette, type, imagery, tone — and map it onto the semantic tokens in §3.
2. **Verify contrast** on every pair your palette introduces; adjust the value, not the rule.
3. **Add the states your screens will not have** — loading, empty, error, offline, stale, permission denied, destructive confirmation.
4. **Add the dual-core Home** — today in the world, coming up for you, and where they intersect.
5. **Enforce the public/personal distinction** across three channels, not colour.
6. **Check text scaling at 200%** and RTL mirroring.
7. **Only then** build screens, in the order from §8.

What I will not do is recreate your design visually and call it merged — that produces a lookalike with none of the system underneath. If the exports are not available, the honest options are to design from this foundation (§8 order) or to wait for the exports.

---

## 11. Open questions

1. **Does the Stitch direction have a brand colour already?** If so, the palette in §3 is replaced, not decorated — one accent, verified for contrast.
2. **Is there a logo and wordmark?** "Mark The Date" is long for a tab bar; the mark needs a compact form (the `date` glyph or `MTD`), decided once.
3. **Serif or sans for the display style?** A serif display would differentiate visually from calendar utilities; it also needs extended-Latin coverage for diacritics.
4. **Illustration or photography?** Illustration is culturally safer and cheaper to license; photography implies a stock-library cost and representation decisions.
5. **Does dark mode ship in Release 1?** The tokens support it; shipping it doubles visual review, so decide explicitly rather than by default.
6. **Density default** — comfortable, with compact as a setting? That is the recommendation.
