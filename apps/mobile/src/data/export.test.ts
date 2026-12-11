import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPORT_FORMAT_VERSION, buildExport, countRecords } from './export.ts';
import { createRecord } from '../domain/personalDate.ts';

const at = (iso: string) => ({ now: new Date(iso) });

const records = [
  createRecord(
    {
      name: 'Ada',
      relationship: 'Sister',
      category: 'birthday',
      anchor: '1998-12-14',
      rule: 'annual',
      reminderDaysBefore: 7,
      note: null,
    },
    { id: 'pd_a', ...at('2026-12-10T09:00:00.000Z') },
  ),
  createRecord(
    {
      name: 'Rent',
      relationship: null,
      category: 'custom',
      anchor: '2026-01-05',
      rule: 'monthly',
      reminderDaysBefore: null,
      note: null,
    },
    { id: 'pd_b', ...at('2026-12-10T09:00:00.000Z') },
  ),
];

test('the export is valid JSON with the documented shape', () => {
  const parsed = JSON.parse(buildExport(records, at('2026-12-11T10:00:00.000Z')));
  assert.equal(parsed.app, 'Mark The Date');
  assert.equal(parsed.formatVersion, EXPORT_FORMAT_VERSION);
  assert.equal(parsed.exportedAt, '2026-12-11T10:00:00.000Z');
  assert.equal(parsed.counts.personalDates, 2);
  assert.equal(parsed.personalDates.length, 2);
});

test('counts describe the rules and reminders honestly', () => {
  const counts = countRecords(records);
  assert.deepEqual(counts, {
    personalDates: 2,
    annual: 1,
    monthly: 1,
    weekly: 0,
    once: 0,
    withReminders: 1,
  });
});

test('records read in name order, and the details survive', () => {
  const parsed = JSON.parse(buildExport(records));
  assert.deepEqual(
    parsed.personalDates.map((r: { name: string }) => r.name),
    ['Ada', 'Rent'],
  );
  assert.equal(parsed.personalDates[0].relationship, 'Sister');
  assert.equal(parsed.personalDates[0].anchor, '1998-12-14');
});

test('an empty store exports a valid, empty bundle', () => {
  const parsed = JSON.parse(buildExport([]));
  assert.equal(parsed.counts.personalDates, 0);
  assert.deepEqual(parsed.personalDates, []);
});
