# Responsive strategy — one product, two shells

**Decision:** the mobile app is the product of record. The web export is a second shell for the same product, specified here and **not built yet**. Nothing in the scaffold changes shape until the conditions in §7 are met.

Batch 2 of the Stitch export (`code-16` … `code-28`, `design/stitch/`) is a desktop set: a persistent 256 pt left sidebar, a `max-w-5xl` content stage, `lg:` breakpoints and three-column grids. Batch 1 was a phone set: `max-w-md`, a sticky app bar, and a five-tab bottom bar. Both use the **same theme file** (`f074476e80`), the same palette, the same type scale, and — importantly — the same information architecture: the sidebar's six items are Home, Calendar, Explore, My Dates, Ideas, Settings, which is the mobile tab order plus Settings.

That is the useful finding. The export is not two designs; it is one design in two shells. So this document fixes the contract between them and says, explicitly, what waits.

## 1. Why mobile stays the product of record

| Reason | Consequence |
| --- | --- |
| The product's job happens in the moment: a birthday on the way to work, a commemoration you did not know about | The phone is where the reminder and the widget live |
| Personal data is local-first and private by default (docs/01) | Fewer surfaces to secure while the model is still being proven |
| Accounts, sync, and RSVP on web all presuppose a backend that does not exist yet | Building the shell first would mean building it twice |
| One reviewed visual language, honed at 360 px, is a better base than two half-reviewed ones | Divergence is prevented by not creating the second surface too early |

The web shell is **not** demoted. It is sequenced: it is the right home for the editorial console (`code-22`), the coverage dashboard, account and sync management (`code-16`), and RSVP for a host sitting at a desk. Those arrive with the features that need them.

## 2. The shell contract

Tokens live in [`design/tokens.json`](../design/tokens.json) under `layout`, mirrored in `apps/mobile/src/theme/tokens.ts` as `layout`.

| Property | Mobile (built) | Web (specified) |
| --- | --- | --- |
| Navigation | Bottom tabs, 5 destinations + Settings in the app bar | Persistent left rail, 256 pt, six items, `rounded-full` active pill |
| Content width | 448 pt maximum, 24 pt margins | 1024 pt stage, centred, 24 → 32 pt margins |
| Structure | Single column | 1 / 2 / 3 columns by breakpoint |
| Overlays | Bottom sheets | Centred modals, max 560 pt |
| Density | Comfortable, 48 pt targets | Compact rows allowed, 40 pt minimum, pointer affordances |
| Typography | Same scale, display capped at 2.0× | Same scale, no dynamic-type cap needed |
| Density of detail | Progressive: card → detail route | Master–detail: list and detail side by side at ≥ 1024 pt |

Shared, unchanged, in both: colour tokens, type scale, radius, spacing, motion, icon set, component APIs (`Card`, `Chip`, `Button`, `DatePill`, `SectionHeader`, `StateView`, `InlineBanner`). The shell changes *arrangement*, never *language*.

## 3. Breakpoints

| Name | Width | Sidebar | Columns | Notes |
| --- | --- | --- | --- | --- |
| `compact` | 0–767 | Hidden, drawer on demand | 1 | This is the whole app today. Same layout as mobile web. |
| `medium` | 768–1023 | Visible, 256 pt | 2 | Sidebar is persistent; detail views still push. |
| `expanded` | 1024–1279 | Visible, pinned | 3 | Master–detail splits: calendar + day panel, list + detail. |
| `wide` | ≥ 1280 | Visible, pinned | 3, stage stops at 1024 | Margins absorb the remainder; no full-bleed stretch. |

Rules that follow from these:

1. **No horizontal scroll, ever.** If content does not fit at `compact`, it is a component problem, not a viewport problem.
2. **Reading measure is capped at 448 pt** even when the stage is 1024 — body text gets a column, not the full width.
3. **Touch targets do not shrink with the pointer.** Web gets 40 pt minimum rows, never 32.
4. **One breakpoint changes structure per breakpoint**, not five. Three transitions is the budget.

## 4. What the web set adds that the app does not have

| Web screen | Adds | Where it lands |
| --- | --- | --- |
| `code-16` Accounts, Sync & Conflicts | Per-device sync status, conflict resolution, session list | V1, gated on accounts (ACC-01…ACC-12) |
| `code-19` Help, Reports & Privacy Centre | Report a correction, privacy centre, coverage transparency | V1 web; report route is MVP-neutral |
| `code-22` Internal Editorial & Coverage | Editorial queue (ADM-01), regional coverage (ADM-06), observance editor (ADM-02) | Internal tool, not a user surface |
| `code-23` Onboarding & Setup | Personalise your almanac: country, interests, first dates | Maps to ONB-01…ONB-09; mobile equivalent is batch 1's `code-9` |
| `code-26` Shared Occasion & Guest RSVP | Host view of a shared occasion and guest list | V1, follows docs/07 |
| `code-27` Sign in to sync | Account creation and sign-in | V1, and only after local-first value is proven |

None of these are MVP-blocking. They change the roadmap only in that the web shell now has a defined scope for V1 instead of being an open question.

## 5. States, which batch 2 finally designs

`code-15` (Android system & edge states) and `code-28` (web system, offline, empty) are the gap batch 1 left. They are merged into the app as real components rather than mock screens:

| State | Component | Where it renders now |
| --- | --- | --- |
| Offline, dismissible | `InlineBanner` tone `offline` | Any screen with remote content (preview: Settings → System states) |
| Stale cache | `InlineBanner` tone `stale` | Observance content older than the refresh window |
| Empty My Dates | `StateView` + action | `MyDatesScreen` when the list is empty; first run |
| No search results | `StateView` | Search (state built; results wait on the index) |
| Service error | `StateView` tone `offline`, with a code | Content screens |
| Sync conflict | `StateView` tone `error`, two explicit choices | V1 accounts |
| Permission denied | `StateView`, neutral | Notifications, contacts |

Three corrections to the export's treatment, applied in code:

1. **Consequence, not just condition.** "You're offline" alone makes people force-quit; naming what still works does not.
2. **Announcement severity matches the event.** Errors use `alert`; lost connectivity uses `summary` (polite), because it should not interrupt a reading position.
3. **Colour is never the only signal.** Provisional amber on cream is 2.1:1; the icon and the wording carry the state.

## 6. What we deliberately did not copy

| In the export | Decision | Why |
| --- | --- | --- |
| "Sign in to sync" as a top-level sidebar item | Deferred to V1 | It makes accounts look like the entry point to a product that works without them |
| Three-column dashboard on web Home | Not specified for build | It duplicates the mobile Home's three bands; the extra column would hold nothing at this stage |
| Sidebar item styling with `rounded-full` active pill | Adopted for web only | The mobile tab bar has no room for it; the token set keeps the shape, the shell decides |
| Editorial console as a "screen" | Reclassified as internal tool | It is a staff surface; it belongs behind auth, not in the user's app |
| Duplicated Home, Calendar, Ideas at web scale | Merged into one component map | Same IA, same components, different arrangement — no forked components |

## 7. Conditions for building the web shell

The shell is built when, and only when:

1. There is a persistent data layer worth syncing (local database + a remote store), so Accounts and Sync have something to manage.
2. Content exists in a queryable index: web Home, Explore, and Calendar are content-first and look empty without it.
3. The editorial console is needed — i.e. content is being entered by someone who is not a developer.
4. Reminders are shipped on mobile, because the web shell has no notification story of its own.

Until then, Expo's web target remains a **preview** of the mobile app (same code, `compact` layout), which is exactly what it is today. That keeps one layout honest instead of shipping a second one unverified.

## 8. Open questions

1. **Is the web shell a marketing surface as well as the app?** If yes, it needs a public route map (product, coverage, privacy) that is not part of the app IA.
2. **Does RSVP live on web only?** Guests will open a link on a phone. If the host view is web-only, the guest view must still be a responsive page, which means the shell is needed earlier than V1.
3. **Sidebar or top nav at `expanded`?** Six destinations fit a rail comfortably; a horizontal bar would free 256 pt of width but lose persistence.
4. **Does the editorial console share the design system?** Recommended yes — same tokens, denser rows — but it should not ship in the app bundle.
