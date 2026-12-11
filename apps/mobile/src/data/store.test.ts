/**
 * The preview store, on a fake `localStorage`.
 *
 * The behaviour is not written here: `storeContract.ts` holds it, and
 * `sqliteStore.test.ts` runs the same cases against the shipping store. What
 * stays in this file is what is specific to the web store — the corrupt-value
 * fallback, and the fact that it cannot run without storage.
 */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// Minimal localStorage before the module is imported.
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  get length() {
    return this.map.size;
  }
}
const storage = new MemoryStorage();
(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = storage;

const { getStore } = await import('./store.ts');
const { createRecord } = await import('../domain/personalDate.ts');
const { contractCases } = await import('./storeContract.ts');

const store = getStore();

beforeEach(() => {
  storage.clear();
});

// The same cases the SQLite store runs, under their own names.
for (const contractCase of contractCases) {
  test(`[web] ${contractCase.name}`, async () => {
    storage.clear();
    await contractCase.run(async () => {
      storage.clear();
      return getStore();
    });
  });
}

test('a fresh store is empty and reports no flags', async () => {
  assert.deepEqual(await store.list(), []);
  assert.equal(await store.getFlag('personal_dates_seeded'), null);
});

test('insert, list, get, update, remove', async () => {
  const record = createRecord(
    {
      name: 'Ada',
      relationship: 'Sister',
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: null,
    },
    { id: 'pd_1', now: new Date('2026-12-10T09:00:00.000Z') },
  );

  await store.insert(record);
  assert.equal((await store.list()).length, 1);
  assert.equal((await store.get('pd_1'))?.name, 'Ada');

  await store.update({
    ...record,
    name: 'Ada (edited)',
    reminderDaysBefore: 30,
    updatedAt: '2026-12-11T09:00:00.000Z',
  });
  const updated = await store.get('pd_1');
  assert.equal(updated?.name, 'Ada (edited)');
  assert.equal(updated?.reminderDaysBefore, 30);
  assert.equal(updated?.createdAt, '2026-12-10T09:00:00.000Z', 'createdAt is not rewritten');

  await store.remove('pd_1');
  assert.equal(await store.get('pd_1'), null);
});

test('list is ordered by name, case-insensitively', async () => {
  for (const name of ['zara', 'Ada', "mum's"]) {
    await store.insert(
      createRecord({
        name,
        relationship: null,
        category: 'birthday',
        anchor: '1990-01-01',
        rule: 'annual',
        reminderDaysBefore: null,
        note: null,
      }),
    );
  }
  assert.deepEqual(
    (await store.list()).map((r) => r.name),
    ['Ada', "mum's", 'zara'],
  );
});

test('nothing is seeded, and a wipe leaves an empty store', async () => {
  assert.deepEqual(await store.list(), [], 'a first run shows an empty state, not sample people');

  await store.insert(
    createRecord({
      name: 'Ada',
      relationship: null,
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: null,
    }),
  );
  await store.wipe();
  assert.equal((await store.list()).length, 0);
  assert.equal(await store.getFlag('personal_dates_seeded'), null, 'the old seed flag is gone');
});

test('a corrupt stored value degrades to empty rather than throwing', async () => {
  storage.setItem('mtd.personal-dates.v1', '{not json');
  assert.deepEqual(await store.list(), []);
});

test('flags round-trip and update in place', async () => {
  await store.setFlag('a', '1');
  await store.setFlag('b', '2');
  await store.setFlag('a', '3');
  assert.equal(await store.getFlag('a'), '3');
  assert.equal(await store.getFlag('b'), '2');
  assert.equal(await store.getFlag('missing'), null);
});
