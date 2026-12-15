/**
 * What a personal date looks like when it has to be delivered by someone else.
 *
 * The server (docs/11) takes a time, a channel and one optional word. It has no
 * idea what the date is — that is the whole design — so this module is the only
 * place where a personal record is turned into that shape, and it is deliberately
 * the most boring code in the app: no network, no clock except the one passed in,
 * and a pure function the tests can call a thousand times.
 *
 * Three rules it keeps:
 *  - the label is the date's name because that is what a notification says, and
 *    it is sent only when the person turns this on;
 *  - nothing else about the record travels: no note, no relationship, no category;
 *  - the dedupe key is the record and the occurrence, so re-sending a schedule is
 *    a no-op on the server rather than a second reminder.
 */
import type { PersonalDate } from './personalDate';
import { addDays, nextOccurrence, reminderDate, todayISO, type ISODate } from './occurrence';

export interface CloudReminderDraft {
  fireAt: string;
  label: string;
  dedupeKey: string;
}

/** The hour a reminder is delivered. The app's own notifications use a day; a
 *  email at 3 a.m. would be worse than one at breakfast. */
export const CLOUD_REMINDER_HOUR = 8;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function atHour(iso: ISODate, hour: number): Date {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day, hour, 0, 0, 0);
}

/**
 * One draft per record, for its next occurrence.
 *
 * A reminder whose moment has already passed is skipped rather than fired late:
 * telling someone on Tuesday that their anniversary was on Monday is not a
 * reminder, and the server would reject the time anyway.
 */
export function cloudRemindersFor(
  records: readonly PersonalDate[],
  now: Date = new Date(),
  hour = CLOUD_REMINDER_HOUR,
): CloudReminderDraft[] {
  const today = todayISO(now);
  const drafts: CloudReminderDraft[] = [];

  for (const record of records) {
    const occurrence = nextOccurrence(record, today);
    if (!occurrence) continue;

    const day = reminderDate(record, occurrence) ?? occurrence;
    if (!ISO_DATE.test(day)) continue;

    const fireAt = atHour(day, hour);
    if (fireAt.getTime() <= now.getTime()) continue;

    drafts.push({
      fireAt: fireAt.toISOString(),
      label: record.name.slice(0, 120),
      dedupeKey: `personal:${record.id}:${occurrence}`,
    });
  }

  return drafts.sort((a, b) => a.fireAt.localeCompare(b.fireAt));
}

/** The next morning, for the "nothing due right now" case in the UI copy. */
export function tomorrowAt(hour: number, now: Date = new Date()): string {
  return addDays(todayISO(now), 1) + `T${String(hour).padStart(2, '0')}:00`;
}

/** A reminder as the server holds it. `dedupeKey` is ours; the rest is state. */
export interface ExistingCloudReminder {
  id: string;
  dedupeKey: string | null;
  fireAt: string;
  status: string;
}

export interface CloudReconcilePlan {
  /** Rows on the server that no longer correspond to a date, or to its moment. */
  deleteIds: string[];
  /** Drafts that are not already held exactly as written. */
  create: CloudReminderDraft[];
  unchanged: number;
}

/** Our keys carry this prefix; anything else on the account is left alone. */
const OWN_KEY = /^personal:/;

/**
 * What has to change on the server for it to match the device.
 *
 * The local scheduler reconciles rather than appends, and the server schedule
 * has to keep the same rule or it only ever grows: a deleted birthday would keep
 * emailing, and moving a reminder from three days to seven would leave both
 * times held. A row counts as already correct only when the key *and* the moment
 * match; anything else is removed and re-created, because `createReminder` is
 * idempotent by key and would otherwise keep the old time.
 *
 * Only `pending` rows of ours are touched. A row that has already been sent is
 * history, and a row without our prefix was put there by something else.
 */
export function planCloudReconcile(
  existing: readonly ExistingCloudReminder[],
  drafts: readonly CloudReminderDraft[],
): CloudReconcilePlan {
  const desired = new Map(drafts.map((draft) => [draft.dedupeKey, draft]));
  const keep = new Set<string>();
  const deleteIds: string[] = [];

  for (const reminder of existing) {
    if (reminder.status !== 'pending') continue;
    const key = reminder.dedupeKey;
    if (!key || !OWN_KEY.test(key)) continue;

    const want = desired.get(key);
    if (!want) {
      deleteIds.push(reminder.id);
      continue;
    }
    if (new Date(want.fireAt).getTime() === new Date(reminder.fireAt).getTime()) {
      keep.add(key);
      continue;
    }
    deleteIds.push(reminder.id);
  }

  const create = drafts.filter((draft) => !keep.has(draft.dedupeKey));
  return { deleteIds, create, unchanged: keep.size };
}
