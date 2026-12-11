/**
 * Import — the other half of an export.
 *
 * `export.ts` let a user copy their dates out and there was no way back in. For
 * a local-first app that is not a missing feature, it is a broken promise: an
 * export you cannot restore is a screenshot, not a backup. Someone who changes
 * phones, reinstalls, or clears the browser preview had a one-way door.
 *
 * Deliberately a paste, not a file picker. A paste works in the browser
 * preview, on both phones, and in a test, with no permission, no share-sheet
 * round trip, and no native module. A file picker can come later; this cannot
 * over-promise and it cannot silently fail.
 *
 * Two rules shape the parsing:
 *
 *  - **Nothing is trusted.** The text may be a real export, an edited one, a
 *    fragment, or something else entirely. Every record goes through
 *    `sanitizeRecord`, and the caller is told how many were refused.
 *  - **Merging never destroys.** An import adds what is missing and reports
 *    what it skipped. It does not overwrite a record that already exists, and
 *    it does not touch anything the file does not mention.
 */
import type { PersonalDate } from './personalDate.ts';
import { sanitizeRecords } from './recordCodec.ts';

/** Export format this build reads. A newer file is read best-effort, and said so. */
export const IMPORT_FORMAT_VERSION = 1;

/** A paste beyond this is not a person's dates; it is a mistake, or an attack. */
export const IMPORT_MAX_RECORDS = 2000;

export type ImportOutcome = {
  ok: boolean;
  /** Ready to show. Written as what to do next, not as what went wrong. */
  error: string | null;
  /** Only the records that passed validation. */
  records: PersonalDate[];
  /** How many entries were present but did not parse. */
  rejected: number;
  /** The `formatVersion` in the file, when it declared one. */
  formatVersion: number | null;
  exportedAt: string | null;
  /** True when the file held more records than we will accept in one paste. */
  truncated: boolean;
};

const EMPTY: ImportOutcome = {
  ok: false,
  error: null,
  records: [],
  rejected: 0,
  formatVersion: null,
  exportedAt: null,
  truncated: false,
};

function fail(error: string): ImportOutcome {
  return { ...EMPTY, error };
}

/**
 * Reads an export back. Accepts the envelope this app writes and, for
 * forgiveness, a bare array of records — the shape someone gets if they copy
 * just the `personalDates` list out of the file.
 */
export function parseImport(text: string, { now = new Date() }: { now?: Date } = {}): ImportOutcome {
  const trimmed = text.trim();
  if (trimmed.length === 0) return fail('Paste the contents of an export to restore your dates.');

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return fail(
      'That is not valid JSON. Copy the whole block from Export, starting with the { on the first line.',
    );
  }

  const envelope =
    parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;

  const list = Array.isArray(parsed) ? parsed : envelope?.personalDates;
  if (!Array.isArray(list)) {
    return fail('This does not look like a Mark The Date export — it needs a list of dates.');
  }

  const formatVersion = typeof envelope?.formatVersion === 'number' ? envelope.formatVersion : null;
  // Only a real timestamp: the screen formats it for a human, and a string that
  // is not a date would throw in the middle of rendering a banner.
  const rawExportedAt = envelope?.exportedAt;
  const exportedAt =
    typeof rawExportedAt === 'string' && !Number.isNaN(Date.parse(rawExportedAt)) ? rawExportedAt : null;
  const truncated = list.length > IMPORT_MAX_RECORDS;
  const window = truncated ? list.slice(0, IMPORT_MAX_RECORDS) : list;

  const records = sanitizeRecords(window, { now });
  const rejected = window.length - records.length;

  if (records.length === 0) {
    return {
      ...fail(
        rejected > 0
          ? `None of the ${rejected} entries could be read. Each date needs a name, a real YYYY-MM-DD date, and a kind of day this app knows.`
          : 'The file has no dates in it.',
      ),
      rejected,
      formatVersion,
      exportedAt,
    };
  }

  return {
    ok: true,
    error: null,
    records,
    rejected,
    formatVersion,
    exportedAt,
    truncated,
  };
}

export type MergeOutcome = {
  /** Records that are not in the store yet, in the order the file had them. */
  added: PersonalDate[];
  /** Entries that matched something already stored. */
  duplicates: number;
};

/**
 * Works out what an import would change, without changing anything.
 *
 * Identity is the record id, because that is what the store keys on. A record
 * with a *different* id but the same name, date, and kind is treated as a
 * duplicate too: importing a backup into a store that already holds some of it
 * should not create a second Ada's birthday because the ids were regenerated.
 *
 * An existing record is never overwritten. A backup is a copy, not an
 * instruction.
 */
export function mergeImport(existing: PersonalDate[], incoming: PersonalDate[]): MergeOutcome {
  const byId = new Set(existing.map((record) => record.id));
  const byContent = new Set(existing.map((record) => contentKey(record)));

  const added: PersonalDate[] = [];
  let duplicates = 0;

  for (const record of incoming) {
    const key = contentKey(record);
    if (byId.has(record.id) || byContent.has(key)) {
      duplicates += 1;
      continue;
    }

    byId.add(record.id);
    byContent.add(key);
    added.push(record);
  }

  return { added, duplicates };
}

function contentKey(record: Pick<PersonalDate, 'name' | 'anchor' | 'category'>): string {
  return `${record.name.trim().toLowerCase()}|${record.anchor}|${record.category}`;
}
