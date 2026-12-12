import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cloudRemindersFor, CLOUD_REMINDER_HOUR } from './cloudSchedule';
import { createRecord } from './personalDate';

const now = new Date(2026, 11, 10, 9, 0, 0); // 10 December 2026, 09:00 local

function record(overrides: Partial<Parameters<typeof createRecord>[0]> = {}) {
  return createRecord({
    name: 'Mum',
    relationship: null,
    category: 'birthday',
    anchor: '1970-03-12',
    rule: 'annual',
    reminderDaysBefore: 1,
    note: null,
    observanceId: null,
    ...overrides,
  });
}

describe('cloud reminders', () => {
  it('sends a time, a name and a key — and nothing else', () => {
    const [draft] = cloudRemindersFor([record({ note: 'ring first' })], now);
    assert.ok(draft);
    assert.deepEqual(Object.keys(draft).sort(), ['dedupeKey', 'fireAt', 'label']);
    assert.equal(draft.label, 'Mum');
    assert.equal(JSON.stringify(draft).includes('ring first'), false, 'the note never travels');
  });

  it('fires a day early at eight, in local time', () => {
    const [draft] = cloudRemindersFor([record({})], now);
    const fire = new Date(draft!.fireAt);
    assert.equal(fire.getDate(), 11);
    assert.equal(fire.getMonth(), 2, 'March');
    assert.equal(fire.getHours(), CLOUD_REMINDER_HOUR);
  });

  it('uses the occurrence, not the year, in the dedupe key', () => {
    const [first] = cloudRemindersFor([record({})], now);
    const [second] = cloudRemindersFor([record({})], new Date(2027, 11, 10, 9, 0, 0));
    assert.notEqual(first!.dedupeKey, second!.dedupeKey);
    assert.match(first!.dedupeKey, /^personal:.+:2027-03-12$/);
  });

  it('skips a reminder whose moment has passed rather than firing it late', () => {
    const today = record({ anchor: '1970-12-10', reminderDaysBefore: 0 });
    assert.deepEqual(cloudRemindersFor([today], now), []);
  });

  it('treats a date with no reminder lead as the day itself', () => {
    const [draft] = cloudRemindersFor([record({ reminderDaysBefore: null })], now);
    const fire = new Date(draft!.fireAt);
    assert.equal(fire.getFullYear(), 2027);
    assert.equal(fire.getMonth(), 2);
    assert.equal(fire.getDate(), 12);
  });

  it('trims a long name rather than sending a label the server will refuse', () => {
    const long = record({ name: 'x'.repeat(80) });
    const [draft] = cloudRemindersFor([long], now);
    assert.equal(draft!.label.length, 80);
  });

  it('sorts what it sends, so the first one is the next one', () => {
    const soon = record({ name: 'Soon', anchor: '1970-12-20' });
    const later = record({ name: 'Later', anchor: '1970-12-30' });
    const drafts = cloudRemindersFor([later, soon], now);
    assert.deepEqual(
      drafts.map((draft) => draft.label),
      ['Soon', 'Later'],
    );
  });
});
