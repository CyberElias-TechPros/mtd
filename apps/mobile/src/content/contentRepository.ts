/**
 * The content read path, such as it is without a backend.
 *
 * Shape of the thing — and it is deliberately the shape a remote source slots
 * into, not a temporary hack:
 *
 *   cache (persisted)  ──►  snapshot  ──►  screens
 *          ▲
 *          └── refresh(): read the bundled catalogue, stamp it, persist it
 *
 * Why cache bundled data at all? Because the interesting behaviour is not the
 * fetch, it is the *staleness*. A catalogue served from disk with a fetch time
 * is what lets the app say "showing dates from 9 days ago" honestly, and it is
 * the same code path a network source will use (docs/06 §8).
 *
 * The cache lives in the existing key/value flags on both stores, so it works on
 * SQLite and on the web preview without a migration.
 */
import { BUNDLED_IDEAS, BUNDLED_OBSERVANCES, CATALOGUE_VERSION, type Idea } from './catalogue';
import { cacheIsStale, describeAge } from '../domain/content';
import type { Observance } from '../domain/observance';
import { getStore } from '../data/store';

const CACHE_KEY = 'content_catalogue_v1';

type CachePayload = {
  fetchedAt: string;
  version: string;
  observances: Observance[];
  ideas: Idea[];
};

export type ContentSnapshot = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  observances: Observance[];
  ideas: Idea[];
  fetchedAt: string | null;
  stale: boolean;
  /** "Showing dates from 3 days ago" — ready-made banner copy. */
  ageLabel: string;
  version: string;
  error: string | null;
};

const EMPTY: ContentSnapshot = {
  status: 'idle',
  observances: [],
  ideas: [],
  fetchedAt: null,
  stale: false,
  ageLabel: '',
  version: CATALOGUE_VERSION,
  error: null,
};

let snapshot: ContentSnapshot = EMPTY;
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function emit(next: Partial<ContentSnapshot>): void {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): ContentSnapshot {
  return snapshot;
}

function readCache(raw: string | null): CachePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachePayload>;
    if (!Array.isArray(parsed.observances) || typeof parsed.fetchedAt !== 'string') return null;
    if (parsed.version !== CATALOGUE_VERSION) return null; // a seed change invalidates it
    return {
      fetchedAt: parsed.fetchedAt,
      version: parsed.version ?? CATALOGUE_VERSION,
      observances: parsed.observances,
      ideas: Array.isArray(parsed.ideas) ? parsed.ideas : BUNDLED_IDEAS,
    };
  } catch {
    return null;
  }
}

async function writeCache(payload: CachePayload): Promise<void> {
  await getStore().setFlag(CACHE_KEY, JSON.stringify(payload));
}

/**
 * Refreshes the catalogue. Today this reads the bundle; a remote source replaces
 * the body of this function and nothing above it changes.
 */
export async function refreshCatalog({ now = new Date() }: { now?: Date } = {}): Promise<void> {
  emit({ status: snapshot.status === 'idle' ? 'loading' : snapshot.status, error: null });

  try {
    // A network source would await here. Keeping the await shape now means the
    // loading state is exercised on every cold start, not just in theory.
    await Promise.resolve();

    const payload: CachePayload = {
      fetchedAt: now.toISOString(),
      version: CATALOGUE_VERSION,
      observances: BUNDLED_OBSERVANCES,
      ideas: BUNDLED_IDEAS,
    };

    await writeCache(payload);
    emit({
      status: 'ready',
      observances: payload.observances,
      ideas: payload.ideas,
      fetchedAt: payload.fetchedAt,
      stale: false,
      ageLabel: describeAge(payload.fetchedAt, now),
      version: payload.version,
      error: null,
    });
  } catch (error) {
    emit({
      status: 'error',
      error: error instanceof Error ? error.message : 'The observance catalogue could not be read.',
    });
  }
}

/**
 * Loads once per session: cache first (instant, possibly stale), then refreshes
 * **only when it needs to**.
 *
 * This used to refresh on every launch, which had two consequences, both bad:
 * `stale` could never be observed (each load rewrote `fetchedAt` to now, so the
 * freshness check downstream was always false), and every cold start wrote the
 * whole catalogue back to disk for no reason. A cache with a seven-day window
 * that is rewritten every time you open the app is not a cache.
 *
 * So: a fresh cache is used as-is; a missing, unreadable, old, or
 * different-version cache is replaced. Pull-to-refresh on Home and Explore calls
 * `refreshCatalog` directly, which is the way to force it.
 */
export async function ensureCatalogLoaded(): Promise<void> {
  if (snapshot.status === 'ready' || loading) return loading ?? Promise.resolve();

  loading = (async () => {
    try {
      const cached = readCache(await getStore().getFlag(CACHE_KEY));

      if (cached) {
        const stale = cacheIsStale(cached.fetchedAt);
        emit({
          status: 'ready',
          observances: cached.observances,
          ideas: cached.ideas,
          fetchedAt: cached.fetchedAt,
          stale,
          ageLabel: describeAge(cached.fetchedAt),
          version: cached.version,
          error: null,
        });

        // Fresh enough: the first paint is the answer, and there is nothing to
        // write. The refresh below is for a cache that has actually aged out.
        if (!stale) return;
      }

      await refreshCatalog();
    } catch (error) {
      emit({
        status: 'error',
        error: error instanceof Error ? error.message : 'The observance catalogue could not be read.',
      });
    } finally {
      loading = null;
    }
  })();

  return loading;
}

/** Test seam. */
export function resetContentForTests(): void {
  snapshot = EMPTY;
  loading = null;
}
