/**
 * The personal-date record: what a user enters, what we validate, and what we
 * store. One shape for all five occasion types, because a birthday and a
 * memorial differ in wording and in what we suggest, not in how they behave.
 *
 * Self-contained at runtime (types only from `occurrence`), so it can be tested
 * with `node --test` directly. See docs/05.
 */

// Explicit `.ts` extension: these domain modules are run directly by
// `node --test` as well as bundled, and Node needs the extension.
import { isISODate } from './occurrence.ts';
import type { ISODate, PersonalCategory, PersonalDate, RecurrenceRule } from './occurrence.ts';

export type { ISODate, PersonalCategory, PersonalDate, RecurrenceRule };

export type PersonalDateDraft = {
  name: string;
  relationship: string | null;
  category: PersonalCategory;
  anchor: ISODate;
  rule: RecurrenceRule;
  reminderDaysBefore: number | null;
  note: string | null;
  /** Set when the draft came from a public observance ("Remember this day"). */
  observanceId?: string | null;
};

export const CATEGORIES: { value: PersonalCategory; label: string; icon: string }[] = [
  { value: 'birthday', label: 'Birthday', icon: 'cake' },
  { value: 'anniversary', label: 'Anniversary', icon: 'celebration' },
  { value: 'milestone', label: 'Milestone', icon: 'flag' },
  { value: 'memorial', label: 'Memorial', icon: 'local-florist' },
  { value: 'custom', label: 'Something else', icon: 'bookmark-border' },
];

export const RULES: { value: RecurrenceRule; label: string; detail: string }[] = [
  { value: 'annual', label: 'Every year', detail: 'Same date each year' },
  { value: 'monthly', label: 'Every month', detail: 'Same day each month' },
  { value: 'weekly', label: 'Every week', detail: 'Same weekday each week' },
  { value: 'once', label: 'Just once', detail: 'No repeat' },
];

/** Lead times offered in the editor, in days. `null` is handled separately. */
export const REMINDER_LEADS = [0, 1, 3, 7, 14, 30] as const;

/**
 * Starting points for an empty store.
 *
 * Replaces the seeded "Ada's birthday" the scaffold used to insert on first
 * launch: a stranger opening the app should not find someone else's family in
 * it. A template pre-fills the shape of the form and nothing else.
 */
export const DATE_TEMPLATES: { id: string; label: string; draft: Partial<PersonalDateDraft> }[] = [
  {
    id: 'birthday',
    label: 'A birthday',
    draft: { category: 'birthday', rule: 'annual', reminderDaysBefore: 7 },
  },
  {
    id: 'anniversary',
    label: 'An anniversary',
    draft: { category: 'anniversary', rule: 'annual', reminderDaysBefore: 14 },
  },
  {
    id: 'memorial',
    label: 'A memorial',
    draft: { category: 'memorial', rule: 'annual', reminderDaysBefore: 3 },
  },
  {
    id: 'milestone',
    label: 'A one-off date',
    draft: { category: 'milestone', rule: 'once', reminderDaysBefore: 1 },
  },
];

export const NAME_MAX = 60;
export const NOTE_MAX = 280;
/**
 * Relationship is free text, so it gets the same treatment as the note: a cap
 * that the form, the validator, and the importer all agree on. Without it the
 * field was the one unbounded string a user (or a pasted export) could grow
 * without limit.
 */
export const RELATIONSHIP_MAX = 60;

export function categoryLabel(category: PersonalCategory): string {
  return CATEGORIES.find((c) => c.value === category)?.label ?? 'Date';
}

export function reminderLabel(daysBefore: number | null): string {
  if (daysBefore === null) return 'No reminder';
  if (daysBefore === 0) return 'Reminder on the day';
  if (daysBefore === 1) return 'Reminder 1 day before';
  return `Reminder ${daysBefore} days before`;
}

export function ruleLabel(rule: RecurrenceRule): string {
  return RULES.find((r) => r.value === rule)?.label ?? 'Repeats';
}

/**
 * A stable-enough id without a crypto dependency: time plus two random base-36
 * chunks. Collisions are theoretically possible and practically irrelevant for
 * a local, single-user store; the database has a primary key either way.
 */
export function newId(): string {
  const time = Date.now().toString(36);
  const random = Math.floor(Math.random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0');
  return `pd_${time}_${random}`;
}

export function createRecord(
  draft: PersonalDateDraft,
  { now = new Date(), id = newId() }: { now?: Date; id?: string } = {},
): PersonalDate {
  const stamp = now.toISOString();
  return {
    id,
    name: draft.name.trim(),
    relationship: draft.relationship?.trim() || null,
    category: draft.category,
    anchor: draft.anchor,
    rule: draft.rule,
    reminderDaysBefore: draft.reminderDaysBefore,
    note: draft.note?.trim() || null,
    observanceId: draft.observanceId ?? null,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function updateRecord(
  record: PersonalDate,
  draft: PersonalDateDraft,
  { now = new Date() }: { now?: Date } = {},
): PersonalDate {
  return {
    ...record,
    name: draft.name.trim(),
    relationship: draft.relationship?.trim() || null,
    category: draft.category,
    anchor: draft.anchor,
    rule: draft.rule,
    reminderDaysBefore: draft.reminderDaysBefore,
    note: draft.note?.trim() || null,
    // Editing the words of a date does not unlink it from its observance, and a
    // plain edit cannot invent the link either.
    observanceId: draft.observanceId ?? record.observanceId,
    updatedAt: now.toISOString(),
  };
}

export function draftFrom(record: PersonalDate): PersonalDateDraft {
  return {
    name: record.name,
    relationship: record.relationship,
    category: record.category,
    anchor: record.anchor,
    rule: record.rule,
    reminderDaysBefore: record.reminderDaysBefore,
    note: record.note,
    observanceId: record.observanceId,
  };
}

export type DraftField = 'name' | 'anchor' | 'reminderDaysBefore' | 'note' | 'relationship';

export type ValidationResult = {
  valid: boolean;
  /** Blocking problems, keyed by field so the form can place them. */
  errors: Partial<Record<DraftField, string>>;
  /** Non-blocking notes: things worth saying before the user saves. */
  warnings: string[];
};

/**
 * Validation runs on the draft, not on the text inputs, so a field can be
 * half-typed without the form shouting. Errors are worded as actions, not as
 * failures: "Enter a date as YYYY-MM-DD" not "invalid input".
 */
export function validateDraft(
  draft: PersonalDateDraft,
  { existing = [] }: { existing?: PersonalDate[] } = {},
): ValidationResult {
  const errors: Partial<Record<DraftField, string>> = {};
  const warnings: string[] = [];

  const name = draft.name.trim();
  if (name.length === 0) errors.name = 'Give this date a name you will recognise';
  else if (name.length > NAME_MAX) errors.name = `Keep the name under ${NAME_MAX} characters`;

  if (!isISODate(draft.anchor)) errors.anchor = 'Enter a real date as YYYY-MM-DD';

  if (draft.reminderDaysBefore !== null) {
    const days = draft.reminderDaysBefore;
    if (!Number.isInteger(days) || days < 0) errors.reminderDaysBefore = 'Reminder must be zero or more days';
    else if (days > 365) errors.reminderDaysBefore = 'Reminders can be up to a year ahead';
  }

  if (draft.note && draft.note.length > NOTE_MAX) errors.note = `Notes stop at ${NOTE_MAX} characters`;

  const relationship = draft.relationship?.trim() ?? '';
  if (relationship.length > RELATIONSHIP_MAX)
    errors.relationship = `Keep this under ${RELATIONSHIP_MAX} characters`;

  const duplicate = existing.find(
    (record) => record.name.trim().toLowerCase() === name.toLowerCase() && record.anchor === draft.anchor,
  );
  if (duplicate && name.length > 0) {
    warnings.push(`You already have “${duplicate.name}” on this date`);
  }

  if (isISODate(draft.anchor)) {
    const year = Number(draft.anchor.slice(0, 4));
    if (draft.rule === 'once' && year < new Date().getUTCFullYear()) {
      warnings.push('This date is in the past, so it will not appear in upcoming dates');
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, warnings };
}
