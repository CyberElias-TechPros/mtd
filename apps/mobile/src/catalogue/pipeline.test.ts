/**
 * The import pipeline, tested where it can actually be wrong.
 *
 * The network is not testable here and does not need to be: `fetch` failing is
 * visible in CI the moment it happens, and a test that asserts a third party
 * still answers is a test that fails for reasons the repository cannot fix. What
 * *is* testable is everything downstream of the response, which is where wrong
 * dates would come from — the rule inference, the validation, the grouping, the
 * merge and the diff. Those are all pure functions, and the fixtures are real
 * shapes: a fixed holiday, an Easter pair, an nth-weekday, a lunar one that
 * cannot be a rule, a malformed row, and a type we deliberately do not publish.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { groupHolidays, normalise } from './nager.ts';
import { inferRule } from './rules.ts';
import { mergeCatalogue } from './merge.ts';
import { diffSnapshots } from './diff.ts';
import type { Observance } from '../domain/observance.ts';

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, '__fixtures__', 'nager');
const script = join(here, '..', '..', 'scripts', 'catalogue-sync.ts');

function observance(overrides: Partial<Observance> & { id: string }): Observance {
  return {
    name: 'X',
    category: 'public-holiday',
    scope: 'national',
    countries: ['NG'],
    dateRule: { kind: 'fixed', month: 1, day: 1 },
    dateRuleText: '1 January every year',
    description: '',
    review: 'reviewed',
    sources: [],
    ...overrides,
  };
}

test('infers a fixed date from two years', () => {
  const rule = inferRule([
    { year: 2027, date: '2027-12-25' },
    { year: 2028, date: '2028-12-25' },
  ]);
  assert.deepEqual(rule, { kind: 'fixed', month: 12, day: 25 });
});

test('infers an Easter offset, which is how Good Friday is defined', () => {
  // Western Easter: 28 March 2027, 16 April 2028.
  const rule = inferRule([
    { year: 2027, date: '2027-03-26' },
    { year: 2028, date: '2028-04-14' },
  ]);
  assert.deepEqual(rule, { kind: 'easter-offset', days: -2, computus: 'western' });
});

test('infers the fourth Thursday of November, not the date it fell on', () => {
  const rule = inferRule([
    { year: 2027, date: '2027-11-25' },
    { year: 2028, date: '2028-11-23' },
  ]);
  assert.deepEqual(rule, { kind: 'nth-weekday', month: 11, weekday: 4, nth: 4 });
});

test('refuses to invent a rule for a sighting-based date', () => {
  // Eid al-Fitr 2027 and 2028. No yearly rule fits, so nothing is claimed.
  assert.equal(
    inferRule([
      { year: 2027, date: '2027-03-20' },
      { year: 2028, date: '2028-03-09' },
    ]),
    null,
  );
});

test('one year is not enough to infer anything', () => {
  assert.equal(inferRule([{ year: 2027, date: '2027-12-25' }]), null);
});

test('validation rejects a date that is not ISO, and says why', () => {
  const payload = [
    { date: '12/25/2027', name: 'Malformed', types: ['Public'] },
    { date: '2027-01-01', name: 'Fine', types: ['Public'] },
    { date: '2027-01-02', name: '', types: ['Public'] },
  ];
  const { entries, rejected } = normalise(payload, 'ng', 2027);
  assert.equal(entries.length, 1);
  assert.equal(entries[0]?.country, 'NG');
  assert.equal(rejected.length, 2);
  assert.match(rejected[0] ?? '', /not YYYY-MM-DD/);
});

test('a payload that is not an array is refused whole, not half-read', () => {
  const { entries, rejected } = normalise({ error: 'rate limited' }, 'NG', 2027);
  assert.equal(entries.length, 0);
  assert.match(rejected[0] ?? '', /not an array/);
});

test('school holidays are counted, not published as public holidays', () => {
  const { entries } = normalise([{ date: '2027-12-28', name: 'Boxing Day', types: ['School'] }], 'NG', 2027);
  assert.equal(entries[0]?.kind, 'skipped');
  const { records } = groupHolidays(entries, '2026-12-13');
  assert.equal(records.length, 0);
});

test('the same holiday in two countries is one record, not two', () => {
  const entry = (country: string, year: number) => ({
    country,
    year,
    date: `${year}-12-25`,
    name: 'Christmas Day',
    localName: 'Christmas Day',
    kind: 'public-holiday' as const,
  });
  const { records } = groupHolidays(
    [entry('NG', 2027), entry('GB', 2027), entry('NG', 2028), entry('GB', 2028)],
    '2026-12-13',
  );
  assert.equal(records.length, 1);
  assert.deepEqual(records[0]?.countries, ['GB', 'NG']);
  assert.equal(records[0]?.review, 'provisional');
  assert.equal(records[0]?.id, 'gen-christmas-day-fixed-12-25');
});

test('an imported record may add, but never overwrite a curated one', () => {
  const curated = [
    observance({
      id: 'obs-christmas',
      name: 'Christmas Day',
      dateRule: { kind: 'fixed', month: 12, day: 25 },
    }),
  ];
  const imported = [
    observance({
      id: 'gen-christmas-day-fixed-12-25',
      name: 'Christmas Day',
      review: 'provisional',
      dateRule: { kind: 'fixed', month: 12, day: 25 },
    }),
    observance({
      id: 'gen-new-year-fixed-01-01',
      name: "New Year's Day",
      dateRule: { kind: 'fixed', month: 1, day: 1 },
    }),
  ];
  const { merged, stats } = mergeCatalogue(curated, imported);
  assert.equal(stats.shadowed, 1);
  assert.equal(stats.added, 1);
  assert.equal(merged.length, 2);
  assert.equal(merged.find((r) => r.name === 'Christmas Day')?.review, 'reviewed');
});

test('a changed date is reported as changed, not as a removal and an addition', () => {
  const before = [observance({ id: 'gen-x', name: 'X' })];
  const after = [observance({ id: 'gen-x', name: 'X', dateRule: { kind: 'fixed', month: 1, day: 2 } })];
  const diff = diffSnapshots(before, after);
  assert.equal(diff.changed.length, 1);
  assert.deepEqual(diff.changed[0]?.fields, ['rule']);
  assert.equal(diff.added.length, 0);
  assert.equal(diff.empty, false);
});

test('an identical import is empty, so CI can stay quiet', () => {
  const records = [observance({ id: 'gen-x', name: 'X' })];
  assert.equal(diffSnapshots(records, records).empty, true);
});

test('end to end: fixtures in, a reviewable snapshot out, twice is stable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mtd-catalogue-'));
  const env = {
    ...process.env,
    CATALOGUE_SNAPSHOT: join(dir, 'generated.json'),
    CATALOGUE_MODULE: join(dir, 'catalogue.generated.ts'),
    CATALOGUE_COUNTRIES: join(dir, 'catalogue.countries.ts'),
  };
  const run = () =>
    spawnSync(
      process.execPath,
      [script, '--fixture=' + fixtures, '--year=2027', '--country=NG,GB', '--quiet'],
      { env, encoding: 'utf8' },
    );

  const first = run();
  assert.equal(first.status, 0, first.stderr);
  assert.ok(existsSync(env.CATALOGUE_SNAPSHOT), 'snapshot written');

  const snapshot = JSON.parse(readFileSync(env.CATALOGUE_SNAPSHOT, 'utf8')) as {
    records: Observance[];
    skipped: { name: string }[];
    rejected: string[];
    years: number[];
  };
  const ids = snapshot.records.map((record) => record.id).sort();
  // Fixed, Easter pair and the weekday rule survive; Eid cannot, and the
  // malformed row is refused rather than coerced.
  assert.ok(ids.includes('gen-christmas-day-fixed-12-25'), ids.join(','));
  assert.ok(ids.includes('gen-good-friday-easter-western--2'), ids.join(','));
  assert.ok(ids.includes('gen-easter-monday-easter-western-1'), ids.join(','));
  assert.ok(ids.includes('gen-thanksgiving-nth-11-4-4'), ids.join(','));
  assert.ok(!ids.some((id) => id.includes('eid')), 'no rule invented for a sighting date');
  assert.equal(snapshot.rejected.length, 1);
  assert.equal(snapshot.skipped.length, 1);
  assert.equal(snapshot.skipped[0]?.name, 'Eid al-Fitr');
  assert.deepEqual(snapshot.years, [2027, 2028]);

  const module = readFileSync(env.CATALOGUE_MODULE, 'utf8');
  assert.match(module, /GENERATED_OBSERVANCES/);
  assert.match(module, /as Observance\[\]/);

  // Names come from the same publisher as the dates, and only for codes the
  // snapshot actually uses — Poland is in the fixture but has no holidays.
  const names = readFileSync(env.CATALOGUE_COUNTRIES, 'utf8');
  assert.match(names, /code: "GB", name: "United Kingdom"/);
  assert.match(names, /code: "NG", name: "Nigeria"/);
  assert.ok(!names.includes('Poland'), 'a country with no records is not named');

  // A second identical run must produce no diff: otherwise every week opens a PR.
  const check = spawnSync(
    process.execPath,
    [script, '--fixture=' + fixtures, '--year=2027', '--country=NG,GB', '--check'],
    { env, encoding: 'utf8' },
  );
  assert.equal(check.status, 0, check.stdout + check.stderr);
  assert.match(check.stdout, /unchanged/);
});

test('a country-name failure costs the names, not the import', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mtd-catalogue-nonames-'));
  const fixtureDir = mkdtempSync(join(tmpdir(), 'mtd-catalogue-nofixture-'));
  // Copy the holiday fixtures without AvailableCountries.json.
  for (const file of ['2027-NG.json', '2028-NG.json']) {
    writeFileSync(join(fixtureDir, file), readFileSync(join(fixtures, file)));
  }
  const env = {
    ...process.env,
    CATALOGUE_SNAPSHOT: join(dir, 'generated.json'),
    CATALOGUE_MODULE: join(dir, 'catalogue.generated.ts'),
    CATALOGUE_COUNTRIES: join(dir, 'catalogue.countries.ts'),
  };
  const run = spawnSync(
    process.execPath,
    [script, '--fixture=' + fixtureDir, '--year=2027', '--country=NG', '--quiet'],
    { env, encoding: 'utf8' },
  );
  assert.equal(run.status, 0, run.stderr);
  const snapshot = JSON.parse(readFileSync(env.CATALOGUE_SNAPSHOT, 'utf8')) as { records: Observance[] };
  assert.ok(snapshot.records.length >= 5, 'records still imported');
  const names = readFileSync(env.CATALOGUE_COUNTRIES, 'utf8');
  assert.match(names, /IMPORTED_COUNTRIES = \[\s*\]/);
});
