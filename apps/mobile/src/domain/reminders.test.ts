/**
 * Reminder planning tests.
 *
 * The bugs these exist to prevent are the ones users notice: a duplicate
 * notification after a restart, a reminder that fires for a moment already
 * past, and a monthly date that silently stops reminding in month thirteen.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_SCHEDULED,
  REMINDER_ID_PREFIX,
  describeReminder,
  isReminderId,
  planReminders,
  reminderId,
  summariseSkipped,
  type NowParts,
} from './reminders.ts';
import type { PersonalDate } from './occurrence.ts';

/** Indexed access in tests is deliberate; fail loudly if the plan is missing. */
function at<T>(items: T[], index = 0): T {
  const item = items[index];
  if (item === undefined) throw new Error(`expected an item at index ${index}`);
  return item;
}

function record(partial: Partial<PersonalDate> & Pick<PersonalDate, 'anchor'>): PersonalDate {
  return {
    id: partial.id ?? 'pd_1',
    name: partial.name ?? 'Ada',
    relationship: null,
    category: 'birthday',
    rule: partial.rule ?? 'annual',
    reminderDaysBefore: 'reminderDaysBefore' in partial ? (partial.reminderDaysBefore ?? null) : 7,
    note: null,
    observanceId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

const noon: NowParts = { date: '2026-12-10', hour: 12, minute: 0 };

test('a 14-day lead fires 14 days before, at 09:00', () => {
  const { plans } = planReminders([record({ anchor: '1962-12-25', reminderDaysBefore: 14 })], {
    from: '2026-12-10',
    now: noon,
  });
  assert.equal(plans.length, 1);
  assert.equal(at(plans).occurrenceDate, '2026-12-25');
  assert.equal(at(plans).fireDate, '2026-12-11');
  assert.equal(at(plans).fireHour, 9);
  assert.equal(at(plans).id, 'mtd:pd_1:2026-12-25');
});

test('a reminder whose moment has passed today is skipped, not scheduled', () => {
  const birthday = record({ anchor: '1998-12-14', reminderDaysBefore: 4 });
  // Occurrence 14 Dec, lead 4 → fires 10 Dec. At noon, 09:00 has gone.
  const { plans, skipped } = planReminders([birthday], { from: '2026-12-10', now: noon });
  assert.equal(plans.length, 0);
  assert.equal(at(skipped).reason, 'past');
  assert.equal(at(skipped).occurrenceDate, '2026-12-14');
});

test('the same reminder is still schedulable at 08:59, and not at 09:01', () => {
  const birthday = record({ anchor: '1998-12-14', reminderDaysBefore: 4 });
  assert.equal(
    planReminders([birthday], { from: '2026-12-10', now: { date: '2026-12-10', hour: 8, minute: 59 } }).plans
      .length,
    1,
  );
  assert.equal(
    planReminders([birthday], { from: '2026-12-10', now: { date: '2026-12-10', hour: 9, minute: 1 } }).plans
      .length,
    0,
  );
  assert.equal(
    planReminders([birthday], { from: '2026-12-10', now: { date: '2026-12-10', hour: 9, minute: 0 } }).plans
      .length,
    1,
    'exactly 09:00 is still ahead of the delivery instant',
  );
});

test('no reminder setting means no notification, and it is reported', () => {
  const { plans, skipped } = planReminders([record({ anchor: '1990-01-12', reminderDaysBefore: null })], {
    from: '2026-12-10',
    now: noon,
  });
  assert.equal(plans.length, 0);
  assert.equal(at(skipped).reason, 'no-reminder');
});

test('a one-off date in the past plans nothing and says why', () => {
  const { plans, skipped } = planReminders(
    [record({ anchor: '2025-03-02', rule: 'once', reminderDaysBefore: 7 })],
    { from: '2026-12-10', now: noon },
  );
  assert.equal(plans.length, 0);
  assert.equal(at(skipped).reason, 'once-passed');
});

test('a monthly date plans every occurrence in the horizon, once each', () => {
  const rent = record({
    id: 'pd_rent',
    name: 'Rent',
    anchor: '2026-01-05',
    rule: 'monthly',
    reminderDaysBefore: 3,
    category: 'custom',
  });
  const { plans } = planReminders([rent], { from: '2026-12-10', now: noon, horizonDays: 90 });

  assert.deepEqual(
    plans.map((p) => p.fireDate),
    ['2027-01-02', '2027-02-02', '2027-03-02'],
  );
  assert.equal(new Set(plans.map((p) => p.id)).size, plans.length, 'ids are unique');
});

test('the cap keeps the soonest reminders and reports the rest', () => {
  const run = record({
    id: 'pd_run',
    name: 'Run',
    anchor: '2026-01-01',
    rule: 'weekly',
    reminderDaysBefore: 1,
    category: 'custom',
  });
  const service = record({
    id: 'pd_service',
    name: 'Service',
    anchor: '2026-01-04',
    rule: 'weekly',
    reminderDaysBefore: 1,
    category: 'custom',
  });
  // Three years of two weekly dates: 312 plans, well past the pending limit.
  const { plans, skipped } = planReminders([run, service], {
    from: '2026-12-10',
    now: noon,
    horizonDays: 1095,
  });

  assert.equal(plans.length, MAX_SCHEDULED);
  assert.ok(skipped.some((s) => s.reason === 'cap'));
  const dates = plans.map((p) => p.fireDate);
  assert.deepEqual(dates, [...dates].sort(), 'plans stay in fire order after capping');
});

test('planning twice from the same state produces identical ids', () => {
  const records = [
    record({ id: 'a', anchor: '1990-12-14' }),
    record({ id: 'b', anchor: '1962-12-25', reminderDaysBefore: 14 }),
  ];
  const first = planReminders(records, { from: '2026-12-10', now: noon });
  const second = planReminders(records, { from: '2026-12-10', now: noon });
  assert.deepEqual(
    first.plans.map((p) => p.id),
    second.plans.map((p) => p.id),
  );
});

test('ids are prefixed, so other notifications are never cancelled by us', () => {
  const id = reminderId('pd_1', '2026-12-25');
  assert.ok(id.startsWith(REMINDER_ID_PREFIX));
  assert.equal(isReminderId(id), true);
  assert.equal(isReminderId('expo-push-123'), false);
  assert.equal(isReminderId(null), false);
});

test('notification copy reads as a sentence', () => {
  assert.equal(describeReminder({ name: "Ada's birthday", leadDays: 0 }), "Ada's birthday is today");
  assert.equal(describeReminder({ name: "Ada's birthday", leadDays: 1 }), "Ada's birthday is tomorrow");
  assert.equal(
    describeReminder({ name: 'Work anniversary', leadDays: 14 }),
    'Work anniversary is in 14 days',
  );
});

test('the same minute is not the same instant: 09:00:01 has passed, 09:00:00 has not', () => {
  const birthday = record({ anchor: '1998-12-14', reminderDaysBefore: 4 });
  const atSecond = (second: number) =>
    planReminders([birthday], {
      from: '2026-12-10',
      now: { date: '2026-12-10', hour: 9, minute: 0, second },
    }).plans.length;

  assert.equal(atSecond(0), 1, 'the delivery instant itself is still ahead of us');
  assert.equal(atSecond(1), 0, 'one second later it is in the past');
  assert.equal(atSecond(59), 0);
});

test('skipped reminders are counted by reason, so the UI can explain the gap', () => {
  const records = [
    record({ id: 'pd_a', anchor: '1998-12-14', reminderDaysBefore: null }),
    record({ id: 'pd_b', anchor: '1998-12-14', reminderDaysBefore: 4 }),
    record({ id: 'pd_c', anchor: '2025-03-02', rule: 'once', reminderDaysBefore: 7 }),
  ];

  const { skipped } = planReminders(records, { from: '2026-12-10', now: noon });
  const counts = summariseSkipped(skipped);

  assert.equal(counts['no-reminder'], 1);
  assert.equal(counts.past, 1);
  assert.equal(counts['once-passed'], 1);
  assert.equal(counts.cap, 0);
});

test('a plan dropped by the cap is counted, never silently discarded', () => {
  const records = Array.from({ length: 8 }, (_, index) =>
    record({
      id: `pd_${index}`,
      anchor: `1990-12-${String(index + 12).padStart(2, '0')}`,
      reminderDaysBefore: 0,
    }),
  );

  const { plans, skipped } = planReminders(records, { from: '2026-12-01', now: noon, max: 3 });
  assert.equal(plans.length, 3);
  assert.equal(summariseSkipped(skipped).cap, 5);
});

/**
 * The delivery hour is a setting, and the setting has to reach the planner.
 *
 * A fixed 09:00 meant a nurse coming off a night shift and a farmer starting at
 * dawn received the same notification. The hour now lives in the plan, so the
 * scheduler's wall-clock conversion does the rest.
 */
test('a chosen hour is carried into the plan, and changes what counts as past', () => {
  const ada = record({ anchor: '1990-03-12', reminderDaysBefore: 0 });

  const morning = planReminders([ada], {
    from: '2026-03-12',
    now: { date: '2026-03-12', hour: 8, minute: 0, second: 0 },
    horizonDays: 10,
  });
  assert.equal(at(morning.plans).fireHour, 9, 'the default is still 09:00');

  const evening = planReminders([ada], {
    from: '2026-03-12',
    now: { date: '2026-03-12', hour: 9, minute: 0, second: 0 },
    horizonDays: 10,
    hour: 18,
  });
  assert.equal(at(evening.plans).fireHour, 18, 'a later hour keeps today schedulable');

  const early = planReminders([ada], {
    from: '2026-03-12',
    now: { date: '2026-03-12', hour: 9, minute: 0, second: 0 },
    horizonDays: 10,
    hour: 7,
  });
  assert.equal(
    early.plans.some((plan) => plan.fireHour === 7),
    false,
    '07:00 has gone by 09:00',
  );
  assert.ok(
    early.skipped.some((entry) => entry.reason === 'past'),
    'and it is reported, not silently dropped',
  );
});
