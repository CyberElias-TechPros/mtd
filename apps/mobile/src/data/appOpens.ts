/**
 * Persistence for the open history: the flags, and nothing else.
 *
 * The behaviour lives in `domain/openHistory.ts` and is tested there. This file
 * is deliberately thin because it imports the platform-resolved store, which a
 * Node test cannot load (`./store` resolves to `store.native.ts` on a phone).
 */
import { mergeOpenDate, parseOpenDates } from '../domain/openHistory.ts';
import type { ISODate } from '../domain/occurrence.ts';
import { getStore } from './store';

const OPEN_DATES_KEY = 'app_open_dates';

export async function loadOpenDates(): Promise<ISODate[]> {
  return parseOpenDates(await getStore().getFlag(OPEN_DATES_KEY));
}

/** Call on launch and on foreground. Idempotent within a day. */
export async function recordOpen(today: ISODate): Promise<ISODate[]> {
  const store = getStore();
  const existing = parseOpenDates(await store.getFlag(OPEN_DATES_KEY));
  const next = mergeOpenDate(existing, today);
  if (next !== existing) await store.setFlag(OPEN_DATES_KEY, JSON.stringify(next));
  return next;
}
