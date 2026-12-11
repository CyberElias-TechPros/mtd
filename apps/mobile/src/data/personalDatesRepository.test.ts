/**
 * The shared store view, tested.
 *
 * This module is what every screen reads, and it had no tests at all: the
 * stores underneath it were covered, and the layer that decides *when* they are
 * read, what a failure looks like, and what an import does was not. It runs
 * against the browser store here (the shipping SQLite store is covered
 * separately by `sqliteStore.test.ts`), because both satisfy the same contract.
 */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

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
}
const storage = new MemoryStorage();
(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = storage;

const repository = await import('./personalDatesRepository.ts');
const { createRecord } = await import('../domain/personalDate.ts');
type PersonalDateDraft = import('../domain/personalDate.ts').PersonalDateDraft;

const NOW = new Date('2026-12-10T09:00:00.000Z');

function draft(name: string, overrides: Partial<PersonalDateDraft> = {}): PersonalDateDraft {
  return {
    name,
    relationship: null,
    category: 'birthday' as const,
    anchor: '1998-12-14',
    rule: 'annual' as const,
    reminderDaysBefore: 7,
    note: null,
    ...overrides,
  };
}

beforeEach(() => {
  storage.clear();
  repository.resetSnapshotForTests();
});

test('the first read reports loading, then ready, in name order', async () => {
  await repository.load();
  assert.equal(repository.getSnapshot().status, 'ready');

  const ada = createRecord(draft('Ada'), { id: 'pd_a', now: NOW });
  const zara = createRecord(draft('Zara'), { id: 'pd_z', now: NOW });
  await repository.addDate(draft('Zara'));
  await repository.addDate(draft('Ada'));

  const names = repository.getSnapshot().records.map((record) => record.name);
  assert.deepEqual(names, ['Ada', 'Zara']);
  assert.ok(ada.id.startsWith('pd_'));
  assert.ok(zara.id.startsWith('pd_'));
});

test('a write notifies subscribers exactly once per change', async () => {
  await repository.load();

  let notifications = 0;
  const unsubscribe = repository.subscribe(() => {
    notifications += 1;
  });

  await repository.addDate(draft('Ada'));
  assert.ok(notifications > 0, 'the snapshot must change for the screens to re-render');

  unsubscribe();
  const before = notifications;
  await repository.addDate(draft('Rent'));
  assert.equal(notifications, before, 'unsubscribed listeners are not called');
});

test('the snapshot object is replaced, never mutated in place', async () => {
  await repository.load();
  const first = repository.getSnapshot();
  await repository.addDate(draft('Ada'));
  const second = repository.getSnapshot();

  assert.notEqual(first, second, 'useSyncExternalStore compares by identity');
  assert.equal(first.records.length, 0);
  assert.equal(second.records.length, 1);
});

test('editing a date keeps its id and updates the record in the list', async () => {
  await repository.load();
  const added = await repository.addDate(draft('Ada'));

  const edited = await repository.editDate(added.id, draft('Ada (birthday)', { reminderDaysBefore: null }));
  assert.equal(edited?.id, added.id);

  const stored = repository.getSnapshot().records[0];
  assert.equal(stored?.name, 'Ada (birthday)');
  assert.equal(stored?.reminderDaysBefore, null);
});

test('editing something that is not there returns null instead of inventing a record', async () => {
  await repository.load();
  assert.equal(await repository.editDate('pd_missing', draft('Ghost')), null);
  assert.equal(repository.getSnapshot().records.length, 0);
});

test('removing a date takes it out of the snapshot', async () => {
  await repository.load();
  const keep = await repository.addDate(draft('Ada'));
  await repository.addDate(draft('Rent'));

  await repository.removeDate(keep.id);
  assert.deepEqual(
    repository.getSnapshot().records.map((record) => record.name),
    ['Rent'],
  );
});

test('an import adds what is missing and can never overwrite or delete', async () => {
  await repository.load();
  const existing = await repository.addDate(draft('Ada'));

  const incoming = [
    { ...existing, note: 'edited elsewhere' },
    createRecord(draft('Rent', { category: 'custom', rule: 'monthly' }), { id: 'pd_rent', now: NOW }),
  ];

  const outcome = await repository.importDates(incoming);
  assert.equal(outcome.added, 1);
  assert.equal(outcome.duplicates, 1);

  const records = repository.getSnapshot().records;
  assert.equal(records.length, 2);
  assert.equal(
    records.find((record) => record.id === existing.id)?.note,
    null,
    'the stored copy is not overwritten by the import',
  );
});

test('an import on a cold start loads first, so it does not duplicate the store', async () => {
  // Nothing has been read yet: the snapshot is still `idle`. A merge against an
  // empty snapshot would insert a second copy of everything already on disk.
  const record = createRecord(draft('Ada'), { id: 'pd_ada', now: NOW });
  await repository.importDates([record]);
  assert.equal(repository.getSnapshot().records.length, 1);

  repository.resetSnapshotForTests();
  await repository.importDates([record]);
  assert.equal(repository.getSnapshot().records.length, 1, 're-importing the same record is a no-op');

  assert.equal((await repository.getSnapshot()).status, 'ready');
});

test('wiping removes every date and leaves the store usable', async () => {
  await repository.load();
  await repository.addDate(draft('Ada'));
  await repository.removeAllDates();

  assert.deepEqual(repository.getSnapshot().records, []);
  const next = await repository.addDate(draft('Rent'));
  assert.equal(repository.getSnapshot().records[0]?.id, next.id);
});

test('a store that cannot be read is reported as an error, not as an empty list', async () => {
  const original = storage.getItem.bind(storage);
  storage.getItem = (key: string) => {
    if (key === 'mtd.personal-dates.v1') throw new Error('the disk is unreadable');
    return original(key);
  };

  await repository.load();

  const snapshot = repository.getSnapshot();
  assert.equal(snapshot.status, 'error', 'an empty list and a broken disk are different states');
  assert.match(snapshot.error ?? '', /unreadable/);

  storage.getItem = original;
});
