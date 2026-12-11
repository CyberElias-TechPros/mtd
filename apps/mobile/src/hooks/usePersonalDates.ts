import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { ensureLoaded, getSnapshot, subscribe, type Snapshot } from '../data/personalDatesRepository';
import { upcomingOccurrences, type Occurrence } from '../domain/occurrence';
import { useToday } from './useToday';

/**
 * The stored personal dates, shared across every screen.
 *
 * Subscription rather than a context provider: writing a date in My Dates must
 * update Home's "coming up" list without a re-render cascade through the tree,
 * and `useSyncExternalStore` is the primitive built for exactly that.
 */
export function usePersonalDates(): Snapshot {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  return snapshot;
}

/**
 * Upcoming occurrences inside a horizon, soonest first.
 *
 * Occurrences are computed, not stored: a record with a rule can produce a year
 * of rows, and recomputing is cheaper and more honest than caching dates that a
 * rule change would invalidate.
 */
export function useUpcomingPersonalDates({
  horizonDays = 365,
  limit = 100,
}: { horizonDays?: number; limit?: number } = {}): {
  status: Snapshot['status'];
  error: string | null;
  occurrences: Occurrence[];
} {
  const { status, records, error } = usePersonalDates();
  const today = useToday();

  const occurrences = useMemo(
    () => upcomingOccurrences(records, { from: today, horizonDays, max: limit }),
    [records, horizonDays, limit, today],
  );

  return { status, error, occurrences };
}
