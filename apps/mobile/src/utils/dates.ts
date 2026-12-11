/**
 * Date-only helpers.
 *
 * Every value here is a calendar date, never an instant. Parsing goes through
 * Date.UTC so that a device in any time zone, at any hour, agrees on what
 * "3 days away" means. This is the whole point: a birthday is a date, not a
 * timestamp (docs/01 §7).
 */

export type ISODate = string; // 'YYYY-MM-DD'

/** Split a stored date into numbers, or throw. Callers pass validated values. */
function parts(iso: ISODate): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) throw new Error(`Not a stored date: ${iso}`);
  return { year, month, day };
}

export function toISO(year: number, month: number, day: number): ISODate {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Whole days from `today` to the given date.
 *
 * `today` is a parameter rather than an implicit `new Date()` because a
 * component that reads the clock without a dependency on the date cannot know
 * when it changed — see `hooks/useToday`.
 */
export function daysUntil(iso: ISODate, today: ISODate = todayISO()): number {
  const target = parts(iso);
  const base = parts(today);
  return Math.round(
    (Date.UTC(target.year, target.month - 1, target.day) - Date.UTC(base.year, base.month - 1, base.day)) /
      86400000,
  );
}

/** Next occurrence of a recurring month/day, today included. */
export function nextOccurrence(month: number, day: number, from: Date = new Date()): ISODate {
  const thisYear = from.getFullYear();
  const candidate = Date.UTC(thisYear, month - 1, day);
  const today = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const year = candidate >= today ? thisYear : thisYear + 1;
  return toISO(year, month, day);
}

export function relativeLabel(iso: ISODate, today: ISODate = todayISO()): string {
  const diff = daysUntil(iso, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1) return `in ${diff} days`;
  return `${Math.abs(diff)} days ago`;
}

export function formatLongDate(iso: ISODate, locale = 'en-GB'): string {
  const { year, month, day } = parts(iso);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatMediumDate(iso: ISODate, locale = 'en-GB'): string {
  const { year, month, day } = parts(iso);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function todayISO(from: Date = new Date()): ISODate {
  return toISO(from.getFullYear(), from.getMonth() + 1, from.getDate());
}

/**
 * The calendar facts of a date, without a timezone in sight.
 *
 * `weekday` is 0–6 with Sunday at 0, the same numbering `Date#getDay` uses, so
 * a screen can index a name table. Everything is UTC arithmetic over a date,
 * which is what keeps "Monday" the same word in Lagos and Auckland.
 */
export function partsOf(iso: ISODate): {
  year: number;
  month: number;
  day: number;
  weekday: number;
} {
  const { year, month, day } = parts(iso);
  return { year, month, day, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}
