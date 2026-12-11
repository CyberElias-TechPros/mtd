/**
 * The one metric, measured locally.
 *
 * Product claim (docs/01 §4): a reminder is worth sending only if it is acted on.
 * So the number is **reminder → action**: of the reminders that came due in the
 * last seven days, how many produced an app open on the day?
 *
 * Why this shape and not an analytics SDK:
 *
 *  - The product's pitch is that nothing leaves the device. Shipping an analytics
 *    vendor to measure retention would be the first lie, so the counter runs on
 *    the device and reports to the person holding it: Settings → Internal.
 *  - An app open on the due day is the only action this build can observe without
 *    a permission or a network. It is a proxy, and it is labelled as one.
 *  - Pure and date-only, so both the plan and the counting are tested without a
 *    device and without a clock.
 */
import {
  addDays,
  compareISO,
  daysBetween,
  nextOccurrence,
  type ISODate,
  type PersonalDate,
} from './occurrence.ts';

export const METRIC_WINDOW_DAYS = 7;

export type ReminderActionStats = {
  /** Reminders whose fire day fell inside the window. */
  due: number;
  /** Those with an app open on the fire day (or the day after, which is still in time). */
  acted: number;
  /** `null` rather than `0` when nothing was due — no data is not a failure. */
  rate: number | null;
  windowDays: number;
};

/** The fire dates this record generated inside the window, one per occurrence. */
function fireDatesInWindow(record: PersonalDate, from: ISODate, to: ISODate): ISODate[] {
  if (record.reminderDaysBefore === null) return [];

  const dates: ISODate[] = [];
  // Walk forward from the earliest occurrence that could fire on or after `from`.
  const start = addDays(from, record.reminderDaysBefore);
  let occurrence = nextOccurrence(record, start);
  let guard = 0;

  while (occurrence && guard < 24) {
    guard += 1;
    const fire = addDays(occurrence, -record.reminderDaysBefore);
    if (compareISO(fire, from) < 0) {
      occurrence = nextOccurrence(record, addDays(occurrence, 1));
      continue;
    }
    if (compareISO(fire, to) > 0) break;
    dates.push(fire);
    occurrence = nextOccurrence(record, addDays(occurrence, 1));
  }

  return dates;
}

/**
 * Counts reminders that came due and whether the app was opened in response.
 *
 * `openDates` is the set of days the app was opened, newest last. Duplicates are
 * ignored; a day counts once.
 */
export function reminderActionStats(
  records: PersonalDate[],
  openDates: ISODate[],
  { today }: { today: ISODate },
): ReminderActionStats {
  const from = addDays(today, -(METRIC_WINDOW_DAYS - 1));
  const opened = new Set(openDates);

  let due = 0;
  let acted = 0;

  for (const record of records) {
    for (const fire of fireDatesInWindow(record, from, today)) {
      due += 1;
      // Same day, or the next day: a reminder delivered at 09:00 that brings
      // someone back the following morning still did its job.
      if (opened.has(fire) || opened.has(addDays(fire, 1))) acted += 1;
    }
  }

  return {
    due,
    acted,
    rate: due === 0 ? null : acted / due,
    windowDays: METRIC_WINDOW_DAYS,
  };
}

/** One line for Settings, written the way the metric is defined. */
export function describeReminderAction(stats: ReminderActionStats): string {
  if (stats.due === 0) return 'No reminders came due in the last week';
  const percent = Math.round((stats.rate ?? 0) * 100);
  return `${stats.acted} of ${stats.due} reminders led to an app open · ${percent}%`;
}

/** How many days ago a stored open was, for pruning. */
export function daysSince(iso: ISODate, today: ISODate): number {
  return daysBetween(iso, today);
}
