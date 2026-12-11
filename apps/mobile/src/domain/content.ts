/**
 * Freshness rules for cached content.
 *
 * Observance dates change rarely — a public holiday list is stable for years —
 * but the *sources* behind them are reviewed on a cadence, and a catalogue that
 * silently presents year-old review dates as current is the kind of quiet
 * inaccuracy this product exists to avoid. So the cache carries when it was
 * fetched, and the UI says so.
 *
 * A week is the right window for this content: long enough that nobody is
 * nagged, short enough that a review date a month stale is flagged.
 */

export const CONTENT_TTL_DAYS = 7;

export type CacheStamp = {
  /** ISO instant of the last successful refresh. */
  fetchedAt: string;
  /** Catalogue version, so a seed change invalidates the cache. */
  version: string;
};

export function cacheAgeDays(fetchedAt: string | null, now: Date = new Date()): number | null {
  if (!fetchedAt) return null;
  const then = Date.parse(fetchedAt);
  if (Number.isNaN(then)) return null;
  return (now.getTime() - then) / 86_400_000;
}

/** True when the cache is missing, unparseable, or older than the window. */
export function cacheIsStale(
  fetchedAt: string | null,
  now: Date = new Date(),
  ttlDays: number = CONTENT_TTL_DAYS,
): boolean {
  const age = cacheAgeDays(fetchedAt, now);
  if (age === null) return true;
  return age > ttlDays;
}

/**
 * Human phrasing for the banner: "Showing dates from 3 days ago". Deliberately
 * rounded down — "1 day ago" for 30 hours reads as a bug to a user.
 */
export function describeAge(fetchedAt: string | null, now: Date = new Date()): string {
  const age = cacheAgeDays(fetchedAt, now);
  if (age === null) return 'Showing bundled dates';
  if (age < 1) {
    const hours = Math.max(1, Math.floor(age * 24));
    return `Showing dates from ${hours} hour${hours === 1 ? '' : 's'} ago`;
  }
  const days = Math.floor(age);
  if (days < 30) return `Showing dates from ${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  return `Showing dates from ${months} month${months === 1 ? '' : 's'} ago`;
}
