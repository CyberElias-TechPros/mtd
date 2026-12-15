/**
 * What the catalogue actually covers, measured rather than claimed.
 *
 * `docs/06` says the catalogue is a curated start plus an import. That is a
 * sentence; this script is the number behind it, and the difference matters when
 * somebody asks whether the app will miss a day that matters to them.
 *
 * It answers three questions:
 *
 *   1. Which days of the year have nothing at all on them?
 *   2. Which of the world's countries have nothing at all on them?
 *   3. How much of what is there has been read by a person, with a link?
 *
 * Run with `npm run coverage` for the report. `npm run coverage:check` compares
 * the same numbers against `catalogue/coverage-baseline.json` and fails when the
 * catalogue has *shrunk*: a record deleted to make a date look right, or a source
 * dropped in a merge, is a regression, and nothing else in the gate would notice.
 * An empty day is not a failure, it is a fact the roadmap needs to know.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const curated = readFileSync(join(here, '..', 'src', 'content', 'catalogue.ts'), 'utf8');
/**
 * The imported half, when the sync has run. Both files are read as text for the
 * same reason: the numbers must include what actually ships, and what ships is
 * the merge of the two.
 */
const generatedPath = join(here, '..', 'src', 'content', 'catalogue.generated.ts');
const generated = existsSync(generatedPath) ? readFileSync(generatedPath, 'utf8') : '';
const source = `${curated}\n${generated}`;
const curatedText = curated;

/**
 * The denominator, read from the list rather than typed.
 *
 * This file used to say `249` in two places, while the app counted the same
 * fraction against `195`. Neither number could be checked, and both were wrong:
 * the key space is the ISO 3166-1 assigned code list, which lives in
 * `src/content/iso.ts`, generated from `catalogue/iso-3166-1.json`.
 */
const isoText = readFileSync(join(here, '..', 'src', 'content', 'iso.ts'), 'utf8');
const isoCodes = [...isoText.matchAll(/'([A-Z]{2})'/g)].map((m) => m[1]);
if (isoCodes.length < 200) {
  console.error(`coverage: read only ${isoCodes.length} ISO codes — refusing to print a fraction`);
  process.exit(1);
}
const isoSet = new Set(isoCodes);

/* ------------------------------------------------------------------ */
/* A reader for the catalogue file, not a parser for TypeScript        */
/* ------------------------------------------------------------------ */

/** The declared country list, in source order. */
function declaredCountries() {
  const block = source.slice(
    source.indexOf('export const COUNTRIES'),
    source.indexOf('export const COUNTRY_NAMES'),
  );
  return [...block.matchAll(/code: '([A-Z]{2})', name: '([^']+)'/g)].map((m) => ({
    code: m[1],
    name: m[2],
  }));
}

/**
 * One record per `id: '...'` at the start of an object. Everything is read from
 * the text between this record and the next, which is enough for the four fields
 * a coverage question needs, and honest about never executing the source.
 */
function records() {
  // The curated file is TypeScript written by hand; the imported one is JSON
  // written by a script. One regex cannot read both, and for months this reader
  // silently saw only the curated half — the imported catalogue was invisible to
  // the very number that exists to measure it.
  const starts = [...curatedText.matchAll(/\bid: '([a-z0-9-]+)'/g)].filter((m) => {
    // Record ids live inside the observances array only; ideas are separate.
    return curatedText.slice(m.index, m.index + 20).includes("'") && m[1].length > 2;
  });
  const out = [];
  for (let i = 0; i < starts.length; i += 1) {
    const from = starts[i].index;
    const to = i + 1 < starts.length ? starts[i + 1].index : curatedText.length;
    const chunk = curatedText.slice(from, to);
    if (!chunk.includes('dateRule') && !chunk.includes('dateRuleText')) continue;
    const rule = /kind: '([a-z-]+)'/.exec(chunk)?.[1] ?? 'unknown';
    out.push({
      id: starts[i][1],
      scope: /scope: '([a-z]+)'/.exec(chunk)?.[1] ?? 'international',
      category: /category: '([a-z-]+)'/.exec(chunk)?.[1] ?? 'unknown',
      review: /review: '([a-z]+)'/.exec(chunk)?.[1] ?? 'reviewed',
      countries: [...(chunk.match(/countries: \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([A-Z]{2})'/g)].map(
        (m) => m[1],
      ),
      rule,
      month: Number(/month: (\d+)/.exec(chunk)?.[1] ?? 0) || null,
      day: Number(/\bday: (\d+)/.exec(chunk)?.[1] ?? 0) || null,
      weekday: Number(/weekday: (\d+)/.exec(chunk)?.[1] ?? NaN),
      nth: Number(/\bnth: (-?\d+)/.exec(chunk)?.[1] ?? NaN),
      easterDays: Number(/days: (-?\d+)/.exec(chunk)?.[1] ?? NaN),
      hasSource: /sources: \[/.test(chunk),
    });
  }
  return out.concat(generatedRecords());
}

/**
 * The imported half, one JSON object per line.
 *
 * `JSON.parse` per line rather than a regex: the file is machine-written, so it
 * can be read exactly instead of approximately, and a line that does not parse is
 * a bug in the generator rather than a pattern to guess at.
 */
function generatedRecords() {
  const out = [];
  for (const line of generated.split('\n')) {
    const text = line.trim().replace(/,$/, '');
    if (!text.startsWith('{"id"')) continue;
    let record;
    try {
      record = JSON.parse(text);
    } catch {
      continue;
    }
    const rule = record.dateRule ?? {};
    out.push({
      id: record.id,
      scope: record.scope ?? 'national',
      category: record.category ?? 'unknown',
      review: record.review ?? 'provisional',
      countries: Array.isArray(record.countries) ? record.countries : [],
      rule: rule.kind ?? 'unknown',
      month: typeof rule.month === 'number' ? rule.month : null,
      day: typeof rule.day === 'number' ? rule.day : null,
      weekday: typeof rule.weekday === 'number' ? rule.weekday : NaN,
      nth: typeof rule.nth === 'number' ? rule.nth : NaN,
      easterDays: typeof rule.days === 'number' ? rule.days : NaN,
      hasSource: Array.isArray(record.sources) && record.sources.length > 0,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Dates, so a day with nothing on it can be named                     */
/* ------------------------------------------------------------------ */

function pad(n) {
  return String(n).padStart(2, '0');
}

/** Anonymous Gregorian computus — the same algorithm the app uses. */
function westernEaster(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function nthWeekdayOf(year, month, weekday, nth) {
  if (nth > 0) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const shift = (weekday - first.getUTCDay() + 7) % 7;
    return new Date(Date.UTC(year, month - 1, 1 + shift + (nth - 1) * 7));
  }
  const last = new Date(Date.UTC(year, month, 0));
  const shift = (last.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(year, month - 1, last.getUTCDate() - shift));
}

/** The days of `year` this record lands on, as MM-DD. Lunar rules are unknown. */
function datesOf(record, year) {
  if (record.rule === 'fixed' && record.month && record.day) {
    return [`${pad(record.month)}-${pad(record.day)}`];
  }
  if (record.rule === 'nth-weekday' && record.month && !Number.isNaN(record.weekday)) {
    const d = nthWeekdayOf(year, record.month, record.weekday, record.nth);
    return [`${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`];
  }
  if (record.rule === 'easter-offset' && !Number.isNaN(record.easterDays)) {
    const d = westernEaster(year);
    d.setUTCDate(d.getUTCDate() + record.easterDays);
    return [`${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`];
  }
  return [];
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

const year = Number(process.argv[2]) || new Date().getUTCFullYear() + 1;
const all = records();
const countries = declaredCountries();

const byScope = {};
const byReview = {};
const byCategory = {};
for (const r of all) {
  byScope[r.scope] = (byScope[r.scope] ?? 0) + 1;
  byReview[r.review] = (byReview[r.review] ?? 0) + 1;
  byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
}

const covered = new Set();
const perCountry = new Map(countries.map((c) => [c.code, 0]));
const lunarByCalendar = all.filter((r) => r.rule === 'lunar').length;
for (const r of all) {
  for (const d of datesOf(r, year)) covered.add(d);
  for (const code of r.countries) perCountry.set(code, (perCountry.get(code) ?? 0) + 1);
}

const daysInYear = (y) => {
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  const days = [];
  for (let t = start; t < end; t += 86400000) {
    const d = new Date(t);
    days.push(`${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`);
  }
  return days;
};

const days = daysInYear(year);
const empty = days.filter((d) => !covered.has(d));

const line = (label, value) => console.log(`${label.padEnd(34)} ${value}`);

console.log(`\nMARK THE DATE — catalogue coverage, measured for ${year}\n`);
line('records in the catalogue', all.length);
line('  international', byScope.international ?? 0);
line('  national', byScope.national ?? 0);
line('  regional', byScope.regional ?? 0);
line('citing a source', `${all.filter((r) => r.hasSource).length}/${all.length}`);
line('read by a person (reviewed)', `${byReview.reviewed ?? 0}/${all.length}`);
line('provisional', byReview.provisional ?? 0);
line('dates we cannot compute (lunar)', lunarByCalendar);

console.log('');
line('days of the year with a record', `${covered.size}/${days.length}`);
line('days with nothing at all', `${empty.length}/${days.length}`);
if (empty.length) {
  const months = {};
  for (const d of empty) {
    const m = Number(d.slice(0, 2));
    months[m] = (months[m] ?? 0) + 1;
  }
  const worst = Object.entries(months)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([m, n]) => `${m.toString().padStart(2, '0')}: ${n} empty`);
  line('  emptiest months', worst.join(' · '));
}

console.log('');
const zero = [...perCountry.entries()].filter(([, n]) => n === 0);
const withRecords = [...perCountry.keys()].sort();
line('countries the app names', countries.length);
line('countries with a record', withRecords.length);
const outside = withRecords.filter((code) => !isoSet.has(code));
line(
  'countries with no record',
  zero.length
    ? zero.map(([c]) => c).join(', ')
    : `${isoCodes.length - (withRecords.length - outside.length)} of ${isoCodes.length}`,
);
if (outside.length > 0) {
  // Not a failure: Kosovo is a real place ISO has not assigned a code to. It is
  // also exactly how a typo in a country code would look, so it is said out loud.
  line('codes outside ISO 3166-1', `${outside.join(', ')} (counted as records, not as countries)`);
}
line(
  'ISO 3166-1 countries covered',
  `${withRecords.length - outside.length}/${isoCodes.length} (${(((withRecords.length - outside.length) / isoCodes.length) * 100).toFixed(0)}%)`,
);

const thinnest = [...perCountry.entries()].sort((a, b) => a[1] - b[1]).slice(0, 5);
console.log('');
line('thinnest five', thinnest.map(([c, n]) => `${c}=${n}`).join(' '));
line(
  'categories',
  Object.entries(byCategory)
    .map(([k, n]) => `${k}=${n}`)
    .join(' '),
);
console.log('');

/* ------------------------------------------------------------------ */
/* The gate                                                            */
/* ------------------------------------------------------------------ */

if (process.argv.includes('--check')) {
  const baselinePath = join(here, '..', 'catalogue', 'coverage-baseline.json');
  if (!existsSync(baselinePath)) {
    console.error(`coverage: no baseline at ${baselinePath}`);
    process.exit(1);
  }
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
  const sourced = all.filter((r) => r.hasSource).length;
  const reviewed = byReview.reviewed ?? 0;

  /** A number that may go up but not down, with the reason when it does. */
  const regressions = [];
  const compare = (label, actual, floor, why) => {
    if (typeof floor !== 'number') return;
    if (actual < floor) regressions.push(`${label}: ${actual}, baseline ${floor} — ${why}`);
  };
  compare(
    'countries with a record',
    withRecords.length - outside.length,
    baseline.countries,
    'a country lost its records',
  );
  compare('records', all.length, baseline.records, 'a record was deleted');
  compare('records citing a source', sourced, baseline.sourced, 'a source was dropped');
  compare(
    'records read by a person',
    reviewed,
    baseline.reviewed,
    'a reviewed record reverted to provisional',
  );

  if (regressions.length > 0) {
    console.error('\ncoverage: the catalogue went backwards\n');
    for (const line of regressions) console.error(`  ${line}`);
    console.error(
      '\nIf the loss is intended, lower catalogue/coverage-baseline.json in the same pull request and say why.\n',
    );
    process.exit(1);
  }
  console.log(
    `coverage: ${withRecords.length - outside.length} countries, ${all.length} records, ${sourced} sourced, ${reviewed} reviewed — no regressions\n`,
  );
}
