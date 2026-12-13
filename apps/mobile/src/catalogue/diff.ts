/**
 * What changed between two snapshots.
 *
 * This exists because of one asymmetry: **a new holiday is a gift, a changed
 * holiday is a suspect.** A record that appears gives somebody a day they did
 * not have. A record whose date moves puts a reminder on the wrong morning,
 * which is worse than having no reminder at all — so the pull request the sync
 * opens leads with the changes, and the reviewer is expected to look at those
 * first and at the additions second.
 */
import type { Observance } from '../domain/observance.ts';
import { ruleKey } from './rules.ts';

export type RecordChange = {
  id: string;
  fields: string[];
};

export type SnapshotDiff = {
  added: Observance[];
  removed: Observance[];
  changed: RecordChange[];
  /** Nothing to review: the import is identical to what already ships. */
  empty: boolean;
};

function fingerprint(record: Observance): Record<string, string> {
  return {
    name: record.name,
    rule: ruleKey(record.dateRule),
    category: record.category,
    scope: record.scope,
    countries: [...record.countries].sort().join(','),
    review: record.review,
  };
}

export function diffSnapshots(previous: readonly Observance[], next: readonly Observance[]): SnapshotDiff {
  const before = new Map(previous.map((record) => [record.id, record]));
  const after = new Map(next.map((record) => [record.id, record]));

  const added = next.filter((record) => !before.has(record.id));
  const removed = previous.filter((record) => !after.has(record.id));
  const changed: RecordChange[] = [];

  for (const [id, record] of after) {
    const was = before.get(id);
    if (!was) continue;
    const a = fingerprint(was);
    const b = fingerprint(record);
    const fields = Object.keys(b).filter((field) => a[field] !== b[field]);
    if (fields.length > 0) changed.push({ id, fields });
  }

  changed.sort((a, b) => a.id.localeCompare(b.id));
  return {
    added: added.sort((a, b) => a.id.localeCompare(b.id)),
    removed: removed.sort((a, b) => a.id.localeCompare(b.id)),
    changed,
    empty: added.length === 0 && removed.length === 0 && changed.length === 0,
  };
}

/** The body of the pull request, in the order a reviewer should read it. */
export function describeDiff(diff: SnapshotDiff, meta: { years: number[]; generatedAt: string }): string {
  const lines: string[] = [
    `Catalogue import — ${meta.years.join(' and ')}`,
    '',
    `Generated ${meta.generatedAt} by \`npm run catalogue:sync\`.`,
    '',
    `- **changes:** ${diff.changed.length} (read these first — a moved date is a reminder on the wrong morning)`,
    `- **added:** ${diff.added.length}`,
    `- **removed:** ${diff.removed.length}`,
  ];

  if (diff.changed.length > 0) {
    lines.push('', '### Changed', '');
    for (const change of diff.changed.slice(0, 25)) {
      lines.push(`- \`${change.id}\` — ${change.fields.join(', ')}`);
    }
    if (diff.changed.length > 25) lines.push(`- …and ${diff.changed.length - 25} more`);
  }
  if (diff.removed.length > 0) {
    lines.push('', '### Removed', '');
    for (const record of diff.removed.slice(0, 25)) lines.push(`- \`${record.id}\` ${record.name}`);
    if (diff.removed.length > 25) lines.push(`- …and ${diff.removed.length - 25} more`);
  }
  if (diff.added.length > 0) {
    lines.push('', '### Added', '');
    for (const record of diff.added.slice(0, 15)) {
      lines.push(`- \`${record.id}\` ${record.name} — ${record.countries.join(', ')}`);
    }
    if (diff.added.length > 15) lines.push(`- …and ${diff.added.length - 15} more`);
  }

  lines.push(
    '',
    'Every imported record is `review: provisional` until a person opens its source.',
    'Nothing in this PR is reviewable by a script; that is the point of the gate.',
  );
  return lines.join('\n');
}
