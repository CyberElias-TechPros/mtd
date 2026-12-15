---
name: data-pipeline
description: Import third-party data without importing its mistakes — validate, refuse, diff, and keep provenance and licences attached. Use when adding a source, changing catalogue-sync, or deciding whether an import may be published.
---

# Data pipeline

Harmonised from data-quality frameworks, dbt transformation patterns, Airflow DAG
patterns and validation suites. The batch-processing machinery is irrelevant here;
the quality discipline is not.

## Consensus

1. **Validation is a gate, not a warning.** A record that fails validation is
   dropped and counted, never coerced into shape. `normalise()` returns
   `rejected[]` for exactly this reason.
2. **Idempotent by construction.** Running the same import twice must produce the
   same output; the pipeline reports "unchanged" rather than a diff. A pipeline
   that always diffs is a pipeline nobody reviews.
3. **Diff before publishing, and treat change differently from addition.** New
   records are cheap to accept; changed records (a date moved) are the ones that
   break a user's reminder. The PR body leads with changes.
4. **Provenance travels with the data.** Every imported record carries its URL,
   retrieval date, and dataset — and `review: 'provisional'` until a person reads
   the source.
5. **Licence is a data property.** Before ingesting, know whether the licence
   permits the derived use. MIT (Nager.Date) asks nothing; CC-BY-SA attaches to
   what you build from it.
6. **Measure coverage, don't assert it.** `npm run coverage` computes days and
   countries from the records themselves.

## Where the sources disagree

- **Schema-on-read vs schema-on-write.** Big-data patterns favour flexible shapes.
  **Call:** strict validation at the boundary — the app's model is small and the
  type is the contract.
- **Retry everything.** Airflow patterns retry aggressively. **Call:** retry
  transient HTTP errors with backoff (3 attempts, capped), never retry a
  validation failure.
- **Store raw + transformed.** Upstream keeps bronze/silver/gold layers. **Call:**
  keep one snapshot plus the source URL — the source can be re-fetched, and a
  second copy is a second thing to be wrong.

## In this repo

- `scripts/catalogue-sync.ts` — CLI: `--year`, `--country`, `--all`, `--check`,
  `--fixture`. Two years are fetched because a rule cannot be inferred from one.
- `src/catalogue/{nager,rules,merge,diff}.ts` — validation, rule inference,
  precedence, change detection. All pure, all tested.
- `src/catalogue/__fixtures__/` — recorded shapes, including a malformed row and a
  sighting-based holiday that must be refused.
- Generated files (`src/content/catalogue.generated.ts`, `catalogue.countries.ts`)
  are never hand-edited.

## Checklist

- [ ] Bad input is rejected with a reason, and the count is reported.
- [ ] Second run is a no-op (`--check` exits 0).
- [ ] Changed records are surfaced separately and first.
- [ ] Provenance and licence recorded on every record.
- [ ] Coverage re-measured and the number stated honestly.
