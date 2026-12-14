/**
 * The iCalendar boundary, tested against the files other apps actually produce.
 *
 * The failures that matter here are quiet ones: a folded line read as two, an
 * escaped comma read as two names, a birthday that imports on the right day but
 * does not repeat. None of them throw; they just produce a calendar that is
 * subtly wrong, which is worse than one that refuses.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { escapeText, icsToRecords, looksLikeICS, parseICS, toICS, unescapeText } from './ics.ts';
import type { PersonalDate } from './occurrence.ts';

function record(partial: Partial<PersonalDate>): PersonalDate {
  return {
    id: partial.id ?? 'pd_1',
    name: partial.name ?? 'Ada Lovelace',
    relationship: partial.relationship ?? null,
    category: partial.category ?? 'birthday',
    rule: partial.rule ?? 'annual',
    anchor: partial.anchor ?? '1990-12-10',
    reminderDaysBefore: partial.reminderDaysBefore ?? 7,
    note: partial.note ?? null,
    observanceId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const NOW = new Date('2026-12-10T13:15:00.000Z');

test('a calendar file starts with a calendar, and says what it is', () => {
  const ics = toICS([record({})], { now: NOW });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'));
  assert.ok(ics.includes('VERSION:2.0'));
  assert.ok(ics.includes('X-WR-CALNAME:Mark The Date'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:19901210'), 'a date, not a moment');
  assert.ok(ics.includes('RRULE:FREQ=YEARLY'), 'a birthday repeats');
  assert.ok(ics.includes('TRANSP:TRANSPARENT'), 'a birthday must not make anyone busy');
  assert.equal(ics.includes('BEGIN:VALARM'), false, 'no alarms: the app does its own reminding');
});

test('the export round-trips through the reader', () => {
  const records = [
    record({ id: 'pd_a', name: 'Ada Lovelace', anchor: '1990-12-10' }),
    record({ id: 'pd_b', name: 'Wedding; anniversary, ours', category: 'anniversary', anchor: '2019-06-15' }),
    record({ id: 'pd_c', name: 'Monthly rent', rule: 'monthly', anchor: '2026-01-01' }),
  ];

  const outcome = parseICS(toICS(records, { now: NOW }));

  assert.equal(outcome.ok, true);
  assert.equal(outcome.skipped, 0);
  assert.equal(outcome.events.length, 3);

  const [first, second, third] = outcome.events;
  assert.equal(first?.summary, 'Ada Lovelace');
  assert.equal(first?.start, '1990-12-10');
  assert.equal(first?.rule, 'annual');
  assert.equal(second?.summary, 'Wedding; anniversary, ours', 'semicolons and commas survive');
  assert.equal(third?.rule, 'monthly');
});

test('text is escaped and unescaped, and the two agree', () => {
  const awkward = 'Ada; the "countess", of \\ Lovelace\nsecond line';

  assert.equal(unescapeText(escapeText(awkward)), awkward);
  assert.equal(escapeText('a,b').includes('a\\,b'), true);
  assert.equal(escapeText('line\nbreak').includes('line\\nbreak'), true);
});

test('long lines are folded at 75 octets and unfold back to one property', () => {
  const name = 'A'.repeat(200);
  const ics = toICS([record({ name })], { now: NOW });

  for (const line of ics.split('\r\n')) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line.length}`);
  }

  // Every line after the first begins with a single space — the fold marker.
  const summaryLines = ics.split('\r\n').filter((line) => line.startsWith(' A'));
  assert.ok(summaryLines.length > 0, 'a 200-character name was never folded');

  assert.equal(parseICS(ics).events[0]?.summary, name, 'and it comes back whole');
});

test('a folded name survives when it is an accented one, which is wider in bytes', () => {
  const name = 'Zoë Ångström-Ñandú '.repeat(6).trim();
  const parsed = parseICS(toICS([record({ name })], { now: NOW }));
  assert.equal(parsed.events[0]?.summary, name);
});

test('reads a Google-style export: datetimes, escapes, and fields we ignore', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Google Inc//Google Calendar 70.9054//EN',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/London',
    'BEGIN:STANDARD',
    'DTSTART:19701025T020000',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    'DTSTART;TZID=Europe/London:20250104T090000',
    'DTEND;TZID=Europe/London:20250104T093000',
    'SUMMARY:Ada\\, birthday',
    'DESCRIPTION:Zoë\\nsent from a phone',
    'UID:abc-123@google.com',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const outcome = parseICS(ics);
  assert.equal(outcome.ok, true);
  assert.equal(outcome.events.length, 1, 'the timezone block is not an event');

  const [event] = outcome.events;
  assert.equal(event?.summary, 'Ada, birthday');
  assert.equal(event?.start, '2025-01-04', 'a datetime keeps its date and drops its clock');
  assert.equal(event?.description, 'Zoë\nsent from a phone');
  assert.equal(event?.uid, 'abc-123@google.com');
  assert.equal(event?.rule, 'once', 'no RRULE means one date, not a yearly guess');
});

test('an RRULE with more than a frequency is imported but marked complex', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20250101',
    'SUMMARY:Last Friday of the month',
    'RRULE:FREQ=MONTHLY;BYDAY=-1FR',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const [event] = parseICS(ics).events;
  assert.equal(event?.rule, 'monthly');
  assert.equal(event?.complexRule, true, 'so the screen can say the rule was simplified');
});

test('a file that is not a calendar is refused with something to do about it', () => {
  const outcome = parseICS('{"records": []}');
  assert.equal(outcome.ok, false);
  assert.match(outcome.error ?? '', /BEGIN:VCALENDAR/);
  assert.equal(looksLikeICS('{"records": []}'), false);
  assert.equal(looksLikeICS('BEGIN:VCALENDAR'), true);
});

test('events that cannot be read are counted, not silently dropped', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'SUMMARY:No date here',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20250501',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20250231',
    'SUMMARY:Impossible date',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const outcome = parseICS(ics);
  assert.equal(outcome.events.length, 0);
  assert.equal(outcome.skipped, 3, 'no date, no name, and 31 February');
});

test('imported events become records with the reminder they will actually get', () => {
  const events = parseICS(
    [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:19881012',
      'SUMMARY:Ada Lovelace',
      'UID:ada@example.com',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20190615',
      'SUMMARY:Our wedding anniversary',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n'),
  ).events;

  const records = icsToRecords(events, { now: NOW });

  assert.equal(records.length, 2);
  // "Ada Lovelace" does not say it is a birthday, and a calendar that guesses
  // gets it wrong once and then looks careless. Named words are honoured; the
  // rest stay `custom` until the person says otherwise.
  assert.equal(records[0]?.category, 'custom');
  assert.equal(records[1]?.category, 'anniversary');
  // No RRULE and a date in 1988: stored as a past one-off it would never appear
  // again, so it is promoted to yearly — visible, and changeable afterwards.
  assert.equal(records[0]?.rule, 'annual');
  assert.equal(records[0]?.reminderDaysBefore, 7, 'the same default as a date typed in');
  assert.equal(
    records[0]?.id,
    'pd_ics_adaexamplecom',
    'stable across imports, so a re-import does not duplicate',
  );
  assert.equal(icsToRecords(events, { now: NOW, reminderDaysBefore: null })[0]?.reminderDaysBefore, null);
});
