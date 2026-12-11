import { useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  ensureCatalogLoaded,
  getSnapshot,
  refreshCatalog,
  subscribe,
  type ContentSnapshot,
} from '../content/contentRepository';
import { useToday } from './useToday';
import { upcomingObservances, type ObservanceOccurrence } from '../domain/observance';

/**
 * The observance catalogue, loaded once and shared.
 *
 * The first paint comes from cache (or the bundle), so no screen waits on
 * content; the refresh runs behind it. A stale cache is reported rather than
 * hidden — see docs/06 §4.
 */
export function useContent(): ContentSnapshot & { refresh: () => Promise<void> } {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void ensureCatalogLoaded();
  }, []);

  return { ...snapshot, refresh: () => refreshCatalog() };
}

/** Upcoming public observances inside a window, computed from the catalogue. */
export function useUpcomingObservances(horizonDays = 365): {
  status: ContentSnapshot['status'];
  occurrences: ObservanceOccurrence[];
} {
  const { status, observances } = useContent();
  const today = useToday();

  const occurrences = useMemo(
    () => upcomingObservances(observances, { from: today, horizonDays }),
    [observances, horizonDays, today],
  );

  return { status, occurrences };
}
