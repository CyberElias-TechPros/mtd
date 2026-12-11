import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEEP_DAYS, historyAgeDays, mergeOpenDate, parseOpenDates } from './openHistory.ts';

test('a missing or corrupt history is empty', () => {
  assert.deepEqual(parseOpenDates(null), []);
  assert.deepEqual(parseOpenDates('{not json'), []);
  assert.deepEqual(parseOpenDates('{"a":1}'), []);
  assert.deepEqual(parseOpenDates('["2026-12-10", 42, "nope"]'), ['2026-12-10']);
});

test('an open is recorded once per day', () => {
  const once = mergeOpenDate([], '2026-12-10');
  assert.deepEqual(once, ['2026-12-10']);
  assert.deepEqual(mergeOpenDate(once, '2026-12-10'), once, 'the same day is not appended twice');
  assert.deepEqual(mergeOpenDate(once, '2026-12-11'), ['2026-12-10', '2026-12-11']);
});

test('anything older than the window plus slack is pruned', () => {
  const old = ['2026-05-01', '2026-09-01'];
  const merged = mergeOpenDate(old, '2026-12-10');
  assert.ok(!merged.includes('2026-05-01'), 'eight months is not a metric');
  assert.ok(merged.includes('2026-09-01'), 'a hundred days is still inside the slack');
});

test('the list is capped so it cannot become a diary', () => {
  let dates: string[] = [];
  for (let day = 0; day < KEEP_DAYS + 20; day += 1) {
    const date = new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
    dates = mergeOpenDate(dates, date);
  }
  assert.equal(dates.length, KEEP_DAYS);
  assert.equal(new Set(dates).size, KEEP_DAYS, 'and every entry in it is a distinct day');
});

test('historyAgeDays reports how much history there is', () => {
  assert.equal(historyAgeDays([], '2026-12-10'), null);
  assert.equal(historyAgeDays(['2026-12-01', '2026-12-09'], '2026-12-10'), 9);
});
