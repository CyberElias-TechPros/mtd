# Content and coverage

The public half: the record, how dates are computed, the cache, search, and the
coverage claim. Replaces `13`, updated for the current catalogue: **1,051 records,
243 of 249 countries, every record with a URL — 45 read by a person, 1,004 imported
and provisional**.

---

## 1. The record

```ts
type Observance = {
  id: string;                                  // obs-human-rights-day
  name: string;
  category: 'public-holiday' | 'religious' | 'awareness' | 'cultural' | 'commemoration';
  scope: 'international' | 'national' | 'regional';
  countries: string[];                         // where it is a public holiday or officially kept
  dateRule: DateRule;
  dateRuleText: string;                        // the rule in words a user can check
  description: string;
  review: 'reviewed' | 'provisional';
  sources: Source[];                           // url is required, not optional
  aliases?: string[];
};
```

`sources[].url` is required by the type. A record whose source cannot be opened is
a rumour, and the compiler now refuses one.

## 2. The three promises, enforced by tests

`catalogue.test.ts` checks the catalogue against its own rules on every run:

1. **Every record cites an openable source.** ≥1 source, `https`, host on an
   allowlist (un.org, who.int, unesco.org, fao.org, en.wikipedia.org), no
   "pending"/"todo" strings.
2. **`reviewed` means a person read it.** A record whose date this build cannot
   compute is `provisional` — mechanically, not by memory.
3. **A small honest set.** Every computable rule resolves for 2026–2030; scope and
   countries agree; descriptions are prose; the bundle covers 243 of 249 ISO
   3166-1 codes and *says* it is 243 of 249, with 1,007 of the records marked
   provisional.

## 2a. The import, and why it is not Nager alone

The catalogue is two halves that meet in `mergeCatalogue`: what a person wrote and
read, and what a machine imported. The import was built for `date.nager.at`, and
that remains the source `docs/14` describes — but Nager was unreachable from the
build environment this catalogue was stuck in, and "wait for the network" is how a
catalogue stays at twenty countries for a quarter.

So the same two years are computed offline from **`python-holidays`** (MIT,
`github.com/vacanza/holidays`), which encodes official national rules in code, and
fed through the *same* rule inference and grouping as a live import:

```
python3 -m venv /tmp/venv && /tmp/venv/bin/pip install holidays
# (three lines of Python emit /tmp/holidays.json — see scripts/import-holidays.ts)
npm run catalogue:import -- --from=/tmp/holidays.json
```

What guarantees hold:

- **Attribution is exact.** Each record cites the library and its repository, with
  `type: 'Library — dates computed from official rules'`. It does not pretend to be
  a government page.
- **Every record is `provisional`.** A curated record with the same name wins, and
  the imported one is dropped by the merge rather than merged into it.
- **Lunar dates are not imported.** `holidays` marks them "(estimated)"; the
  importer drops them, because an approximation dressed as a fixed rule is worse
  than an absent record. 336 entries went this way, and the app's three `lunar`
  records stay the honest statement that these calendars are not carried.
- **A fifth weekday is allowed to be absent.** "Fifth Friday of April" has no date
  in some years; the record is kept and simply does not occur, and the dates page
  says "Not this year" rather than "Not computed".
- **Nothing runs in CI.** The output is committed: `catalogue/generated.json`,
  `src/content/catalogue.generated.ts`, `src/content/catalogue.countries.ts`. A
  dataset that changes under a build is not one a person can review.

Measured after the first import (2026-12-10): 20 → 244 countries, 48 → 1,051
records, 42 → 321 of 365 days carrying at least one record. `coverage:check` fails
if any of those go down.

## 3. Date rules

| Kind | Example | Notes |
| --- | --- | --- |
| `fixed` | 10 December | Month and day |
| `nth-weekday` | Fourth Thursday of November | `nth: -1` means last |
| `easter-offset` | Good Friday = −2 | Western and Orthodox computus |
| `lunar` | Eid al-Fitr, Diwali, Chinese New Year | **Not computed.** Reported, never guessed |

Orthodox Easter is not "western Easter plus 13": it is the Julian computus, then
shifted +13 days in this century. Both are tested for 2024–2027, and the code
says why.

A lunar rule produces `null` plus a reason in the UI: *"Islamic (Hijri) calendar
dates depend on observation or local tables, which this build does not carry
yet."* Three records are in that state today, and the coverage panel counts them.

## 4. Cache and freshness

The bundled catalogue is written into the store under `content_catalogue_v1` with
a fetch time, a version (`2.0.0`) and both records and ideas. Why cache bundled
data at all: the interesting behaviour is not the fetch, it is the **staleness**.
A snapshot that knows its own age is what lets the UI say *"showing dates from 9
days ago"* honestly, and it is the same code path a network source will use.

- TTL 7 days; a version mismatch invalidates; a corrupt cache is treated as absent.
- `stale` + `ageLabel` render as an `InlineBanner tone="stale"`, not a modal.
- A refresh that fails leaves the previous snapshot readable.

## 5. Search

A prebuilt index (`buildSearchIndex`) normalises name, country, category, aliases,
description and rule once per catalogue change; `searchIndex` then scans plain
strings on every keystroke. Accents and case are stripped (`día` matches `dia`),
all terms must match, and ranking is weighted: exact name 100, name starts-with
80, name contains 60, alias 45, country 40, category 30, rule 20, description 10 —
so "christ" returns Christmas before a text that merely mentions Christians.

The index is built when the catalogue changes, not when the query does, and
`observance.test.ts` asserts the indexed path and the wrapper return the same
order.

## 6. Coverage, measured the awkward way

- Counting counts **only national and regional records**. An international day
  recognised in twenty countries is one record, not coverage of twenty countries.
- The denominator is **the ISO 3166-1 assigned code list**, which is the key space
  the app actually uses. It was a literal `249` in the scripts and a different
  literal `195` (sovereign states) in the app — two numbers that disagreed, that
  nobody could check, and that made a country like Puerto Rico able to hold records
  and never count. The list now lives in `catalogue/iso-3166-1.json`, is generated
  by `npm run iso:list` from a public repository of the ISO table, and is the only
  place the number `249` exists; `ISO_3166_1_CODES.length` is what every figure
  divides by.
- **A code outside the list is a record, not a country.** Kosovo (`XK`) has
  holidays in the catalogue and no assigned ISO code, so it is reported as
  *outside ISO 3166-1* rather than added to the numerator — and the same line
  catches a typo in a country code, which would otherwise round away to nothing.
  The United Kingdom had the opposite problem: `python-holidays` ships both `GB`
  and `UK`, so the import counted it twice until the alias was folded.
- The panel reads *"243 of 249 countries"*, and the footer still says this is not a
  world almanac: the 1,004 imported records are provisional and the app says so.
- The gap list is still computed and shown when non-empty; a test proves it works
  by removing Japan from a copy of the catalogue and asserting Japan appears.
- It moved 13/20 → 20/195 → 235/249. The middle step is what a curated start looks
  like; the last one is what an import looks like, and the review status on every
  record is what keeps the difference visible.

## 7. What a reviewer should check before calling a record reviewed

1. Open every URL in `sources`; they are cited for the date and the description.
2. Confirm the date rule against the source's own wording, not a second-hand list.
3. Confirm the country list means "public holiday or officially kept", not
   "someone mentions it".
4. Check that the description would not embarrass the product in the country it
   describes — contested days name the contest (Australia Day, National Day of
   Spain, Mothering Sunday vs Mother's Day).
5. Lunar records stay `provisional` until a table exists; do not "fix" them with a
   guessed date.

`reviewed` is a claim about the source, not about global agreement: several of
these days are disputed, moved by local authority, or observed on a different date
by a minority, and the description says so where it matters.

## 8. How a backend slots in

`refreshCatalog()` in `contentRepository.ts` is the only function that reads the
bundle. A remote source replaces its body: fetch JSON, validate the record shape,
stamp `fetchedAt`, persist, emit. Nothing else in the app changes — screens read
the snapshot, not the bundle.

Deliberately stubbed: the editorial console, review history, per-record change
notices, translations, and media.

## 9. Deliberately not built

- **A global almanac of everything.** The failure mode this file exists to prevent
  is volume without provenance, and it is still prevented: every record keeps a
  source a person can open. What changed is the *target* — `docs/14` defines a
  closed universe (statutory holidays for all 249 countries, the ~180 UN days,
  and a named awareness list) and the pipeline that fills it. An imported record
  cites its source and stays `provisional` until a person reads it; it is never
  merged into "reviewed" by a script.
- **Lunar conversion tables.** They need data with a licence and a maintainer.
- **Live updates at runtime.** The bundle still ships in the binary and the app
  still talks to nobody by default. Currency comes from a *build-time* import
  (weekly pull request, human merge — `docs/14` §3), not a fetch on the device.
  A remote snapshot endpoint behind an opt-in toggle is the later, optional
  addition; today, deploying the app is how the catalogue updates.
- **Virtualised lists.** With 1,051 records the argument for `ScrollView` ("48 rows
  is faster than the bookkeeping") no longer holds: a filtered list can now be
  hundreds of rows. Explore still renders a country's own records, which is
  twenty-ish, but search results and "public holidays this month" are the cases to
  watch — `FlatList` is the next performance change, measured before it ships.

## 10. Verification status of this document

Everything above is checkable in the repository: `src/content/catalogue.ts`,
`catalogue.test.ts`, `domain/observance.test.ts`, `contentRepository.ts`. What is
**not** verified: rendering on a device, link rot after today, and whether each
description reads well to a native of the country it describes. Those need people,
and the file says so instead of implying otherwise.
