# Content, dates, and coverage

**Status:** the public half now has a real read path — a catalogue with structured date rules, a cache with an honest age, ranked search, and coverage measured against the countries the product says it covers. There is still no backend; the catalogue is a seed fixture behind an interface a remote source drops into.

The sample arrays are gone from the screens. `src/data/mock.ts` no longer exists.

## 1. What changed

| Before | Now |
| --- | --- |
| Five observances as `{ month, day }` | 27 records with structured rules: fixed, nth-weekday, Easter offset, lunar |
| Dates recomputed as "same month/day next year" | Rules computed per year, so Thanksgiving and Easter stay right in 2033 |
| Search was `name.includes(query)` | Ranked, accent-insensitive search across name, country, category, aliases, rule, description |
| Coverage was a paragraph saying "sample" | Coverage computed: countries covered, countries missing, verified vs provisional, undatable rules |
| Content read directly from an array | Cache-first load with a fetch stamp, versioning, and a stale banner |

## 2. The record

`src/domain/observance.ts`:

| Field | Type | Why |
| --- | --- | --- |
| `id` | `string` | Stable across releases; routes and cached links depend on it |
| `name` | `string` | The display name |
| `category` | `public-holiday \| religious \| awareness \| cultural \| commemoration` | Drives the filter chips and which ideas are suggested |
| `scope` | `international \| national \| regional` | Decides what counts as coverage (§6) |
| `countries` | `string[]` | ISO 3166-1 alpha-2. Empty for international days |
| `dateRule` | structured union | See §3 |
| `dateRuleText` | `string` | The rule in words a user can check against the computed date |
| `description` | `string` | What the day marks, not marketing copy |
| `verification` | `verified \| provisional` | Shown on the card, not buried |
| `sources` | `Source[]` | Name, type, and when an editor last checked |
| `aliases` | `string[]?` | Local names and spellings, so "Deepavali" finds Diwali |

## 3. Date rules

Four kinds, and one of them refuses to guess:

| Rule | Example | Computed by |
| --- | --- | --- |
| `fixed` | Human Rights Day, 10 December | Direct, clamped into the month (a 29 February rule becomes 28 February in common years) |
| `nth-weekday` | Thanksgiving, fourth Thursday of November; Memorial Day, *last* Monday of May | Weekday arithmetic from the first of the month; `nth: -1` counts from the end; a fifth Monday that does not exist returns `null` rather than rolling into the next month |
| `easter-offset` | Good Friday (−2), Easter Monday (+1), Mothering Sunday (−21) | Western and Orthodox computus, both implemented |
| `lunar` | Eid al-Fitr, Ramadan, Diwali, Hanukkah | **Not computed.** Returns `null` and a reason |

**Easter is computed both ways, and they are not the same algorithm.** Orthodox Easter uses the Julian computus plus the current 13-day offset; western Easter plus 13 days is wrong because the two methods differ in the lunar correction, not only in the calendar. Both are tested against published dates — western 2024‑03‑31, 2025‑04‑20, 2026‑04‑05, 2027‑03‑28; Orthodox 2024‑05‑05, 2025‑04‑20, 2026‑04‑12, 2027‑05‑02.

**A lunar date is never guessed.** Islamic dates depend on sighting or a local table; Hebrew and Hindu calendars are lunisolar and computed against rules this build does not carry. So those four records render with a "Lunar calendar" chip instead of a date, and the detail screen explains why. A calendar that invents a date is worse than one that states a gap — and this is also the record type most likely to be wrong by a day between countries, so silence is the honest default.

## 4. Cache and freshness

```
store flag "content_catalogue_v1"  ──►  snapshot  ──►  screens
            ▲
            └── refreshCatalog(): read bundle, stamp, persist
```

| Rule | Value | Why |
| --- | --- | --- |
| TTL | 7 days | Observance dates are stable for years, but review dates are not; a month-old review presented as current is the inaccuracy this product exists to avoid |
| Invalidation | `CATALOGUE_VERSION` mismatch | A seed change must not be masked by an old cache |
| Load order | Cache first, refresh behind it | No screen ever waits on content |
| Corrupt cache | Treated as absent | A broken flag must not brick Explore |
| Banner | `InlineBanner` tone `stale` on Home and Explore | Same component, same copy ("Showing dates from 9 days ago") |

`describeAge` rounds down, so 30 hours reads "1 day ago" — "1 day" for 30 hours looks like a bug to a user.

The stale state is reachable: open the app after a week without a refresh. It is not reachable *today* in a single session, which is the honest limitation of having no network.

## 5. Search

Ranked, not filtered. Every term must match somewhere, and matches are weighted:

| Match | Score |
| --- | --- |
| Exact name | 100 |
| Name prefix | 80 |
| Name contains | 60 |
| Alias | 45 |
| Country name | 40 |
| Category label | 30 |
| Date rule text | 20 |
| Description | 10 |

So "christ" returns Christmas before a commemoration that mentions Christians in its text, "nigeria" returns the two Nigerian national days, and "reveillon" finds New Year's Day through an alias. Normalisation strips accents and punctuation, so "Día" and "dia" are the same word. Empty results say *why* they are empty ("only the seeded countries are covered so far") rather than showing a blank list.

## 6. Coverage, measured the awkward way

The product promises global observances, so coverage is a number on screen, not a footnote:

```
20 known countries · 13 with national records · 7 with nothing yet
27 records: 13 international, 14 national · 21 verified, 6 provisional
4 records undatable (lunar rules)
```

**National and international records are counted separately, on purpose.** An international day recognised in twenty countries is *one* record — it is not coverage of those twenty countries. Counting it that way is how a catalogue of UN days convinces itself it covers Japan. The Explore coverage card lists the countries with nothing, by name, because that list is the roadmap.

`coverageStats()` is pure and tested: totals reconcile, every category is accounted for, and the missing list is real.

## 7. How a backend slots in

The seam is one function body. `refreshCatalog()` currently reads `BUNDLED_OBSERVANCES`; a remote source replaces that with a fetch and keeps everything above it:

```ts
// today
const payload = { fetchedAt: now.toISOString(), version: CATALOGUE_VERSION, observances: BUNDLED_OBSERVANCES, ideas: BUNDLED_IDEAS };

// tomorrow
const payload = await fetchCatalogue({ since: cached?.version });  // same shape
```

What the remote source must return, per record: `id`, `name`, `category`, `scope`, `countries`, `dateRule`, `dateRuleText`, `description`, `verification`, `sources[]`. Two fields do double duty as editorial metadata: `verification` is the review state, and `sources[].reviewed` is when it was last checked — the coverage panel and the stale banner both read them.

Supabase is the working candidate (docs/01 §7). The editorial pipeline it would serve is already specified as screens: ADM‑01 editorial queue, ADM‑02 observance editor, ADM‑06 regional coverage (`code-22`). Those are internal tools and stay out of the app bundle.

Offline behaviour needs no new code: the cache is written on every refresh, and a failed refresh leaves the previous cache in place with its age on screen.

## 8. Deliberately not built

| Not built | Why, and when |
| --- | --- |
| Editorial console | Content entry before a content pipeline is premature; ADM‑01/02/06 are designed, not coded |
| Lunar calendars | Needs sighting data or conversion tables per calendar, plus a per-country override |
| Substitute / observed holidays | "Boxing Day observed Monday 28th" is a rules engine of its own; the UK and US both need it, and getting it half-right misleads |
| Sub-national calendars | Nigerian state holidays, German Länder, Indian states — the model has no subdivision yet |
| Localisation | Names are English only; `aliases` is the hook for local names |
| Country personalisation | Onboarding (next) sets the user's country; filtering by it exists in search but nothing preselects it |
| Content notifications | The second notification prefix, on the reminder spine |

## 9. Verification

```bash
cd apps/mobile && npm run check
```

- 50 tests: 14 recurrence, 6 store, 10 reminder planning, 3 freshness, 17 observance (date rules, search ranking, coverage, fixture integrity).
- Fixture integrity is a test: every record has a source, a rule sentence, and valid country codes; every category and every rule kind is represented.
- `expo export` on android and web; the web preview serves the catalogue and the search.

**Not verified:** a real network source (there is none), and any country's actual holiday accuracy beyond the sources cited. The catalogue is a seed — the coverage panel says so, and the UI says so.

## 10. Next, in order

1. **Onboarding** — country → first content → first personal date → reminder permission. Sets the country that search and Home should filter by.
2. **Remote catalogue** — the `refreshCatalog` seam, with Supabase as the candidate, plus the editorial console behind it.
3. **Substitute holidays** — the first rule-engine expansion, because the UK and US both need it.
4. **Then** the remaining MVP screens from docs/04.
