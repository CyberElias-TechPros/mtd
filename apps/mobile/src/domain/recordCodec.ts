/**
 * Reading records back in — from disk, from a paste, from anywhere untrusted.
 *
 * Everything this app stores is JSON in three places: the SQLite rows (typed by
 * columns, but still parsed), the browser preview's `localStorage`, and an
 * export the user may paste back in. Until now both stores trusted their own
 * file: `store.ts` cast parsed JSON `as PersonalDate[]`, which is a promise the
 * compiler cannot keep about a file a user, an older build, or a half-finished
 * write can put anything into.
 *
 * So parsing lives here, once, and is shared by the stores and by the importer.
 * A record either satisfies the shape the rest of the app relies on or it is
 * dropped; nothing downstream ever sees a half-record.
 *
 * Self-contained at runtime apart from `occurrence` and `personalDate`, so it
 * runs under `node --test` directly.
 */
import { isISODate } from './occurrence.ts';
import {
  CATEGORIES,
  NAME_MAX,
  NOTE_MAX,
  RELATIONSHIP_MAX,
  newId,
  type PersonalCategory,
  type PersonalDate,
  type RecurrenceRule,
} from './personalDate.ts';

const CATEGORY_VALUES = new Set<string>(CATEGORIES.map((category) => category.value));
const RULE_VALUES = new Set<string>(['annual', 'monthly', 'weekly', 'once']);

/** Longest id we will accept. Ids we generate are ~20 characters. */
const ID_MAX = 80;
/** Longest relationship string accepted. */
export const RELATIONSHIP_LIMIT = RELATIONSHIP_MAX;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringOrNull(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  // Truncate rather than reject: a note one character too long is not a reason
  // to lose the date it belongs to.
  return trimmed.slice(0, max);
}

function isoTimestampOr(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.length >= 10 && !Number.isNaN(Date.parse(value))) return value;
  return fallback;
}

function usableId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > ID_MAX) return null;
  return trimmed;
}

export type SanitizeOptions = {
  /** Used for `createdAt`/`updatedAt` when the input has no usable stamp. */
  now?: Date;
  /** Used when the input has no usable id. Pass `null` to reject such records. */
  assignId?: (() => string) | null;
};

/**
 * One record, or `null`.
 *
 * The rules are the database's rules: a name of 1–60 characters, a real
 * `YYYY-MM-DD` anchor, a known category and rule, a reminder lead of 0–365 days
 * or none, and notes and relationships inside their caps. Anything else is not
 * a record this app can show, so it is refused here rather than crashing a
 * screen later.
 */
export function sanitizeRecord(value: unknown, options: SanitizeOptions = {}): PersonalDate | null {
  if (!isObject(value)) return null;

  const stamp = (options.now ?? new Date()).toISOString();

  const id = usableId(value.id) ?? (options.assignId === null ? null : (options.assignId ?? newId)());
  if (!id) return null;

  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (name.length === 0 || name.length > NAME_MAX) return null;

  const anchor = typeof value.anchor === 'string' ? value.anchor : '';
  if (!isISODate(anchor)) return null;

  const category = typeof value.category === 'string' ? value.category : '';
  if (!CATEGORY_VALUES.has(category)) return null;

  const rule = typeof value.rule === 'string' ? value.rule : '';
  if (!RULE_VALUES.has(rule)) return null;

  const lead = value.reminderDaysBefore;
  let reminderDaysBefore: number | null = null;
  if (lead !== null && lead !== undefined) {
    if (typeof lead !== 'number' || !Number.isInteger(lead) || lead < 0 || lead > 365) return null;
    reminderDaysBefore = lead;
  }

  return {
    id,
    name,
    relationship: stringOrNull(value.relationship, RELATIONSHIP_LIMIT),
    category: category as PersonalCategory,
    anchor,
    rule: rule as RecurrenceRule,
    reminderDaysBefore,
    note: stringOrNull(value.note, NOTE_MAX),
    observanceId: stringOrNull(value.observanceId, ID_MAX),
    createdAt: isoTimestampOr(value.createdAt, stamp),
    updatedAt: isoTimestampOr(value.updatedAt, stamp),
  };
}

/**
 * A list of records, keeping order and dropping what does not parse.
 *
 * Duplicate ids collapse to the first occurrence: two rows with the same
 * primary key is a state the store cannot represent, and silently keeping both
 * would turn a corrupt file into a broken editor.
 */
export function sanitizeRecords(value: unknown, options: SanitizeOptions = {}): PersonalDate[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const records: PersonalDate[] = [];

  for (const entry of value) {
    const record = sanitizeRecord(entry, options);
    if (!record || seen.has(record.id)) continue;
    seen.add(record.id);
    records.push(record);
  }

  return records;
}
