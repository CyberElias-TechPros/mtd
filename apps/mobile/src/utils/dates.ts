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

/** Whole days from today (device-local calendar day) to the given date. */
export function daysUntil(iso: ISODate): number {
  const { year, month, day } = parts(iso);
  const target = Date.UTC(year, month - 1, day);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

/** Next occurrence of a recurring month/day, today included. */
export function nextOccurrence(month: number, day: number, from: Date = new Date()): ISODate {
  const thisYear = from.getFullYear();
  const candidate = Date.UTC(thisYear, month - 1, day);
  const today = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const year = candidate >= today ? thisYear : thisYear + 1;
  return toISO(year, month, day);
}

export function relativeLabel(iso: ISODate): string {
  const diff = daysUntil(iso);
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
