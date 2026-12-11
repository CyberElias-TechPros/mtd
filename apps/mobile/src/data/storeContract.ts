/**
 * One contract, both stores.
 *
 * The app has two implementations of `PersonalDateStore` — SQLite on a phone,
 * localStorage in the browser preview — and a screen that works on one and not
 * the other is a bug nobody would notice until a device tested it. So the
 * behaviour is written down once, here, and run against both:
 *
 *   sqliteStore.test.ts  → the shipping store, on a real SQLite engine
 *   store.test.ts        → the preview store, on a fake `localStorage`
 *
 * `describeStore` returns plain cases rather than registering tests itself, so
 * each caller wires them into `node:test` under its own name and a failure says
 * which store broke.
 */
import assert from 'node:assert/strict';
import { createRecord, NAME_MAX, NOTE_MAX } from '../domain/personalDate.ts';
import type { PersonalDate } from '../domain/personalDate.ts';
import type { PersonalDateStore } from './personalDateStore.ts';

const NOW = new Date('2026-12-10T09:00:00.000Z');

function draft(overrides: Partial<Parameters<typeof createRecord>[0]> = {}) {
  return {
    name: 'Ada',
    relationship: 'Sister',
    category: 'birthday' as const,
    anchor: '1998-12-14',
    rule: 'annual' as const,
    reminderDaysBefore: 7,
    note: null,
    ...overrides,
  };
}

export const contractCases: {
  name: string;
  run: (makeStore: () => Promise<PersonalDateStore>) => Promise<void>;
}[] = [
  {
    name: 'a new store is empty and has no flags',
    run: async (makeStore) => {
      const store = await makeStore();
      assert.deepEqual(await store.list(), []);
      assert.equal(await store.get('nobody'), null);
      assert.equal(await store.getFlag('anything'), null);
    },
  },
  {
    name: 'insert → get round-trips every field',
    run: async (makeStore) => {
      const store = await makeStore();
      const record = createRecord(draft({ note: 'Prefers a call to a gift.' }), { ...NOW_ARG });
      await store.insert(record);

      const read = await store.get(record.id);
      assert.ok(read);
      assert.deepEqual(read, record);
    },
  },
  {
    name: 'list is ordered by name, case-insensitively',
    run: async (makeStore) => {
      const store = await makeStore();
      for (const name of ['zara', 'Ada', 'mum']) {
        await store.insert(createRecord(draft({ name }), { ...NOW_ARG }));
      }
      const names = (await store.list()).map((r) => r.name);
      assert.deepEqual(names, ['Ada', 'mum', 'zara']);
    },
  },
  {
    name: 'update changes the record and leaves the id alone',
    run: async (makeStore) => {
      const store = await makeStore();
      const record = createRecord(draft(), { ...NOW_ARG });
      await store.insert(record);

      const changed: PersonalDate = {
        ...record,
        name: 'Ada (birthday)',
        reminderDaysBefore: null,
        updatedAt: '2026-12-11T09:00:00.000Z',
      };
      await store.update(changed);

      const read = await store.get(record.id);
      assert.equal(read?.name, 'Ada (birthday)');
      assert.equal(read?.reminderDaysBefore, null);
      assert.equal(read?.updatedAt, '2026-12-11T09:00:00.000Z');
      assert.equal((await store.list()).length, 1, 'an update is not an insert');
    },
  },
  {
    name: 'remove deletes one record, and removing it twice is not an error',
    run: async (makeStore) => {
      const store = await makeStore();
      const a = createRecord(draft({ name: 'A' }), { ...NOW_ARG });
      const b = createRecord(draft({ name: 'B' }), { ...NOW_ARG });
      await store.insert(a);
      await store.insert(b);

      await store.remove(a.id);
      assert.deepEqual(
        (await store.list()).map((r) => r.name),
        ['B'],
      );
      await store.remove(a.id);
      assert.equal((await store.list()).length, 1);
    },
  },
  {
    name: 'wipe clears records and leaves flags',
    run: async (makeStore) => {
      const store = await makeStore();
      await store.setFlag('onboarding_done', 'true');
      await store.insert(createRecord(draft(), { ...NOW_ARG }));

      await store.wipe();
      assert.deepEqual(await store.list(), []);
      assert.equal(await store.getFlag('onboarding_done'), 'true', 'wiping dates is not wiping settings');
    },
  },
  {
    name: 'flags overwrite rather than duplicate',
    run: async (makeStore) => {
      const store = await makeStore();
      await store.setFlag('k', 'one');
      await store.setFlag('k', 'two');
      assert.equal(await store.getFlag('k'), 'two');
    },
  },
  {
    name: 'names survive unicode, apostrophes, and the length limit',
    run: async (makeStore) => {
      const store = await makeStore();
      const longName = 'A'.repeat(NAME_MAX);
      for (const name of ["Ada's birthday", 'Ọ̀ṣun', longName, 'Zoë 🎂']) {
        await store.insert(createRecord(draft({ name }), { ...NOW_ARG }));
      }
      const names = (await store.list()).map((r) => r.name);
      assert.ok(names.includes("Ada's birthday"));
      assert.ok(names.includes('Ọ̀ṣun'));
      assert.ok(names.includes('Zoë 🎂'));
      assert.equal(names.filter((n) => n.length === NAME_MAX).length, 1);
    },
  },
  {
    name: 'a note at the limit is stored, and an empty one is null',
    run: async (makeStore) => {
      const store = await makeStore();
      const longNote = 'n'.repeat(NOTE_MAX);
      const withNote = createRecord(draft({ note: longNote }), { ...NOW_ARG });
      const withoutNote = createRecord(draft({ name: 'B', note: null }), { ...NOW_ARG });
      await store.insert(withNote);
      await store.insert(withoutNote);

      assert.equal((await store.get(withNote.id))?.note, longNote);
      assert.equal((await store.get(withoutNote.id))?.note, null);
    },
  },
  {
    name: 'records with the same anchor both survive',
    run: async (makeStore) => {
      const store = await makeStore();
      await store.insert(createRecord(draft({ name: 'Ada', anchor: '2000-01-01' }), { ...NOW_ARG }));
      await store.insert(createRecord(draft({ name: 'Ada two', anchor: '2000-01-01' }), { ...NOW_ARG }));
      assert.equal((await store.list()).length, 2, 'twin birthdays are not a conflict');
    },
  },
];

const NOW_ARG = { now: NOW };
