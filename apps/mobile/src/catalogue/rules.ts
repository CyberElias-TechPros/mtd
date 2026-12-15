/**
 * Turning dates into rules.
 *
 * An imported holiday arrives as a date — "25 December 2027" — but the app
 * cannot store a date: a calendar that has to be re-imported every January is a
 * calendar that is wrong every January. It stores a *rule* ("month 12, day 25"),
 * and the rule has to be inferred from the dates.
 *
 * The inference is deliberately conservative. Two years of dates is enough to
 * propose a rule and not enough to prove one, so anything that does not fit a
 * known shape exactly is dropped rather than guessed: a missing holiday is a
 * gap, a holiday on the wrong morning is a failure. `review: 'provisional'` on
 * every imported record is the other half of that promise — the app says "a
 * machine read this" until a person reads the source.
 */
import type { DateRule } from '../domain/observance.ts';
import { westernEaster } from '../domain/observance.ts';

export type DatedYear = { year: number; date: string };

const pad = (n: number): string => String(n).padStart(2, '0');

/** `2027-12-25` → `{ month: 12, day: 25 }`, or null if it is not a date. */
export function monthDay(iso: string): { month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { month, day };
}

/** Whole days between two UTC dates. */
function dayDiff(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

/**
 * The day-of-month of the nth weekday in a month. `nth: -1` is the last one,
 * which is how Mothering Sunday and Thanksgiving are defined.
 */
export function nthWeekdayOf(year: number, month: number, weekday: number, nth: number): number {
  if (nth > 0) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const shift = (weekday - first.getUTCDay() + 7) % 7;
    return 1 + shift + (nth - 1) * 7;
  }
  const last = new Date(Date.UTC(year, month, 0));
  const shift = (last.getUTCDay() - weekday + 7) % 7;
  return last.getUTCDate() - shift;
}

function easterFor(year: number): Date {
  const iso = westernEaster(year);
  return new Date(`${iso}T00:00:00Z`);
}

/**
 * The rule, or null when the dates do not fit one. Null is a normal outcome:
 * a one-off proclamation, an election, a holiday that moved because of a royal
 * jubilee. Those are reported by the sync and never published as a rule.
 */
export function inferRule(dated: DatedYear[]): DateRule | null {
  const parsed = dated
    .map((d) => ({ year: d.year, md: monthDay(d.date) }))
    .filter((d): d is { year: number; md: { month: number; day: number } } => d.md !== null);
  const years = new Set(parsed.map((d) => d.year));
  if (years.size < 2) return null;

  // 1. The same month and day every year.
  const first = parsed[0]?.md;
  if (first && parsed.every((d) => d.md.month === first.month && d.md.day === first.day)) {
    return { kind: 'fixed', month: first.month, day: first.day };
  }

  // 2. A fixed distance from western Easter, which is how the movable feasts work.
  const offsets = parsed.map((d) => {
    const at = new Date(Date.UTC(d.year, d.md.month - 1, d.md.day));
    return dayDiff(at, easterFor(d.year));
  });
  const offset = offsets[0];
  if (offset !== undefined && offsets.length >= 2 && offsets.every((o) => o === offset)) {
    return { kind: 'easter-offset', days: offset, computus: 'western' };
  }

  // 3. The nth weekday of a month, including "the last one".
  const month = first?.month;
  if (month) {
    for (const nth of [1, 2, 3, 4, 5, -1]) {
      const fits = parsed.every((d) => {
        if (d.md.month !== month) return false;
        const probe = new Date(Date.UTC(d.year, month - 1, d.md.day));
        return nthWeekdayOf(d.year, month, probe.getUTCDay(), nth) === d.md.day;
      });
      if (fits) {
        const probe = new Date(Date.UTC(parsed[0]!.year, month - 1, parsed[0]!.md.day));
        return { kind: 'nth-weekday', month, weekday: probe.getUTCDay(), nth };
      }
    }
  }

  return null;
}

/** A stable identity for a rule, used in ids and in diffs. */
export function ruleKey(rule: DateRule): string {
  switch (rule.kind) {
    case 'fixed':
      return `fixed-${pad(rule.month)}-${pad(rule.day)}`;
    case 'nth-weekday':
      return `nth-${rule.month}-${rule.weekday}-${rule.nth}`;
    case 'easter-offset':
      return `easter-${rule.computus}-${rule.days}`;
    case 'lunar':
      return `lunar-${rule.calendar}`;
  }
}

/** The sentence a reader can check, in the app's house style. */
export function describeRule(rule: DateRule): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ordinals: Record<number, string> = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth' };
  switch (rule.kind) {
    case 'fixed':
      return `${rule.day} ${months[rule.month - 1]} every year`;
    case 'nth-weekday': {
      const which = rule.nth === -1 ? 'last' : (ordinals[rule.nth] ?? `${rule.nth}th`);
      return `The ${which} ${weekdays[rule.weekday]} of ${months[rule.month - 1]}`;
    }
    case 'easter-offset':
      return rule.days === 0
        ? 'Easter Sunday (western computus)'
        : `Easter Sunday ${rule.days > 0 ? 'plus' : 'minus'} ${Math.abs(rule.days)} day${Math.abs(rule.days) === 1 ? '' : 's'} (western computus)`;
    case 'lunar':
      return `A ${rule.calendar} calendar date this app does not compute`;
  }
}
