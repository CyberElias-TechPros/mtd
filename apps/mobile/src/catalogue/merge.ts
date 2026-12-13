/**
 * Curated wins.
 *
 * Two catalogues exist: the 48 records a person wrote and read, and the records
 * a machine imported. The merge rule is one sentence — **an import may add, it
 * may never overwrite** — because the imported record is by definition one
 * nobody has checked, and the curated one carries a source somebody opened.
 *
 * A duplicate is not an id collision. "Christmas Day" imported from nine
 * countries does not share an id with `obs-christmas`, so the check is on what
 * the record *means*: same name, same date rule, overlapping countries. That
 * record is dropped and counted as shadowed, so the sync can say "1,900 added,
 * 41 already curated" rather than quietly doubling the list.
 */
import type { Observance } from '../domain/observance.ts';
import { ruleKey } from './rules.ts';

export type MergeStats = {
  curated: number;
  imported: number;
  added: number;
  shadowed: number;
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

export function mergeCatalogue(curated: readonly Observance[], imported: readonly Observance[]): MergeResult {
  const curatedIds = new Set(curated.map((record) => record.id));
  const curatedMeanings = curated.map((record) => ({ key: meaningKey(record), countries: record.countries }));

  const merged: Observance[] = [...curated];
  const stats: MergeStats = {
    curated: curated.length,
    imported: imported.length,
    added: 0,
    shadowed: 0,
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
