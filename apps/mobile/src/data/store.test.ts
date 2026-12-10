/**
 * Store tests — run against the web (localStorage) implementation with a small
 * in-process shim, because it is the implementation this environment can
 * execute end to end. The SQLite store is covered by `scripts/verify-schema.mjs`,
 * which runs the same records through a real SQLite engine.
 */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// Minimal localStorage before the module is imported.
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.get(key) ?? null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
  clear() { this.map.clear(); }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  get length() { return this.map.size; }
}
const storage = new MemoryStorage();
(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = storage;

const { getStore } = await import('./store.ts');
const { SEED_DATES, SEED_FLAG, seedIfNeeded } = await import('./personalDateStore.ts');
const { createRecord } = await import('../domain/personalDate.ts');

const store = getStore();

beforeEach(() => {
  storage.clear();
});

test('a fresh store is empty and reports no flags', async () => {
  assert.deepEqual(await store.list(), []);
  assert.equal(await store.getFlag(SEED_FLAG), null);
});

test('insert, list, get, update, remove', async () => {
  const record = createRecord(
    { name: 'Ada', relationship: 'Sister', category: 'birthday', anchor: '1998-12-14', rule: 'annual', reminderDaysBefore: 7, note: null },
    { id: 'pd_1', now: new Date('2026-12-10T09:00:00.000Z') },
  );

  await store.insert(record);
  assert.equal((await store.list()).length, 1);
  assert.equal((await store.get('pd_1'))?.name, 'Ada');

  await store.update({ ...record, name: 'Ada (edited)', reminderDaysBefore: 30, updatedAt: '2026-12-11T09:00:00.000Z' });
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
      createRecord({ name, relationship: null, category: 'birthday', anchor: '1990-01-01', rule: 'annual', reminderDaysBefore: null, note: null }),
    );
  }
  assert.deepEqual((await store.list()).map((r) => r.name), ['Ada', "mum's", 'zara']);
});

test('the seed runs once, and deleting dates does not bring it back', async () => {
  await seedIfNeeded(store, { now: new Date('2026-12-10T09:00:00.000Z') });
  assert.equal((await store.list()).length, SEED_DATES.length);
  assert.equal(await store.getFlag(SEED_FLAG), 'true');

  await store.wipe();
  assert.equal((await store.list()).length, 0);

  await seedIfNeeded(store);
  assert.equal((await store.list()).length, 0, 'samples must not return after a wipe');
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
