# 14 — Every day, in every country, and how it stays true

Two questions: can the app hold every day event in every country, and how does it
keep knowing the latest without somebody editing a file by hand? The second is
the harder one, and its answer decides the first.

Measure first. `npm run coverage` reads the shipped catalogue and reports it:

```
records in the catalogue           48
  international                    22
  national                         26
citing a source                    48/48
read by a person (reviewed)        45/48
provisional                         3
dates we cannot compute (lunar)     3

days of the year with a record     42/365
days with nothing at all           323/365
  emptiest months                  07: 29 empty · 05: 28 empty · 08: 28 empty

countries in the app               20
countries with zero records        none
ISO 3166-1 countries covered       20/249 (8%)
thinnest five                      JP=4 PK=4 EG=5 ET=6 US=7
```

That is the honest position: **42 days of 365, 20 countries of 249, 8%.** Nothing
is broken — this is the curated start `docs/06` describes — but it is not "every
day event in every country", and no amount of editing gets there. The rest of
this file is about why, and what does get there.

---

## 1. There is no service that has this

Before choosing one, the shape of the problem: "a day event" is four different
kinds of thing with four different sources, and only one of them is a dataset.

| Kind | Example | Who fixes the date | Is there an API? |
|---|---|---|---|
| **Statutory public holidays** | Independence Day, Easter Monday | Governments, by law; some announced yearly | **Yes** — see §2 |
| **UN international days** | World Cancer Day, Human Rights Day | The UN General Assembly | No API, but a stable index page |
| **Religious observances** | Eid al-Fitr, Diwali, Chinese New Year | Local sighting or a religious authority | **No** — cannot be computed |
| **Awareness / commercial** | Valentine's, Black Friday, National Dog Day | Nobody in particular | No, and it is unbounded |

The fourth row is why "every day event in every country" is not a target anybody
can hit. There are thousands of unofficial days, invented every month, most of
them marketing. A product that claims all of them is a product that is wrong
everywhere. `docs/06` §9 already made this call — "a global almanac: 5,000
records with no source is the failure mode this file exists to prevent" — and
this document does not overturn the principle. It overturns the number.

**The defensible universe**, which is what the pipeline should be measured
against: statutory holidays of all 249 ISO countries, the ~180 UN international
days, and a named, sourced list of awareness days. That is finite, checkable, and
about 2,500 records — fifty times today's catalogue and still smaller than a
single city's event feed.

---

## 2. What exists to pull from

Checked against the registries rather than remembered:

| Source | What it holds | Licence | Freshness | Verdict |
|---|---|---|---|---|
| **[Nager.Date](https://github.com/nager/Nager.Date)**, `date.nager.at` | Public holidays, **200+ countries**, JSON API and an offline dataset | **MIT** | Pushed 2026-12-11 — maintained daily | **Primary.** The licence is the deciding factor: MIT means no obligation attaches to the app or to what we derive. |
| **[python-holidays](https://pypi.org/project/holidays/)**, 0.110 | "Open World Holidays Framework" — very wide coverage including subdivisions, and it *computes* movable feasts | **MIT — verified 2026-12-10**: the 0.110 wheel declares `License-Expression: MIT` (the earlier note said metadata declared nothing; that was wrong) | Active | **Ingested** on 2026-12-10 as the offline path when Nager is unreachable — 244 countries, 1,051 records, all `provisional`. See `docs/06` §2a and `apps/mobile/scripts/import-holidays.ts`. |
| **[date-holidays](https://www.npmjs.com/package/date-holidays)**, 4.0.1 | 200+ countries with subdivisions, npm | **(ISC AND CC-BY-SA-4.0)** | Active | **Avoid as a data source.** CC-BY-SA is share-alike: it attaches to the derived dataset. Fine for a hobby project; a licensing question for a paid app. |
| **[un.org/en/observances](https://www.un.org/en/observances)** | The ~180 official UN days, one stable page each | UN terms, attribution | Changes a few times a year | **Parse it.** No API, but the slugs are stable and the app already cites `un.org/en/observances/<slug>` — the same URLs become the ingestion input. |
| **[Wikidata](https://query.wikidata.org)** (SPARQL) | Tens of thousands of commemorations, with country, inception and a "day of the year" property | CC0 | Continuously | **Discovery only.** Excellent for finding a day we lack; the date rule and the source still need a human. |
| **[Wikipedia: list of minor secular observances](https://en.wikipedia.org/wiki/List_of_minor_secular_observances)** | The unbounded tail | CC-BY-SA | Continuously | **Ideas queue**, never a feed. |

Two things no source solves, and the model already says so: **lunar dates** are
fixed by sighting (the app has a `lunar` rule that reports rather than guesses —
3 records today), and **one-off government proclamations** (an election day, a
national mourning) are news, not data. Both stay `provisional` until a person
confirms them.

---

## 3. The pipeline: ingest at build time, never at runtime

The app's promise is that it works on a plane and talks to nobody. That does not
change: **the transport is a build step, not a feature.**

```
  Nager.Date (MIT) ─┐
  un.org index ─────┼─► scripts/catalogue/sync.ts ─► catalogue/generated.json
  curated records ──┘         │                        (source, retrievedAt, licence)
                              ├─ diff against the shipped snapshot
                              └─► pull request: "12 new, 3 changed, 0 removed"
                                        │
                                    a person reviews (admin console)
                                        │
                                   merge → deploy → the app bundles it
```

Why build-time and not `fetch()` in the app:

1. **The CSP allows one origin.** `connect-src 'self' https://api.mtd.name.ng` —
   the browser cannot reach `date.nager.at` without weakening a header that is
   also a privacy claim.
2. **A stale catalogue must be a fact the app can see.** `contentRepository`
   already stamps a fetch time and renders "showing dates from 9 days ago".
   A build-time snapshot has a version; a runtime fetch has a cache bug.
3. **A bad import must not reach a user silently.** A pull request can be read.
   A background fetch cannot.

### What each piece is

- **`catalogue/generated.json`** — the machine-owned half. Every record carries
  `sourceUrl`, `retrievedAt`, `licence` and `rule`. Never hand-edited.
- **`catalogue/curated.ts`** — the human half, today's 48 records, which win on
  conflict. A generated record never overwrites a reviewed one; it can only add.
- **The merge** produces the file the app already imports, so nothing downstream
  changes: same `Observance` type, same `CATALOGUE_VERSION` bump, same tests.
- **The review gate** is the `catalogue_reviews` table (`record_id`,
  `review_due_at`, `status`, `reviewer` — it exists in the database and holds
  **0 rows** today, because nothing has ever asked it for a decision). New and
  changed records land here; the console at `/admin` shows the diff; approving
  flips `review: 'provisional'` → `'reviewed'`.
- **The schedule** is a GitHub Action, weekly: run sync, diff, open a PR. Cheap,
  free, and the failure mode is an unmerged PR rather than a wrong date in
  someone's calendar. A yearly job re-reads the UN index, which changes rarely.
- **The alarm** is `GET /api/health` plus the Settings age label: if the snapshot
  is older than 90 days, say so. A catalogue that quietly rots is the failure
  this whole document exists to prevent.

### If the catalogue ever needs to update without a store release

`/api/catalogue` returning the snapshot with an `ETag`, behind an **opt-in
toggle** like the other two network switches, is a small addition later: the
repository is already shaped for it (`docs/06` §8), and the privacy page's
phrasing — "until you switch one of them on, the app makes no request at all" —
stays literally true. Design it when the bundle is the bottleneck, not before.

---

## 4. What this changes about the product

Honest consequences, because they are real and someone has to weigh them:

- **Size.** 2,500 records is roughly 400 KB of JSON before compression —
  acceptable, but the `ScrollView` in My Dates becomes a `FlatList` at the same
  time (`docs/06` §9 already paired those two changes).
- **Review load.** Imported records enter as `provisional`. If every one needs a
  human before release, the gate becomes the bottleneck and people click approve
  without reading — worse than no gate. The rule that keeps it honest: **an
  imported record states its source and stays provisional forever unless a person
  read the primary source**; the UI shows the difference, which it already does.
- **Wrong dates are worse than missing ones.** A missing day is a gap; a wrong
  day is a reminder on the wrong morning. Every import must be diffed against
  what shipped, and a *changed* date — not a new one — is the case that deserves
  the most scrutiny.
- **Localisation.** Names arrive in English. "Eid al-Fitr" in Lagos, "Aïd el-Fitr"
  in Dakar, "İftar Bayramı" in Istanbul. The `aliases` field exists for this; the
  first release can be English-only and say so.

---

## 5. Order of work

| Phase | Work | Result |
|---|---|---|
| **1** | `catalogue/` layout, Nager adapter, merge with curated, provenance fields, diff PR, coverage script in CI | ~200 countries of statutory holidays, every record sourced. Coverage 8% → ~85% of countries |
| **2** | UN index parser, `catalogue_reviews` wired to `/admin`, provisional/reviewed flow | The ~180 international days, reviewed rather than imported |
| **3** | Wikidata discovery queue, `FlatList` + pagination, optionally `/api/catalogue` | The long tail, as suggestions a person accepts |
| **4** | Lunar tables from a licensed per-country source; "announced" state | Eid, Diwali, Chinese New Year computed honestly, or labelled |

Phase 1 is the one that answers the question asked. Phases 2–4 make the answer
survive contact with a Kenyan, a Japanese and a Turkish user.

---

## 6. What has landed

Phase 1, built and running, with the honest line drawn where the sandbox ended:

| Piece | Where | State |
|---|---|---|
| Rule inference — dates → `fixed` / `easter-offset` / `nth-weekday`, or **null** | `src/catalogue/rules.ts` | done, tested |
| Nager adapter — validation that refuses rather than coerces | `src/catalogue/nager.ts` | done, tested |
| Merge — curated wins, imports may only add | `src/catalogue/merge.ts` | done, tested |
| Diff — changed dates first, additions second | `src/catalogue/diff.ts` | done, tested |
| CLI — two years per country, retries, fixture mode, `--check` | `scripts/catalogue-sync.ts` | done, tested end to end |
| Weekly pull request | `.github/workflows/catalogue.yml` | done |
| App wiring — `BUNDLED_OBSERVANCES` is now the merge | `src/content/catalogue.ts` | done |
| Country names, imported from the same publisher as the dates | `src/content/catalogue.countries.ts` | done |

Fourteen tests cover it, including one that runs the CLI twice over recorded
fixtures and asserts the second run is a no-op — because a sync that reports a
change every week is a pull request nobody reads.

```bash
npm run catalogue:sync      # the 20 declared countries, next year and the next
npm run catalogue:sync -- --all        # every country Nager publishes
npm run catalogue:check     # exit 2 if the snapshot would change
```

**What is deliberately not done yet, and why it is not a detail:**

**Country names are imported, not curated.** `AvailableCountries` from the same
publisher as the dates is read on every run and written to
`src/content/catalogue.countries.ts`, so a country can never be named by a
source that disagrees with its holidays. Only codes the snapshot actually uses
are named — Poland is in the fixture and rightly absent, because no Polish
record exists yet. Curated names still win: `COUNTRY_NAMES` spreads the imported
list first and the hand-written one second. A code that neither list names still
renders as the code, which sends a reader to a map instead of showing a blank.
A failure fetching names costs the names and not the import — there is a test
for exactly that.

1. **The first real import has not run.** This sandbox cannot reach
   `date.nager.at`; only GitHub and the package registries are open. The fetch
   path is therefore exercised against fixtures, not the live API. The first
   scheduled run is the first real one — watch that PR.
2. **The review gate is not wired to `/admin`.** `catalogue_reviews` exists and
   holds zero rows; the console does not yet list the diff. Until it does, the
   gate is the pull request itself, which is a real gate — just not the one
   described in §3.
3. **The UN index parser is unbuilt.** ~180 international days are the next
   adapter, and it has the same shape as Nager's, which is why the pipeline was
   built generic: `normalise → group → merge → diff`.
4. **Coverage was already measured against the world, not the seed list.** Going
   to change the denominator turned up that it is `COUNTRIES_IN_WORLD` (195 UN
   member states) and has been all along — the register's guess was wrong. The
   real gap was names: `coverageStats` was handed `COUNTRIES`, so an imported
   `PL` would have appeared in the per-country list as `PL` while the curated
   names showed in full. Fixed by handing it `ALL_COUNTRIES` — curated first,
   imports after. The catalogue test now allows an imported record to name a
   country the curated list has never heard of, and still refuses to let a
   *reviewed* record do it.

---

## 7. How to check any of this

```bash
cd apps/mobile && npm run coverage        # the numbers in §1, for any year
npm run coverage 2028                     # what next year will look like
```

The script reads `src/content/catalogue.ts` and computes every record's dates for
the year, so the "days with nothing" figure moves when the catalogue does. It
exits 0 either way: an empty day is not a test failure, it is the roadmap.
