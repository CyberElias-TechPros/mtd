/**
 * Reminder planning — pure, and separate from scheduling.
 *
 * Planning answers "which notifications should exist right now?" and is fully
 * testable. Scheduling (expo-notifications) only carries those plans to the OS.
 * The split matters because every reminder bug worth having is a planning bug:
 * a duplicate after a restart, a reminder set for a moment that has passed, a
 * year of monthly dates quietly exceeding the platform's pending limit.
 *
 * Time of day is fixed at 09:00 local for now. It is a setting, not a rule, and
 * it is applied when the OS notification is built, so the plan stays date-only
 * and daylight saving stays correct on the device.
 */
import { addDays, compareISO, nextOccurrence, type ISODate, type PersonalDate } from './occurrence.ts';

/** The hour reminders are delivered at unless the person chooses another. */
export const REMINDER_HOUR = 9;
export const REMINDER_MINUTE = 0;

/**
 * The hours a person can choose, and the words for them.
 *
 * A fixed 09:00 is a default, not a decision — a nurse finishing a night shift
 * and a farmer starting at dawn do not want the same notification hour. Five
 * choices rather than a time picker: this is a nudge, not an alarm, and a wheel
 * of 1,440 minutes to pick "morning" is worse than five labels.
 */
export const REMINDER_HOURS: readonly { hour: number; label: string; detail: string }[] = [
  { hour: 7, label: '07:00', detail: 'Early' },
  { hour: 9, label: '09:00', detail: 'Morning' },
  { hour: 12, label: '12:00', detail: 'Midday' },
  { hour: 18, label: '18:00', detail: 'Evening' },
  { hour: 20, label: '20:00', detail: 'Night' },
];

/** Whether an hour is one of the offered ones — used to validate a stored flag. */
export function isReminderHour(value: number): boolean {
  return REMINDER_HOURS.some((option) => option.hour === value);
}

/**
 * iOS keeps at most 64 pending local notifications per app; Android's practical
 * limit is similar. Capping below it leaves room for a future second kind of
 * reminder and means the oldest scheduling never starves the newest.
 */
export const MAX_SCHEDULED = 60;

/** Every notification this app schedules carries this prefix, so we can find ours. */
export const REMINDER_ID_PREFIX = 'mtd:';

export type ReminderPlan = {
  /** Deterministic identity: one notification per record per occurrence. */
  id: string;
  recordId: string;
  name: string;
  occurrenceDate: ISODate;
  /** The calendar day the notification fires — occurrence minus lead time. */
  fireDate: ISODate;
  fireHour: number;
  fireMinute: number;
  leadDays: number;
};

export type SkipReason = 'no-reminder' | 'past' | 'once-passed' | 'cap';

export type SkippedReminder = {
  recordId: string;
  name: string;
  occurrenceDate: ISODate | null;
  reason: SkipReason;
};

export type NowParts = {
  date: ISODate;
  hour: number;
  minute: number;
  /**
   * Seconds. Optional so existing callers keep working, but the planner needs
   * it: without seconds, "is this reminder in the past?" was answered with
   * minute precision, so for the whole of 09:00:00–09:00:59 the plan still
   * contained a notification for an instant that had already gone. Android
   * accepts that schedule and then never shows it; the reminder is simply lost.
   */
  second?: number;
};

export function reminderId(recordId: string, occurrenceDate: ISODate): string {
  return `${REMINDER_ID_PREFIX}${recordId}:${occurrenceDate}`;
}

/** True when a fired notification was scheduled by this app. */
export function isReminderId(id: string | null | undefined): boolean {
  return typeof id === 'string' && id.startsWith(REMINDER_ID_PREFIX);
}

/**
 * Whether the reminder's delivery instant is behind us.
 *
 * Compared at the precision the instant is defined at — hour, minute *and*
 * second — so a plan is never created for a moment that has already passed.
 * Exactly 09:00:00 is still ahead of the delivery instant and stays schedulable.
 */
export function reminderMomentPassed(
  fireDate: ISODate,
  now: NowParts,
  hour: number = REMINDER_HOUR,
  minute: number = REMINDER_MINUTE,
): boolean {
  if (compareISO(fireDate, now.date) !== 0) return compareISO(fireDate, now.date) < 0;
  if (now.hour !== hour) return now.hour > hour;
  if (now.minute !== minute) return now.minute > minute;
  return (now.second ?? 0) > 0;
}

/** How many plans were dropped, and why. Used by Settings to explain the gap. */
export function summariseSkipped(skipped: SkippedReminder[]): Record<SkipReason, number> {
  const counts: Record<SkipReason, number> = { 'no-reminder': 0, past: 0, 'once-passed': 0, cap: 0 };
  for (const entry of skipped) counts[entry.reason] += 1;
  return counts;
}

/**
 * Plans the notifications that should exist, given the records, today's date,
 * and the current local time.
 *
 * Ordering rules:
 *  1. A reminder whose moment has passed is not scheduled — it is reported as
 *     `past`, so the UI can say "you missed nothing, the date still shows".
 *  2. A reminder with no lead time configured is not scheduled at all.
 *  3. Plans are sorted by fire date, then capped at `MAX_SCHEDULED`.
 */
export function planReminders(
  records: PersonalDate[],
  {
    from,
    now,
    horizonDays = 365,
    max = MAX_SCHEDULED,
    hour = REMINDER_HOUR,
    minute = REMINDER_MINUTE,
  }: { from: ISODate; now: NowParts; horizonDays?: number; max?: number; hour?: number; minute?: number },
): { plans: ReminderPlan[]; skipped: SkippedReminder[] } {
  const plans: ReminderPlan[] = [];
  const skipped: SkippedReminder[] = [];
  const until = addDays(from, horizonDays);

  for (const record of records) {
    if (record.reminderDaysBefore === null) {
      skipped.push({ recordId: record.id, name: record.name, occurrenceDate: null, reason: 'no-reminder' });
      continue;
    }

    const first = nextOccurrence(record, from);
    if (!first) {
      skipped.push({ recordId: record.id, name: record.name, occurrenceDate: null, reason: 'once-passed' });
      continue;
    }

    let occurrence: ISODate | null = first;
    let guard = 0;

    while (occurrence && compareISO(occurrence, until) <= 0 && guard < 500) {
      guard += 1;
      const fireDate = addDays(occurrence, -record.reminderDaysBefore);

      if (reminderMomentPassed(fireDate, now, hour, minute)) {
        skipped.push({ recordId: record.id, name: record.name, occurrenceDate: occurrence, reason: 'past' });
      } else {
        plans.push({
          id: reminderId(record.id, occurrence),
          recordId: record.id,
          name: record.name,
          occurrenceDate: occurrence,
          fireDate,
          fireHour: hour,
          fireMinute: minute,
          leadDays: record.reminderDaysBefore,
        });
      }

      if (record.rule === 'once') break;
      occurrence = nextOccurrence(record, addDays(occurrence, 1));
    }
  }

  plans.sort((a, b) => compareISO(a.fireDate, b.fireDate) || a.name.localeCompare(b.name));

  if (plans.length > max) {
    for (const dropped of plans.slice(max)) {
      skipped.push({
        recordId: dropped.recordId,
        name: dropped.name,
        occurrenceDate: dropped.occurrenceDate,
        reason: 'cap',
      });
    }
    return { plans: plans.slice(0, max), skipped };
  }

  return { plans, skipped };
}

/**
 * Notification copy. Written as a sentence a person would say: the date's name,
 * then when it is. No "Reminder:" prefix — the notification already is one.
 */
export function describeReminder(plan: Pick<ReminderPlan, 'name' | 'leadDays'>): string {
  if (plan.leadDays === 0) return `${plan.name} is today`;
  if (plan.leadDays === 1) return `${plan.name} is tomorrow`;
  return `${plan.name} is in ${plan.leadDays} days`;
}
