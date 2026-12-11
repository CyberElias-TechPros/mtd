/**
 * Occurrence tests.
 *
 * Run with `npm test` (`node --test`). No framework, no mocks: these are pure
 * calendar functions, and the failures worth catching are the ones a user would
 * hit — a leap-day birthday, a rent due on the 31st, a date that stops
 * repeating.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  daysBetween,
  daysInMonth,
  nextOccurrence,
  occurrencesOn,
  parseISO,
  reminderDate,
  toISO,
  todayISO,
  upcomingOccurrences,
  type PersonalDate,
} from './occurrence.ts';

/** Indexed access in tests is deliberate; fail loudly if the list is empty. */
function at<T>(items: T[], index = 0): T {
  const item = items[index];
  if (item === undefined) throw new Error(`expected an item at index ${index}`);
  return item;
}

function record(partial: Partial<PersonalDate> & Pick<PersonalDate, 'anchor'>): PersonalDate {
  return {
    id: partial.id ?? 'pd_test',
    name: partial.name ?? 'Test date',
    relationship: null,
    category: 'birthday',
    rule: partial.rule ?? 'annual',
    reminderDaysBefore: partial.reminderDaysBefore ?? null,
    note: null,
    observanceId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

test('parseISO rejects impossible calendar dates', () => {
  assert.equal(parseISO('2026-02-30'), null);
  assert.equal(parseISO('2026-13-01'), null);
  assert.equal(parseISO('2026-1-01'), null);
  assert.equal(parseISO('not-a-date'), null);
  assert.deepEqual(parseISO('2026-02-28'), { year: 2026, month: 2, day: 28 });
  assert.deepEqual(parseISO('2024-02-29'), { year: 2024, month: 2, day: 29 });
});

test('daysInMonth knows the leap years, including century rules', () => {
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2025, 2), 28);
  assert.equal(daysInMonth(2000, 2), 29); // divisible by 400
  assert.equal(daysInMonth(1900, 2), 28); // divisible by 100, not 400
  assert.equal(daysInMonth(2026, 12), 31);
  assert.equal(daysInMonth(2026, 4), 30);
});

test('day arithmetic crosses month, year, and leap boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(addDays('2025-02-28', 1), '2025-03-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-12-01', '2027-01-01'), 31);
  assert.equal(daysBetween('2026-12-01', '2026-11-01'), -30);
});

test('annual: this year when the date is still ahead, next year when it has passed', () => {
  const birthday = record({ anchor: '1994-12-14' });
  assert.equal(nextOccurrence(birthday, '2026-12-10'), '2026-12-14');
  assert.equal(nextOccurrence(birthday, '2026-12-14'), '2026-12-14', 'today counts as upcoming');
  assert.equal(nextOccurrence(birthday, '2026-12-15'), '2027-12-14');
});

test('annual: a 29 February anchor is observed on 28 February in common years', () => {
  const leapBirthday = record({ anchor: '2024-02-29' });
  assert.equal(nextOccurrence(leapBirthday, '2027-01-01'), '2027-02-28');
  assert.equal(nextOccurrence(leapBirthday, '2027-03-01'), '2028-02-29', 'leap year keeps the real day');
});

test('monthly: clamps to the end of shorter months rather than skipping', () => {
  const rent = record({ anchor: '2026-01-31', rule: 'monthly', category: 'custom' });
  assert.equal(nextOccurrence(rent, '2026-02-01'), '2026-02-28');
  assert.equal(nextOccurrence(rent, '2028-02-01'), '2028-02-29');
  assert.equal(nextOccurrence(rent, '2026-04-15'), '2026-04-30');
  assert.equal(nextOccurrence(rent, '2026-05-31'), '2026-05-31', 'today counts');
  assert.equal(nextOccurrence(rent, '2026-06-01'), '2026-06-30', 'June has 30 days, so the 31st clamps');
});

test('monthly: December rolls into January of the next year', () => {
  const bill = record({ anchor: '2025-12-05', rule: 'monthly', category: 'custom' });
  assert.equal(nextOccurrence(bill, '2026-12-06'), '2027-01-05');
});

test('weekly: keeps the anchor weekday and steps from it', () => {
  const run = record({ anchor: '2026-01-01', rule: 'weekly', category: 'custom' });
  // 2026-01-01 was a Thursday.
  assert.equal(nextOccurrence(run, '2026-12-10'), '2026-12-10');
  assert.equal(nextOccurrence(run, '2026-12-11'), '2026-12-17');
  assert.equal(nextOccurrence(run, '2026-12-17'), '2026-12-17');
});

test('once: the anchor only, and nothing once it has passed', () => {
  const wedding = record({ anchor: '2026-12-20', rule: 'once', category: 'anniversary' });
  assert.equal(nextOccurrence(wedding, '2026-12-10'), '2026-12-20');
  assert.equal(nextOccurrence(wedding, '2026-12-20'), '2026-12-20');
  assert.equal(nextOccurrence(wedding, '2026-12-21'), null);
});

test('upcomingOccurrences sorts across records and expands monthly repeats', () => {
  const records = [
    record({ id: 'a', name: 'Ada', anchor: '1990-12-14' }),
    record({ id: 'b', name: 'Rent', anchor: '2026-01-01', rule: 'monthly', category: 'custom' }),
    record({ id: 'c', name: 'Mum', anchor: '1962-01-02' }),
  ];
  const list = upcomingOccurrences(records, { from: '2026-12-10', horizonDays: 90 });

  assert.deepEqual(
    list.slice(0, 4).map((o) => `${o.date} ${o.record.name}`),
    ['2026-12-14 Ada', '2027-01-01 Rent', '2027-01-02 Mum', '2027-02-01 Rent'],
  );
  assert.equal(at(list).daysAway, 4);
  assert.equal(
    list.some((o) => o.isToday),
    false,
  );
});

test('upcomingOccurrences respects the horizon', () => {
  const records = [record({ id: 'x', name: 'Far away', anchor: '1990-06-01' })];
  assert.equal(upcomingOccurrences(records, { from: '2026-12-10', horizonDays: 30 }).length, 0);
  assert.equal(upcomingOccurrences(records, { from: '2026-12-10', horizonDays: 200 }).length, 1);
});

test('occurrencesOn finds today across rules', () => {
  const records = [
    record({ id: 'a', name: 'Ada', anchor: '1990-12-14' }),
    record({ id: 'b', name: 'Rent', anchor: '2026-01-14', rule: 'monthly', category: 'custom' }),
    record({ id: 'c', name: 'Mum', anchor: '1962-01-02' }),
  ];
  assert.deepEqual(
    occurrencesOn(records, '2026-12-14').map((r) => r.name),
    ['Ada', 'Rent'],
  );
  assert.deepEqual(occurrencesOn(records, '2026-12-15'), []);
});

test('reminderDate subtracts lead time and respects "no reminder"', () => {
  const birthday = record({ anchor: '1990-12-14', reminderDaysBefore: 7 });
  assert.equal(reminderDate(birthday, '2026-12-14'), '2026-12-07');
  assert.equal(reminderDate({ ...birthday, reminderDaysBefore: 0 }, '2026-12-14'), '2026-12-14');
  assert.equal(reminderDate({ ...birthday, reminderDaysBefore: null }, '2026-12-14'), null);
});

test('todayISO is the device day, with no time-zone drift', () => {
  // 23:30 local time is still today locally, even if UTC has rolled over.
  const late = new Date(2026, 11, 10, 23, 30, 0);
  assert.equal(todayISO(late), toISO(2026, 12, 10));
  const early = new Date(2026, 11, 11, 0, 15, 0);
  assert.equal(todayISO(early), toISO(2026, 12, 11));
});
