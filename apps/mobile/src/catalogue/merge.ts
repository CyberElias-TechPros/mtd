/**
 * Curated wins.
 *
 * Two catalogues exist: the records a person wrote and read, and the records
 * a machine imported. The merge rule is one sentence — **an import may add, it
 * may never overwrite** — because the imported record is by definition one
 * nobody has checked, and the curated one carries a source somebody opened.
 *
 * A duplicate is not an id collision. "Christmas Day" imported from nine
 * countries does not share an id with `obs-christmas`, so the check is on what
 * the record *means*: same name, same date rule, overlapping countries.
 *
 * A shadowed import is **trimmed, not dropped** — this is the part that was
 * wrong and cost twelve countries their whole catalogue. The curated
 * `obs-christmas` names 20 countries; the import named 200, and dropping the
 * import "because a curated record exists" threw away the other 180, so a
 * Swiss user found nothing on 25 December and the coverage panel said the
 * country had no records. Now the overlap is subtracted: the curated record
 * keeps its countries, and the import keeps the rest, with its own provisional
 * review status and its own source. Neither record claims the other's work.
 */
import type { Observance } from '../domain/observance.ts';
import { ruleKey } from './rules.ts';

export type MergeStats = {
  curated: number;
  imported: number;
  added: number;
  /** Every country in the import was already named by a curated record. */
  shadowed: number;
  /** Partly shadowed: the import survived with the remaining countries. */
  trimmed: number;
  /** Same id both sides: the curated record kept its place. */
  replaced: number;
};

export type MergeResult = {
  merged: Observance[];
  stats: MergeStats;
};

function meaningKey(record: Observance): string {
  return `${record.name.trim().toLowerCase()}|${ruleKey(record.dateRule)}`;
}

function overlaps(a: readonly string[], b: readonly string[]): boolean {
  if (a.length === 0 || b.length === 0) return true;
  return a.some((code) => b.includes(code));
}

/**
 * The same record, claiming fewer countries.
 *
 * The description names its countries and the sources are per-country URLs, so
 * trimming the list without rewriting both would leave a record that says
 * "a public holiday in CH, DE" while citing Germany.
 */
function narrowTo(record: Observance, countries: readonly string[]): Observance {
  const named =
    countries.length <= 6
      ? countries.join(', ')
      : `${countries.slice(0, 5).join(', ')} and ${countries.length - 5} more`;
  const sentence = `A ${record.category === 'public-holiday' ? 'public holiday' : 'commemoration'} in ${named}.`;
  const description = record.description.replace(/^A [^.]*\./, sentence);
  const sources = record.sources.filter((source) =>
    countries.some((country) => source.name.includes(country)),
  );
  return {
    ...record,
    countries: [...countries],
    description: description === record.description ? `${sentence} ${record.description}` : description,
    sources: sources.length > 0 ? sources : record.sources.slice(0, 1),
  };
}

export function mergeCatalogue(curated: readonly Observance[], imported: readonly Observance[]): MergeResult {
  const curatedIds = new Set(curated.map((record) => record.id));
  const curatedMeanings = curated.map((record) => ({ key: meaningKey(record), countries: record.countries }));

  const merged: Observance[] = [...curated];
  const stats: MergeStats = {
    curated: curated.length,
    imported: imported.length,
    added: 0,
    shadowed: 0,
    trimmed: 0,
    replaced: 0,
  };

  for (const record of imported) {
    if (curatedIds.has(record.id)) {
      stats.replaced += 1;
      continue;
    }
    const key = meaningKey(record);
    const shadowedBy = curatedMeanings.find(
      (candidate) => candidate.key === key && overlaps(candidate.countries, record.countries),
    );
    // A curated record that names no countries is an international one: it does
    // not claim a country (see `coverageStats`), so there is nothing to subtract
    // and the import is shadowed exactly as before.
    if (shadowedBy && shadowedBy.countries.length > 0) {
      const remaining = record.countries.filter((country) => !shadowedBy.countries.includes(country));
      if (remaining.length === 0) {
        stats.shadowed += 1;
        continue;
      }
      merged.push(narrowTo(record, remaining));
      stats.trimmed += 1;
      continue;
    }

    if (shadowedBy) {
      stats.shadowed += 1;
      continue;
    }
    merged.push(record);
    stats.added += 1;
  }

  merged.sort((a, b) => a.id.localeCompare(b.id));
  return { merged, stats };
}
