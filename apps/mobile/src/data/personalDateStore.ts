/**
 * The store contract for personal dates, and the first-run seed.
 *
 * Two implementations satisfy it:
 *  - `store.native.ts` — SQLite via expo-sqlite, with the migrations in
 *    `schema.ts`. The product's real target.
 *  - `store.ts` — localStorage on web, so the browser preview persists across
 *    reloads instead of losing everything. Not a shipping store; a preview one.
 *
 * Metro picks the right file per platform, so screens import `./store` and never
 * know the difference. Everything above this line is pure TypeScript and is
 * tested without either.
 */
import type { PersonalDate, PersonalDateDraft } from '../domain/personalDate';
import { createRecord } from '../domain/personalDate.ts';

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

export const SEED_FLAG = 'personal_dates_seeded';

/**
 * First-run sample dates.
 *
 * Deliberately the same three the scaffold showed before persistence existed:
 * a sister's birthday, a mother's birthday that falls on Christmas, and a work
 * anniversary. They exercise an intersection with a public observance (Christmas),
 * a near-term reminder, and a date in the next calendar year. The UI labels them
 * as samples until the user edits or deletes them — the flag means deleting them
 * is final.
 */
export const SEED_DATES: { draft: PersonalDateDraft; id: string }[] = [
  {
    id: 'seed_ada',
    draft: {
      name: "Ada's birthday",
      relationship: 'Sister',
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: 'She prefers a call to a gift.',
    },
  },
  {
    id: 'seed_mum',
    draft: {
      name: "Mum's birthday",
      relationship: 'Mother',
      category: 'birthday',
      anchor: '1962-12-25',
      rule: 'annual',
      reminderDaysBefore: 14,
      note: null,
    },
  },
  {
    id: 'seed_work',
    draft: {
      name: 'Work anniversary',
      relationship: 'Work',
      category: 'milestone',
      anchor: '2021-01-12',
      rule: 'annual',
      reminderDaysBefore: 1,
      note: null,
    },
  },
];

/**
 * Seeds the sample dates once, on a device that has never been seeded.
 *
 * Guarded by a flag rather than by "is the table empty": a user who deletes all
 * three samples must not find them again on next launch. That is the difference
 * between a demo and a product.
 */
export async function seedIfNeeded(
  store: PersonalDateStore,
  { now = new Date() }: { now?: Date } = {},
): Promise<void> {
  const seeded = await store.getFlag(SEED_FLAG);
  if (seeded === 'true') return;

  const existing = await store.list();
  if (existing.length === 0) {
    for (const { draft, id } of SEED_DATES) {
      await store.insert(createRecord(draft, { now, id }));
    }
  }
  await store.setFlag(SEED_FLAG, 'true');
}
