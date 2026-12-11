/**
 * The open history, as pure functions.
 *
 * The metric (docs/01 §4) needs to know which days the app was opened. That list
 * is stored as a JSON array in the store's flags, and everything interesting
 * about it — parsing, de-duplication, pruning, staleness — lives here so it can
 * be tested without a store, a device or a clock.
 */
import { addDays, compareISO, type ISODate } from './occurrence.ts';

/** Long enough for a monthly date to be visible, short enough to stay small. */
export const KEEP_DAYS = 90;
const PRUNE_SLACK_DAYS = 14;

/** A corrupt or absent value is an empty history, never a crash on launch. */
export function parseOpenDates(raw: string | null): ISODate[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is ISODate => typeof entry === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry),
    );
  } catch {
    return [];
  }
}

/**
 * Adds today, prunes anything older than the metric window plus a fortnight, and
 * caps the list. Idempotent: opening the app twice in a day changes nothing.
 */
export function mergeOpenDate(dates: ISODate[], today: ISODate): ISODate[] {
  if (dates.includes(today)) return dates;

  const cutoff = addDays(today, -(KEEP_DAYS + PRUNE_SLACK_DAYS));
  const kept = dates.filter((date) => compareISO(date, cutoff) >= 0);
  return [...kept, today].slice(-KEEP_DAYS);
}

/** Days between the oldest stored open and today — `null` when there is none. */
export function historyAgeDays(dates: ISODate[], today: ISODate): number | null {
  if (dates.length === 0) return null;
  const oldest = [...dates].sort(compareISO)[0];
  if (!oldest) return null;
  const ms = Date.parse(`${today}T00:00:00.000Z`) - Date.parse(`${oldest}T00:00:00.000Z`);
  return Math.round(ms / 86_400_000);
}
