/**
 * Calendar-date maths for personal dates.
 *
 * Every value here is a calendar day, never an instant, and every calculation
 * is done in UTC arithmetic over `YYYY-MM-DD` strings. A birthday is a date, not
 * a timestamp: "3 days away" must be the same answer in Lagos, London, and
 * Auckland, at any hour, and across a daylight-saving boundary.
 *
 * This module is deliberately self-contained — no runtime imports — so the
 * behaviour can be tested directly with `node --test` without a bundler.
 */

export type ISODate = string; // 'YYYY-MM-DD'

export type RecurrenceRule = 'annual' | 'monthly' | 'weekly' | 'once';

export type PersonalCategory = 'birthday' | 'anniversary' | 'milestone' | 'memorial' | 'custom';

export type PersonalDate = {
  id: string;
  name: string;
  /** Who or what this is for: "Sister", "Mother", "Work", "Church". Free text. */
  relationship: string | null;
  category: PersonalCategory;
  /** The date itself. For recurring rules, the anchor decides month/day (or weekday). */
  anchor: ISODate;
  rule: RecurrenceRule;
  /** Days of lead time for the reminder. `null` means no reminder. */
  reminderDaysBefore: number | null;
  note: string | null;
  /**
   * The public observance this date was started from, if any — `obs-christmas`
   * and not "Christmas Day". Kept so the app can offer the idea layer and the
   * source without asking the user to retype anything, and `null` for dates the
   * user typed themselves.
   */
  observanceId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Occurrence = {
  record: PersonalDate;
  date: ISODate;
  daysAway: number;
  /** True when the occurrence is today. */
  isToday: boolean;
};

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toISO(year: number, month: number, day: number): ISODate {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Days in a month, leap years included. `month` is 1–12. */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Strict parse: rejects `2026-02-30`, `2026-13-01`, and anything not zero-padded. */
export function parseISO(iso: string): { year: number; month: number; day: number } | null {
  const match = ISO_PATTERN.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isISODate(iso: string): boolean {
  return parseISO(iso) !== null;
}

/** UTC milliseconds for a validated ISO date. Throws on invalid input by design. */
function utcMillis(iso: ISODate): number {
  const parts = parseISO(iso);
  if (!parts) throw new Error(`Not an ISO calendar date: ${iso}`);
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = new Date(utcMillis(iso) + days * 86400000);
  return toISO(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Whole days from `from` to `to`. Negative when `to` is in the past. */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((utcMillis(to) - utcMillis(from)) / 86400000);
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/* ------------------------------------------------------------------ */
/* Recurrence                                                          */
/* ------------------------------------------------------------------ */

/**
 * The next occurrence of a record on or after `from`, or `null` when the record
 * cannot recur again (a `once` date that has passed).
 *
 * Rules, and why:
 *
 *  - **annual** — same month and day each year. A 29 February anchor is
 *    observed on **28 February** in non-leap years: it is the nearest day
 *    inside the month, and it keeps the reminder rhythm intact. (Cultures
 *    differ; 1 March is the other convention, and this is a settings question,
 *    not a bug — see docs/05 §1.)
 *  - **monthly** — same day each month, clamped to the end of shorter months
 *    (a 31st becomes the 28th, 29th, or 30th as needed). Clamping is better
 *    than skipping: a rent reminder must not vanish in February.
 *  - **weekly** — anchor plus seven-day steps, so the anchor's weekday is kept
 *    without a weekday type.
 *  - **once** — the anchor itself, and nothing after it.
 */
export function nextOccurrence(record: Pick<PersonalDate, 'anchor' | 'rule'>, from: ISODate): ISODate | null {
  const anchor = parseISO(record.anchor);
  const start = parseISO(from);
  if (!anchor || !start) return null;

  if (record.rule === 'once') {
    return compareISO(record.anchor, from) >= 0 ? record.anchor : null;
  }

  if (record.rule === 'weekly') {
    if (compareISO(record.anchor, from) >= 0) return record.anchor;
    const elapsed = daysBetween(record.anchor, from);
    const steps = Math.ceil(elapsed / 7);
    return addDays(record.anchor, steps * 7);
  }

  if (record.rule === 'annual') {
    const thisYear = clampDay(start.year, anchor.month, anchor.day);
    if (compareISO(thisYear, from) >= 0) return thisYear;
    return clampDay(start.year + 1, anchor.month, anchor.day);
  }

  // monthly
  const thisMonth = clampDay(start.year, start.month, anchor.day);
  if (compareISO(thisMonth, from) >= 0) return thisMonth;
  const nextMonth = start.month === 12 ? 1 : start.month + 1;
  const nextYear = start.month === 12 ? start.year + 1 : start.year;
  return clampDay(nextYear, nextMonth, anchor.day);
}

/** A day clamped into the month that contains it: 31 Feb becomes 28/29 Feb. */
function clampDay(year: number, month: number, day: number): ISODate {
  const last = daysInMonth(year, month);
  return toISO(year, month, Math.min(day, last));
}

/**
 * Every occurrence in `[from, from + horizonDays]`, soonest first.
 *
 * Expanding rather than taking one per record matters for monthly and weekly
 * dates: a horizon of a year contains twelve rents and fifty-two runs, and the
 * agenda must show them all. `max` guards against a runaway horizon.
 */
export function upcomingOccurrences(
  records: PersonalDate[],
  { from, horizonDays = 365, max = 500 }: { from: ISODate; horizonDays?: number; max?: number },
): Occurrence[] {
  const until = addDays(from, horizonDays);
  const found: Occurrence[] = [];

  for (const record of records) {
    let cursor = nextOccurrence(record, from);
    let guard = 0;

    while (cursor && compareISO(cursor, until) <= 0 && guard < max) {
      found.push({
        record,
        date: cursor,
        daysAway: daysBetween(from, cursor),
        isToday: cursor === from,
      });
      guard += 1;

      if (record.rule === 'once') break;
      // Step past the occurrence we just emitted.
      cursor = nextOccurrence(record, addDays(cursor, 1));
    }
  }

  return found
    .sort((a, b) => compareISO(a.date, b.date) || a.record.name.localeCompare(b.record.name))
    .slice(0, max);
}

/** Records with an occurrence on the given day. */
export function occurrencesOn(records: PersonalDate[], iso: ISODate): PersonalDate[] {
  return records.filter((record) => {
    const anchor = parseISO(record.anchor);
    if (!anchor) return false;
    if (record.rule === 'once') return record.anchor === iso;
    return nextOccurrence(record, iso) === iso;
  });
}

/**
 * When a reminder should fire: `reminderDaysBefore` days ahead, at the day's
 * start. Returned as an ISO date because that is what a local notification
 * scheduler needs; the time of day is a user setting, not a data rule.
 */
export function reminderDate(record: PersonalDate, occurrence: ISODate): ISODate | null {
  if (record.reminderDaysBefore === null) return null;
  return addDays(occurrence, -record.reminderDaysBefore);
}
