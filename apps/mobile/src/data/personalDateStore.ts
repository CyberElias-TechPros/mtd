/**
 * The store contract for personal dates.
 *
 * Two implementations satisfy it:
 *  - `store.native.ts` — SQLite via expo-sqlite, with the migrations in
 *    `schema.ts`. The product's real target.
 *  - `store.ts` — localStorage on web, so the browser preview persists across
 *    reloads instead of losing everything. Not a shipping store; a preview one.
 *
 * Nothing is seeded. A first run shows an empty state with `DATE_TEMPLATES`,
 * never somebody else's sample family.
 *
 * Metro picks the right file per platform, so screens import `./store` and never
 * know the difference. Everything above this line is pure TypeScript and is
 * tested without either.
 */
import type { PersonalDate } from '../domain/personalDate';

export interface PersonalDateStore {
  list(): Promise<PersonalDate[]>;
  get(id: string): Promise<PersonalDate | null>;
  insert(record: PersonalDate): Promise<void>;
  update(record: PersonalDate): Promise<void>;
  remove(id: string): Promise<void>;
  /** Clears every personal date. Used by Settings → Reset. */
  wipe(): Promise<void>;
  getFlag(key: string): Promise<string | null>;
  setFlag(key: string, value: string): Promise<void>;
}
