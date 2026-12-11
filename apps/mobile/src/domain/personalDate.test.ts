/**
 * The record rules, tested.
 *
 * `personalDate.ts` decides what a date *is* — its name, its anchor, whether a
 * reminder lead is legal — and until now nothing tested it. Every one of those
 * rules was reachable only by typing into a form on a phone: the exact place a
 * bug survives longest.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CATEGORIES,
  DATE_TEMPLATES,
  NAME_MAX,
  NOTE_MAX,
  RELATIONSHIP_MAX,
  RULES,
  categoryLabel,
  createRecord,
  draftFrom,
  newId,
  reminderLabel,
  ruleLabel,
  updateRecord,
  validateDraft,
  type PersonalDateDraft,
} from './personalDate.ts';

const NOW = new Date('2026-12-10T09:00:00.000Z');

function draft(overrides: Partial<PersonalDateDraft> = {}): PersonalDateDraft {
  return {
    name: 'Ada',
    relationship: 'Sister',
    category: 'birthday',
    anchor: '1998-12-14',
    rule: 'annual',
    reminderDaysBefore: 7,
    note: null,
    ...overrides,
  };
}

test('a complete draft is valid and says nothing', () => {
  const result = validateDraft(draft());
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.warnings, []);
});

test('an empty name blocks saving, worded as an instruction', () => {
  const result = validateDraft(draft({ name: '   ' }));
  assert.equal(result.valid, false);
  assert.match(result.errors.name ?? '', /name/i);
});

test('the name cap is enforced at the boundary, not one past it', () => {
  assert.equal(validateDraft(draft({ name: 'a'.repeat(NAME_MAX) })).valid, true);
  assert.equal(validateDraft(draft({ name: 'a'.repeat(NAME_MAX + 1) })).valid, false);
});

test('impossible calendar dates are rejected; real ones are not', () => {
  for (const anchor of ['2026-02-30', '2026-13-01', '14/12/1998', '', '2026-1-1']) {
    assert.equal(validateDraft(draft({ anchor })).valid, false, `${anchor} should be rejected`);
  }
  for (const anchor of ['2024-02-29', '1998-12-14', '2026-01-01']) {
    assert.equal(validateDraft(draft({ anchor })).valid, true, `${anchor} should be accepted`);
  }
});

test('a reminder lead is between zero and a year, and null is allowed', () => {
  assert.equal(validateDraft(draft({ reminderDaysBefore: null })).valid, true);
  assert.equal(validateDraft(draft({ reminderDaysBefore: 0 })).valid, true);
  assert.equal(validateDraft(draft({ reminderDaysBefore: 365 })).valid, true);
  assert.equal(validateDraft(draft({ reminderDaysBefore: -1 })).valid, false);
  assert.equal(validateDraft(draft({ reminderDaysBefore: 366 })).valid, false);
  assert.equal(validateDraft(draft({ reminderDaysBefore: 2.5 })).valid, false);
});

test('notes and relationships have caps that the form can show', () => {
  assert.equal(validateDraft(draft({ note: 'n'.repeat(NOTE_MAX) })).valid, true);
  const longNote = validateDraft(draft({ note: 'n'.repeat(NOTE_MAX + 1) }));
  assert.equal(longNote.valid, false);
  assert.ok(longNote.errors.note);

  assert.equal(validateDraft(draft({ relationship: 'r'.repeat(RELATIONSHIP_MAX) })).valid, true);
  const longRelationship = validateDraft(draft({ relationship: 'r'.repeat(RELATIONSHIP_MAX + 1) }));
  assert.equal(longRelationship.valid, false);
  assert.ok(longRelationship.errors.relationship);
});

test('a second date with the same name and day is a warning, not an error', () => {
  const existing = [createRecord(draft(), { id: 'pd_a', now: NOW })];
  const result = validateDraft(draft({ name: '  ada  ' }), { existing });
  assert.equal(result.valid, true, 'twin birthdays are allowed');
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0] ?? '', /Ada/);
});

test('a one-off date in the past warns about not appearing', () => {
  const result = validateDraft(draft({ rule: 'once', anchor: '1990-01-01' }));
  assert.equal(result.valid, true);
  assert.ok(result.warnings.some((warning) => /past/i.test(warning)));
});

test('createRecord trims the text, defaults blanks to null, and stamps both times', () => {
  const record = createRecord(draft({ name: '  Ada  ', relationship: '   ', note: '  prefers a call  ' }), {
    id: 'pd_a',
    now: NOW,
  });

  assert.equal(record.name, 'Ada');
  assert.equal(record.relationship, null, 'whitespace is not a relationship');
  assert.equal(record.note, 'prefers a call');
  assert.equal(record.observanceId, null);
  assert.equal(record.createdAt, NOW.toISOString());
  assert.equal(record.updatedAt, NOW.toISOString());
});

test('updateRecord changes the words and the stamp, and keeps the id and the link', () => {
  const original = createRecord(draft({ observanceId: 'obs-christmas' }), { id: 'pd_a', now: NOW });
  const edited = updateRecord(original, draft({ name: 'Ada (birthday)', reminderDaysBefore: null }), {
    now: new Date('2026-12-11T09:00:00.000Z'),
  });

  assert.equal(edited.id, 'pd_a');
  assert.equal(edited.name, 'Ada (birthday)');
  assert.equal(edited.reminderDaysBefore, null);
  assert.equal(edited.observanceId, 'obs-christmas', 'editing the words does not unlink it');
  assert.equal(edited.createdAt, NOW.toISOString(), 'createdAt is history, not a field');
  assert.equal(edited.updatedAt, '2026-12-11T09:00:00.000Z');
});

test('a plain edit cannot invent an observance link', () => {
  const original = createRecord(draft(), { id: 'pd_a', now: NOW });
  const edited = updateRecord(original, draft({ observanceId: null }), { now: NOW });
  assert.equal(edited.observanceId, null);
});

test('draftFrom round-trips a record through the editor', () => {
  const record = createRecord(draft({ note: 'Allergic to lilies.' }), { id: 'pd_a', now: NOW });
  const back = draftFrom(record);
  assert.deepEqual(back, {
    name: 'Ada',
    relationship: 'Sister',
    category: 'birthday',
    anchor: '1998-12-14',
    rule: 'annual',
    reminderDaysBefore: 7,
    note: 'Allergic to lilies.',
    observanceId: null,
  });
});

test('labels are what a person would read, and never empty', () => {
  for (const category of CATEGORIES) assert.ok(categoryLabel(category.value).length > 0);
  for (const rule of RULES) assert.ok(ruleLabel(rule.value).length > 0);
  assert.equal(reminderLabel(null), 'No reminder');
  assert.equal(reminderLabel(0), 'Reminder on the day');
  assert.equal(reminderLabel(1), 'Reminder 1 day before');
  assert.equal(reminderLabel(14), 'Reminder 14 days before');
});

test('every template is a valid starting point and none seeds a person', () => {
  for (const template of DATE_TEMPLATES) {
    const merged = { ...draft(), ...template.draft, anchor: '2027-01-01' };
    assert.equal(validateDraft(merged).valid, true, `${template.id} template should validate`);
    assert.equal(merged.name, 'Ada', 'a template must not contain a real name');
  }
});

test('ids are unique and prefixed', () => {
  const ids = new Set(Array.from({ length: 200 }, () => newId()));
  assert.equal(ids.size, 200);
  for (const id of ids) assert.match(id, /^pd_[a-z0-9]+_[a-z0-9]{4}$/);
});
