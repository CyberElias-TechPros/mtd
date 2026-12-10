/**
 * One shared view of the personal-date store.
 *
 * Screens live in different tabs and stay mounted, so a screen-local `useState`
 * would show stale data the moment another tab writes a date. This module holds
 * a single snapshot, notifies subscribers, and is consumed through
 * `useSyncExternalStore` — the supported React 18+ pattern for external stores,
 * and the reason My Dates and Home agree without a context provider.
 *
 * Load order on first use: seed (once per device) → list → ready.
 */
import { createRecord, updateRecord, type PersonalDate, type PersonalDateDraft } from '../domain/personalDate';
import { getStore } from './store';
import { seedIfNeeded, type PersonalDateStore } from './personalDateStore';

export type Snapshot = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  records: PersonalDate[];
  error: string | null;
};

const listeners = new Set<() => void>();

let snapshot: Snapshot = { status: 'idle', records: [], error: null };
let inFlight: Promise<void> | null = null;

function setSnapshot(next: Snapshot): void {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function messageFrom(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong reading your dates.';
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stable between writes, so `useSyncExternalStore` does not loop. */
export function getSnapshot(): Snapshot {
  return snapshot;
}

async function withStore<T>(fn: (store: PersonalDateStore) => Promise<T>): Promise<T> {
  return fn(getStore());
}

export async function load({ seed = true }: { seed?: boolean } = {}): Promise<void> {
  if (inFlight) return inFlight;

  setSnapshot({ ...snapshot, status: snapshot.status === 'idle' ? 'loading' : snapshot.status });

  inFlight = (async () => {
    try {
      const records = await withStore(async (store) => {
        if (seed) await seedIfNeeded(store);
        return store.list();
      });
      setSnapshot({ status: 'ready', records, error: null });
    } catch (error) {
      setSnapshot({ status: 'error', records: snapshot.records, error: messageFrom(error) });
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

/** Loads once per app session; safe to call from every screen's effect. */
export function ensureLoaded(): void {
  if (snapshot.status === 'idle') void load();
}

export async function addDate(draft: PersonalDateDraft): Promise<PersonalDate> {
  const record = createRecord(draft);
  await withStore((store) => store.insert(record));
  await load({ seed: false });
  return record;
}

export async function editDate(id: string, draft: PersonalDateDraft): Promise<PersonalDate | null> {
  const existing = snapshot.records.find((record) => record.id === id) ?? (await withStore((s) => s.get(id)));
  if (!existing) return null;
  const next = updateRecord(existing, draft);
  await withStore((store) => store.update(next));
  await load({ seed: false });
  return next;
}

export async function removeDate(id: string): Promise<void> {
  await withStore((store) => store.remove(id));
  await load({ seed: false });
}

/** Clears every date. The seed flag survives, so samples do not come back. */
export async function removeAllDates(): Promise<void> {
  await withStore((store) => store.wipe());
  await load({ seed: false });
}

/** Test seam: forget the cached snapshot between test cases. */
export function resetSnapshotForTests(): void {
  snapshot = { status: 'idle', records: [], error: null };
  inFlight = null;
}
