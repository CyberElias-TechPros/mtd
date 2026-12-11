/**
 * Import, tested against the thing it has to read: a real export.
 *
 * The important cases are the ugly ones — a file from another phone that
 * overlaps what is already here, a paste with two broken entries in it, a
 * fragment of JSON, and something that is simply not an export at all. Those
 * are the states a restore actually meets.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IMPORT_MAX_RECORDS, mergeImport, parseImport } from './import.ts';
import { buildExport } from '../data/export.ts';
import { createRecord, type PersonalDate } from './personalDate.ts';

const NOW = new Date('2026-12-10T09:00:00.000Z');
const at = { now: NOW };

function record(name: string, overrides: Partial<Parameters<typeof createRecord>[0]> = {}) {
  return createRecord(
    {
      name,
      relationship: 'Sister',
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: null,
      ...overrides,
    },
    { id: `pd_${name.toLowerCase()}`, now: NOW },
  );
}

test('an export round-trips: what went out comes back identical', () => {
  const original = [record('Ada'), record('Rent', { category: 'custom', rule: 'monthly' })];
  const outcome = parseImport(buildExport(original, at), at);

  assert.equal(outcome.ok, true);
  assert.equal(outcome.error, null);
  assert.equal(outcome.rejected, 0);
  assert.equal(outcome.formatVersion, 1);
  assert.deepEqual(outcome.records, original);
});

test('a bare array of records is accepted, for a fragment pasted by hand', () => {
  const outcome = parseImport(JSON.stringify([record('Ada')]), at);
  assert.equal(outcome.ok, true);
  assert.equal(outcome.records.length, 1);
  assert.equal(outcome.formatVersion, null);
});

test('good entries survive a file with bad ones, and the bad ones are counted', () => {
  const payload = {
    formatVersion: 1,
    personalDates: [
      record('Ada'),
      { name: '', anchor: '1998-12-14', category: 'birthday', rule: 'annual' },
      { name: 'Broken date', anchor: '2026-02-30', category: 'birthday', rule: 'annual' },
      { name: 'Unknown kind', anchor: '1990-01-01', category: 'holiday', rule: 'annual' },
      record('Rent', { category: 'custom', rule: 'monthly' }),
    ],
  };

  const outcome = parseImport(JSON.stringify(payload), at);
  assert.equal(outcome.ok, true);
  assert.equal(outcome.records.length, 2);
  assert.equal(outcome.rejected, 3);
});

test('nothing readable is an error that says what a date needs', () => {
  const outcome = parseImport(JSON.stringify({ personalDates: [{ nope: true }] }), at);
  assert.equal(outcome.ok, false);
  assert.equal(outcome.records.length, 0);
  assert.match(outcome.error ?? '', /name|date/i);
});

test('text that is not JSON fails without throwing', () => {
  for (const text of ['', '   ', 'not json', '{"personalDates":', '<html></html>']) {
    const outcome = parseImport(text, at);
    assert.equal(outcome.ok, false);
    assert.ok((outcome.error ?? '').length > 0, `${JSON.stringify(text)} should explain itself`);
  }
});

test('JSON that is not an export is refused, not guessed at', () => {
  assert.equal(parseImport('{"dates":[]}', at).ok, false);
  assert.equal(parseImport('42', at).ok, false);
  assert.equal(parseImport('null', at).ok, false);
});

test('a record without an id is given one rather than dropped', () => {
  const outcome = parseImport(
    JSON.stringify([{ name: 'Ada', anchor: '1998-12-14', category: 'birthday', rule: 'annual' }]),
    at,
  );
  assert.equal(outcome.records.length, 1);
  assert.match(outcome.records[0]?.id ?? '', /^pd_/);
});

test('importing the same export twice adds nothing the second time', () => {
  const existing = [record('Ada')];
  const incoming = parseImport(buildExport(existing, at), at).records;

  const merged = mergeImport(existing, incoming);
  assert.equal(merged.added.length, 0);
  assert.equal(merged.duplicates, 1);
});

test('the same day with a different id is still the same date', () => {
  const existing = [record('Ada')];
  const copy: PersonalDate = { ...record('ada'), id: 'pd_something_else' };

  const merged = mergeImport(existing, [copy]);
  assert.equal(merged.added.length, 0, 'a backup with regenerated ids must not duplicate');
  assert.equal(merged.duplicates, 1);
});

test('new dates are added and existing ones are never overwritten', () => {
  const existing = [record('Ada')];
  const edited: PersonalDate = { ...record('Ada'), note: 'changed on another device' };

  const merged = mergeImport(existing, [edited, record('Rent', { category: 'custom' })]);
  assert.equal(merged.added.length, 1);
  assert.equal(merged.added[0]?.name, 'Rent');
  assert.equal(merged.duplicates, 1);
});

test('a paste larger than the cap is truncated and says so', () => {
  const many = Array.from({ length: IMPORT_MAX_RECORDS + 5 }, (_, index) => record(`Person ${index}`));
  const outcome = parseImport(JSON.stringify(many), at);

  assert.equal(outcome.truncated, true);
  assert.equal(outcome.records.length, IMPORT_MAX_RECORDS);
});

test('a nonsense exportedAt is ignored rather than formatted into a crash', () => {
  const outcome = parseImport(
    JSON.stringify({ exportedAt: 'sometime last year', personalDates: [record('Ada')] }),
    at,
  );
  assert.equal(outcome.ok, true);
  assert.equal(outcome.exportedAt, null);
});

test('a record from a newer format still reads if its fields are valid', () => {
  const outcome = parseImport(
    JSON.stringify({
      app: 'Mark The Date',
      formatVersion: 99,
      personalDates: [record('Ada')],
    }),
    at,
  );
  assert.equal(outcome.ok, true);
  assert.equal(outcome.formatVersion, 99);
  assert.equal(outcome.records.length, 1);
});
