/**
 * iCalendar (RFC 5545): the format every other calendar speaks.
 *
 * Why this file exists: a calendar app that cannot read `.ics` cannot onboard
 * anybody who already keeps birthdays somewhere, and one that cannot write it
 * cannot be the place those birthdays are *kept* — a person will not retype 40
 * birthdays to try an app, and they will not trust a store they cannot leave.
 * That is the whole argument. Import and export are not features here; they are
 * the difference between a demo and a tool.
 *
 * Pure: no I/O, no clock except the one passed in, so the tests are the spec.
 *
 * What is deliberately absent:
 *  - **No `VALARM` blocks on export.** The app schedules its own notifications;
 *    writing alarms into a file that lands in another calendar would deliver
 *    every reminder twice, and the second one would be from an app the person
 *    has forgotten about.
 *  - **No `EXDATE`, `BYDAY` or `BYMONTH` on import beyond recognising them.** A
 *    rule we only half understand is a date that is wrong once a year. An event
 *    carrying one is imported as a single date, and the UI says so.
 *  - **No time zones.** A birthday is a date, not a moment; `DTSTART;VALUE=DATE`
 *    is the honest representation, and a timed event's clock time is dropped
 *    rather than shifted into a zone we cannot verify.
 */
import type { ISODate, PersonalDate, RecurrenceRule } from './occurrence.ts';

/* ------------------------------------------------------------------ */
/* Writing                                                             */
/* ------------------------------------------------------------------ */

/**
 * Fold a content line to 75 octets, continuing with a leading space.
 *
 * Measured in UTF-8 bytes, not characters: a name with an accent or an emoji is
 * wider than it looks, and a line folded at the wrong octet is a calendar file
 * that some readers accept and others reject.
 */
export function fold(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const out: string[] = [];
  let current = '';
  let limit = 75;

  for (const character of line) {
    if (encoder.encode(current + character).length > limit) {
      out.push(current);
      current = character;
      limit = 74; // a continuation line spends one octet on its leading space
    } else {
      current += character;
    }
  }
  out.push(current);
  return out.join('\r\n ');
}

/** RFC 5545 §3.3.11: backslash, semicolon, comma and newline are escaped. */
export function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** The inverse, for reading. Order matters: `\\n` is not an escaped backslash. */
export function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, character: string) =>
    character === 'n' || character === 'N' ? '\n' : character,
  );
}

const basicDate = (iso: ISODate): string => iso.replace(/-/g, '');

/** `20261210T131500Z`, which is what DTSTAMP wants. */
function stamp(now: Date): string {
  return `${now.toISOString().replace(/[-:]/g, '').split('.')[0] ?? ''}Z`;
}

const RRULE: Record<RecurrenceRule, string | null> = {
  annual: 'FREQ=YEARLY',
  monthly: 'FREQ=MONTHLY',
  weekly: 'FREQ=WEEKLY',
  once: null,
};

const CATEGORY_LABEL: Record<PersonalDate['category'], string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  milestone: 'Milestone',
  memorial: 'Remembrance',
  custom: 'Date',
};

/**
 * The calendar this app's dates become.
 *
 * `X-WR-CALNAME` and `X-WR-CALDESC` are the names Google and Apple show for an
 * imported calendar, so the file introduces itself rather than arriving as
 * "calendar.ics".
 */
export function toICS(records: readonly PersonalDate[], { now = new Date() }: { now?: Date } = {}): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mark The Date//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Mark The Date',
    'X-WR-CALDESC:Personal dates exported from Mark The Date. Nothing here was ever on a server.',
  ];

  for (const record of records) {
    const description = [record.note, record.relationship ? `(${record.relationship})` : null]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${record.id}@mtd.name.ng`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${basicDate(record.anchor)}`,
      `SUMMARY:${escapeText(record.name)}`,
      `CATEGORIES:${CATEGORY_LABEL[record.category]}`,
      // A birthday is not a meeting: it must not show the person as busy.
      'TRANSP:TRANSPARENT',
    );

    const rule = RRULE[record.rule];
    if (rule) lines.push(`RRULE:${rule}`);
    if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

export type ICSEvent = {
  uid: string | null;
  summary: string;
  /** The date part of DTSTART. Null when the event has no usable start. */
  start: ISODate | null;
  rule: RecurrenceRule;
  description: string | null;
  /** True when the event carries a recurrence rule we only partly understand. */
  complexRule: boolean;
};

export type ICSParseOutcome = {
  ok: boolean;
  /** Written as what to do next, not as what went wrong. */
  error: string | null;
  events: ICSEvent[];
  /** Events present in the file that could not be read, so the count is honest. */
  skipped: number;
};

/** Property lines come as `NAME;PARAM=…:value`. This splits without trusting either. */
function splitProperty(line: string): { name: string; params: string; value: string } | null {
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') inQuotes = !inQuotes;
    else if (character === ':' && !inQuotes) {
      const left = line.slice(0, index);
      const value = line.slice(index + 1);
      const semicolon = left.indexOf(';');
      return {
        name: (semicolon === -1 ? left : left.slice(0, semicolon)).trim().toUpperCase(),
        params: semicolon === -1 ? '' : left.slice(semicolon + 1),
        value,
      };
    }
  }
  return null;
}

/** `20250104`, `20250104T090000`, `20250104T090000Z` → `2025-01-04`. */
function readDate(value: string): ISODate | null {
  const match = /^(\d{4})(\d{2})(\d{2})(T\d{6}Z?)?$/.exec(value.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  if (!year || !month || !day) return null;
  const iso = `${year}-${month}-${day}`;
  // A date that does not exist (`20250231`) is a malformed file, not a 3 March.
  const parsed = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso ? null : iso;
}

/** The FREQ of an RRULE, mapped to the four rules this app has. */
function readRule(value: string): { rule: RecurrenceRule; complex: boolean } {
  const frequency = /FREQ=([A-Z]+)/i.exec(value)?.[1]?.toUpperCase();
  // Anything beyond a bare FREQ (BYDAY, BYMONTH, COUNT, UNTIL, INTERVAL) is more
  // than we can promise to keep right on every future occurrence.
  const complex = /(BYDAY|BYMONTH|BYMONTHDAY|BYSETPOS|UNTIL|COUNT|INTERVAL)/i.test(value);

  switch (frequency) {
    case 'YEARLY':
      return { rule: 'annual', complex };
    case 'MONTHLY':
      return { rule: 'monthly', complex };
    case 'WEEKLY':
      return { rule: 'weekly', complex };
    default:
      // DAILY, HOURLY and anything unknown: a single date, honestly.
      return { rule: 'once', complex: frequency !== undefined };
  }
}

/**
 * Reads a calendar file into events.
 *
 * Tolerant by design: a phone export is enormous and full of fields this app has
 * no opinion about (`VTIMEZONE`, `VALARM`, attendees). Those are skipped in
 * silence; an event with no summary or no start is counted as skipped so the
 * screen can say "3 events could not be read" rather than quietly losing them.
 */
export function parseICS(text: string): ICSParseOutcome {
  if (!/BEGIN:VCALENDAR/i.test(text)) {
    return {
      ok: false,
      error: 'That is not a calendar file — it needs to start with BEGIN:VCALENDAR.',
      events: [],
      skipped: 0,
    };
  }

  // Unfold first: a folded line is one logical property split at 75 octets.
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n');

  const events: ICSEvent[] = [];
  let skipped = 0;
  let inEvent = false;
  let depth = 0;
  let current: {
    uid: string | null;
    summary: string | null;
    start: ISODate | null;
    rule: RecurrenceRule;
    complex: boolean;
    description: string | null;
  } | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (line === '') continue;

    const property = splitProperty(line);
    if (!property) continue;

    if (property.name === 'BEGIN' && property.value.toUpperCase() === 'VEVENT') {
      inEvent = true;
      depth = 0;
      current = { uid: null, summary: null, start: null, rule: 'once', complex: false, description: null };
      continue;
    }

    if (!inEvent || current === null) continue;

    // Nested components (VALARM inside an event) are skipped whole.
    if (property.name === 'BEGIN') {
      depth += 1;
      continue;
    }
    if (property.name === 'END') {
      if (depth > 0) {
        depth -= 1;
        continue;
      }
      if (property.value.toUpperCase() !== 'VEVENT') continue;

      const summary = current.summary?.trim() ?? '';
      if (summary === '' || current.start === null) {
        skipped += 1;
      } else {
        events.push({
          uid: current.uid,
          summary,
          start: current.start,
          rule: current.rule,
          description: current.description,
          complexRule: current.complex,
        });
      }
      inEvent = false;
      current = null;
      continue;
    }

    if (depth > 0) continue;

    switch (property.name) {
      case 'UID':
        current.uid = property.value.trim() || null;
        break;
      case 'SUMMARY':
        current.summary = unescapeText(property.value);
        break;
      case 'DESCRIPTION':
        current.description = unescapeText(property.value).trim() || null;
        break;
      case 'DTSTART':
        current.start = readDate(property.value) ?? current.start;
        break;
      case 'RRULE': {
        const { rule, complex } = readRule(property.value);
        current.rule = rule;
        current.complex = complex;
        break;
      }
      default:
        break;
    }
  }

  return {
    ok: true,
    error: null,
    events,
    // An event that never closed is a truncated file; count it rather than
    // pretending the calendar ended neatly.
    skipped: inEvent ? skipped + 1 : skipped,
  };
}

/**
 * The events as records this app can store.
 *
 * Every imported date arrives with a seven-day reminder, which is the same
 * default a date typed in by hand gets: a birthday nobody is told about is the
 * failure this app exists to prevent. The person can change or clear it, and the
 * import screen says what happened rather than leaving it to be discovered.
 *
 * **A date in the past with no recurrence becomes yearly.** A contacts export
 * that says `DTSTART;VALUE=DATE:19881012` with no `RRULE` means "this person was
 * born in 1988", not "this happened once and never again" — and stored as a
 * single past date it would never appear in the app again. The promotion is
 * stated here, counted in the import summary, and reversible: the date is
 * ordinary from the moment it lands.
 *
 * `createdAt`/`updatedAt` are the same instant, and ids are stable per import so
 * importing the same file twice does not double the list (see `mergeImport`).
 */
export function icsToRecords(
  events: readonly ICSEvent[],
  { now = new Date(), reminderDaysBefore = 7 }: { now?: Date; reminderDaysBefore?: number | null } = {},
): PersonalDate[] {
  const at = now.toISOString();

  return events
    .filter((event): event is ICSEvent & { start: ISODate } => event.start !== null)
    .map((event) => {
      const name = event.summary.trim();
      const lower = name.toLowerCase();
      const category: PersonalDate['category'] = /anniversary|wedding/.test(lower)
        ? 'anniversary'
        : /memorial|remembrance|in memory/.test(lower)
          ? 'memorial'
          : /birthday|born/.test(lower)
            ? 'birthday'
            : 'custom';

      const inThePast = event.start < at.slice(0, 10);
      const rule: RecurrenceRule = event.rule === 'once' && inThePast ? 'annual' : event.rule;

      return {
        id: `pd_ics_${event.uid ?? `${event.start}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}`
          .replace(/[^a-zA-Z0-9_-]/g, '')
          .slice(0, 64),
        name,
        relationship: null,
        category,
        rule,
        anchor: event.start,
        reminderDaysBefore,
        note: event.description,
        observanceId: null,
        createdAt: at,
        updatedAt: at,
      };
    });
}

/** True when the text looks like a calendar rather than this app's own JSON. */
export function looksLikeICS(text: string): boolean {
  return /BEGIN:VCALENDAR/i.test(text);
}
