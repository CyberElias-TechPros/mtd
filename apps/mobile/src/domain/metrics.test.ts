import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRecord } from './personalDate.ts';
import { describeReminderAction, reminderActionStats } from './metrics.ts';
import type { PersonalDate } from './occurrence.ts';

const TODAY = '2026-12-10';

function record(
  anchor: string,
  reminderDaysBefore: number | null,
  rule: PersonalDate['rule'] = 'annual',
  name = 'Ada',
) {
  return createRecord(
    { name, relationship: null, category: 'birthday', anchor, rule, reminderDaysBefore, note: null },
    { now: new Date('2026-01-01T00:00:00.000Z') },
  );
}

test('a reminder due today counts as acted when the app is opened today', () => {
  // Birthday on 17 Dec with a 7-day lead fires on 10 Dec.
  const stats = reminderActionStats([record('1990-12-17', 7)], ['2026-12-10'], { today: TODAY });
  assert.equal(stats.due, 1);
  assert.equal(stats.acted, 1);
  assert.equal(stats.rate, 1);
});

test('an open the next morning still counts; two days later does not', () => {
  const nextDay = reminderActionStats([record('1990-12-17', 7)], ['2026-12-11'], { today: TODAY });
  assert.equal(nextDay.acted, 1);

  const late = reminderActionStats([record('1990-12-17', 7)], ['2026-12-12'], { today: TODAY });
  assert.equal(late.acted, 0);
  assert.equal(late.rate, 0);
});

test('nothing due is null, not zero percent', () => {
  const stats = reminderActionStats([record('1990-06-01', 7)], ['2026-12-10'], { today: TODAY });
  assert.equal(stats.due, 0);
  assert.equal(stats.rate, null);
  assert.match(describeReminderAction(stats), /No reminders came due/);
});

test('records without a reminder never count', () => {
  const stats = reminderActionStats([record('1990-12-17', null)], ['2026-12-10'], { today: TODAY });
  assert.equal(stats.due, 0);
});

test('only the last seven days are counted', () => {
  // A 20-day lead on a 27 Dec birthday fires on 7 Dec: inside the window.
  const inside = reminderActionStats([record('1990-12-27', 20)], [], { today: TODAY });
  assert.equal(inside.due, 1);

  // A 30-day lead on a 27 Dec birthday fires on 27 Nov: outside it.
  const outside = reminderActionStats([record('1990-12-27', 30)], [], { today: TODAY });
  assert.equal(outside.due, 0);
});

test('monthly reminders produce one window per occurrence', () => {
  // Rent on the 15th with a 5-day lead fires on the 10th of each month.
  const monthly = record('2026-01-15', 5, 'monthly', 'Rent');
  const stats = reminderActionStats([monthly], ['2026-12-10'], { today: TODAY });
  assert.equal(stats.due, 1, 'only December falls in the seven-day window');
  assert.equal(stats.acted, 1);
});

test('a leap-day anchor does not loop or duplicate', () => {
  const leap = record('2024-02-29', 3);
  const stats = reminderActionStats([leap], [], { today: TODAY });
  assert.ok(stats.due <= 1);
});

test('the description reads as a sentence', () => {
  const stats = reminderActionStats([record('1990-12-17', 7)], ['2026-12-10'], { today: TODAY });
  assert.equal(describeReminderAction(stats), '1 of 1 reminders led to an app open · 100%');
});
