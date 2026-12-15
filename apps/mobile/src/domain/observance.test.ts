/**
 * Observance tests: the date rules, search, and coverage.
 *
 * The date rules are checked against published dates rather than against the
 * implementation's own output — a computus test that agrees with itself proves
 * nothing.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  coverageStats,
  normalise,
  nextOccurrenceOf,
  observancesOnDate,
  occurrenceInYear,
  orthodoxEaster,
  buildSearchIndex,
  searchObservances,
  searchIndex,
  unsupportedReason,
  upcomingObservances,
  westernEaster,
  type Country,
  type Observance,
} from './observance.ts';
import { BUNDLED_OBSERVANCES, COUNTRIES, COUNTRY_NAMES } from '../content/catalogue.ts';
import { ISO_3166_1_COUNT } from '../content/iso.ts';

/** Indexed access in tests is deliberate; fail loudly if the fixture is empty. */
function at<T>(items: T[], index = 0): T {
  const item = items[index];
  if (item === undefined) throw new Error(`expected an item at index ${index}`);
  return item;
}

function observance(partial: Partial<Observance> & Pick<Observance, 'dateRule'>): Observance {
  return {
    id: partial.id ?? 'obs_test',
    name: partial.name ?? 'Test day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRuleText: 'Test rule',
    description: '',
    review: 'reviewed',
    sources: [],
    ...partial,
  };
}

test('western Easter matches published dates', () => {
  assert.equal(westernEaster(2024), '2024-03-31');
  assert.equal(westernEaster(2025), '2025-04-20');
  assert.equal(westernEaster(2026), '2026-04-05');
  assert.equal(westernEaster(2027), '2027-03-28');
  assert.equal(westernEaster(2038), '2038-04-25', 'latest possible Easter');
});

test('Orthodox Easter matches published dates, and is not western + 13', () => {
  assert.equal(orthodoxEaster(2024), '2024-05-05');
  assert.equal(orthodoxEaster(2025), '2025-04-20', 'same day as western in 2025');
  assert.equal(orthodoxEaster(2026), '2026-04-12');
  assert.equal(orthodoxEaster(2027), '2027-05-02');
  // The two computus methods differ in the lunar correction, so this must not hold:
  assert.notEqual(orthodoxEaster(2024), '2024-04-13');
});

test('nth-weekday rules land on the right Monday and Thursday', () => {
  const mlk = { kind: 'nth-weekday' as const, month: 1, weekday: 1, nth: 3 };
  assert.equal(occurrenceInYear(mlk, 2027), '2027-01-18');
  assert.equal(occurrenceInYear(mlk, 2026), '2026-01-19');

  const thanksgiving = { kind: 'nth-weekday' as const, month: 11, weekday: 4, nth: 4 };
  assert.equal(occurrenceInYear(thanksgiving, 2027), '2027-11-25');
  assert.equal(occurrenceInYear(thanksgiving, 2026), '2026-11-26');

  const memorial = { kind: 'nth-weekday' as const, month: 5, weekday: 1, nth: -1 };
  assert.equal(occurrenceInYear(memorial, 2027), '2027-05-31');
  assert.equal(occurrenceInYear(memorial, 2026), '2026-05-25');
});

test('an nth-weekday that does not exist returns null instead of rolling over', () => {
  const fifthMondayOfFebruary = { kind: 'nth-weekday' as const, month: 2, weekday: 1, nth: 5 };
  assert.equal(occurrenceInYear(fifthMondayOfFebruary, 2026), null);
});

test('a fixed rule clamps to the end of short months', () => {
  const leap = { kind: 'fixed' as const, month: 2, day: 29 };
  assert.equal(occurrenceInYear(leap, 2024), '2024-02-29');
  assert.equal(occurrenceInYear(leap, 2026), '2026-02-28');
});

test('Easter offsets compute Good Friday and Mothering Sunday', () => {
  const goodFriday = { kind: 'easter-offset' as const, days: -2, computus: 'western' as const };
  const motheringSunday = { kind: 'easter-offset' as const, days: -21, computus: 'western' as const };
  assert.equal(occurrenceInYear(goodFriday, 2026), '2026-04-03');
  assert.equal(occurrenceInYear(motheringSunday, 2026), '2026-03-15');
  assert.equal(occurrenceInYear(motheringSunday, 2027), '2027-03-07');
});

test('a lunar rule reports why it cannot be computed, and invents nothing', () => {
  const rule = { kind: 'lunar' as const, calendar: 'islamic' as const };
  assert.equal(occurrenceInYear(rule, 2026), null);
  assert.match(unsupportedReason(rule) ?? '', /sighting|observation|tables/i);
  assert.equal(unsupportedReason({ kind: 'fixed', month: 1, day: 1 }), null);
});

test('next occurrence rolls into the following year', () => {
  const humanRights = observance({ dateRule: { kind: 'fixed', month: 12, day: 10 } });
  assert.equal(nextOccurrenceOf(humanRights.dateRule, '2026-12-10'), '2026-12-10', 'today counts');
  assert.equal(nextOccurrenceOf(humanRights.dateRule, '2026-12-11'), '2027-12-10');
  assert.equal(nextOccurrenceOf({ kind: 'lunar', calendar: 'hebrew' }, '2026-12-11'), null);
});

test('upcoming respects the horizon, sorts by date, and skips lunar rules', () => {
  const list = upcomingObservances(BUNDLED_OBSERVANCES, { from: '2026-12-10', horizonDays: 40 });
  assert.ok(list.length > 0);
  const dates = list.map((entry) => entry.date);
  assert.deepEqual(dates, [...dates].sort(), 'sorted by date');
  assert.ok(dates.every((date) => date <= '2027-01-19'));
  assert.ok(!list.some((entry) => entry.observance.id === 'obs-diwali'), 'uncomputable dates are omitted');
  assert.equal(at(list).observance.id, 'obs-human-rights-day', 'today comes first');
});

test('observancesOnDate finds every observance sharing a day', () => {
  const onChristmas = observancesOnDate(BUNDLED_OBSERVANCES, '2026-12-25').map((o) => o.id);
  assert.ok(onChristmas.includes('obs-christmas'), 'the curated record is there');
  assert.ok(
    onChristmas.some((id) => id.startsWith('gen-') && id.includes('christmas')),
    'and so is the imported one, which is why this function exists',
  );

  // Two national records share 26 January, which is the case a single-record
  // "today" card would quietly drop.
  const onAustraliaDay = observancesOnDate(BUNDLED_OBSERVANCES, '2026-01-26')
    .map((o) => o.id)
    .sort();
  assert.ok(onAustraliaDay.includes('obs-australia-day'));
  assert.ok(onAustraliaDay.includes('obs-republic-day-in'));
});

test('normalise strips accents, case, and punctuation', () => {
  assert.equal(normalise('Réveillon!'), 'reveillon');
  assert.equal(normalise('  St  Stephen’s  Day '), 'st stephen s day');
});

test('search ranks a name match above a description match', () => {
  const results = searchObservances(BUNDLED_OBSERVANCES, 'christ', {}, COUNTRY_NAMES);
  assert.match(at(results).name.toLowerCase(), /christ/, 'the first result matches in its name');
  assert.ok(results.some((o) => o.id === 'obs-orthodox-christmas'));
  // A name match is worth more than a description match, whatever else is in the
  // catalogue: every one of the first five must match on the name.
  for (const entry of results.slice(0, 5)) {
    assert.match(
      entry.name.toLowerCase(),
      /christ/,
      `${entry.id} ranks above the curated record on a description match`,
    );
  }
});

test('search matches countries, aliases, and category words', () => {
  assert.ok(
    searchObservances(BUNDLED_OBSERVANCES, 'nigeria', {}, COUNTRY_NAMES).some(
      (o) => o.id === 'obs-independence-ng',
    ),
  );
  assert.ok(
    searchObservances(BUNDLED_OBSERVANCES, 'reveillon', {}, COUNTRY_NAMES).some(
      (o) => o.id === 'obs-new-year',
    ),
  );
  assert.ok(searchObservances(BUNDLED_OBSERVANCES, 'public holiday', {}, COUNTRY_NAMES).length > 5);
  assert.ok(
    at(searchObservances(BUNDLED_OBSERVANCES, 'thanksgiving', {}, COUNTRY_NAMES)).id === 'obs-thanksgiving',
  );
});

test('search narrows by category and country, and returns nothing honestly', () => {
  const religiousOnly = searchObservances(
    BUNDLED_OBSERVANCES,
    '',
    { categories: ['religious'] },
    COUNTRY_NAMES,
  );
  assert.ok(religiousOnly.length > 0);
  assert.ok(religiousOnly.every((o) => o.category === 'religious'));

  const usOnly = searchObservances(BUNDLED_OBSERVANCES, '', { country: 'US' }, COUNTRY_NAMES);
  assert.ok(usOnly.every((o) => o.countries.includes('US')));

  assert.deepEqual(
    searchObservances(BUNDLED_OBSERVANCES, 'harvest festival of the sea', {}, COUNTRY_NAMES),
    [],
  );
});

test('the search index is built once and answers the same as the wrapper', () => {
  const index = buildSearchIndex(BUNDLED_OBSERVANCES, COUNTRY_NAMES);
  const wrapper = searchObservances(BUNDLED_OBSERVANCES, 'nigeria', {}, COUNTRY_NAMES);
  const indexed = searchIndex(index, 'nigeria');
  assert.deepEqual(
    indexed.map((o) => o.id),
    wrapper.map((o) => o.id),
  );

  // Normalisation happens at build time, so an entry carries no accents.
  const christmas = index.find((entry) => entry.observance.id === 'obs-christmas');
  assert.ok(christmas && !/[^a-z0-9 ]/.test(christmas.name));

  // Filtering still works off the index, and searching does not mutate it.
  const usOnly = searchIndex(index, '', { country: 'US' });
  assert.ok(usOnly.length > 0 && usOnly.every((o) => o.countries.includes('US')));
  const before = index.length;
  searchIndex(index, 'diwali');
  assert.equal(index.length, before);
});

test('coverage reports what is missing, not only what is present', () => {
  const stats = coverageStats(BUNDLED_OBSERVANCES, COUNTRIES);
  assert.equal(stats.total, BUNDLED_OBSERVANCES.length);
  assert.equal(stats.reviewed + stats.provisional, stats.total);
  assert.equal(stats.countriesKnown, COUNTRIES.length);
  assert.ok(
    stats.countriesCovered > COUNTRIES.length,
    'the imported half covers more countries than the curated list names',
  );
  assert.deepEqual(stats.countriesMissing, [], 'every country the app names has a record of its own');
  assert.equal(stats.countriesInWorld, ISO_3166_1_COUNT, 'ISO 3166-1 assigned codes are the denominator');
  assert.ok(stats.shareOfWorld > 0.5, 'most of the world is covered');
  assert.ok(stats.shareOfWorld < 1, 'and the app still does not claim all of it');

  // The gap list still works when there is a gap: drop Japan and ask again.
  const withoutJapan = BUNDLED_OBSERVANCES.filter((o) => !o.countries.includes('JP'));
  const gap = coverageStats(withoutJapan, COUNTRIES);
  assert.ok(
    gap.countriesMissing.some((c) => c.code === 'JP'),
    'a country with no records of its own is reported as missing',
  );
  assert.ok(
    !gap.countriesMissing.some((c) => c.code === 'US'),
    'international days do not cover a country — only its own records do',
  );
  assert.equal(gap.countriesCovered, stats.countriesCovered - 1);
  assert.equal(stats.international, BUNDLED_OBSERVANCES.filter((o) => o.scope === 'international').length);
  assert.ok(stats.unsupportedRules >= 3, 'lunar rules are counted as unsupported');
  assert.equal(
    stats.byCategory.reduce((sum, entry) => sum + entry.count, 0),
    stats.total,
  );
});

test('every bundled record is well formed', () => {
  const ids = new Set<string>();
  for (const record of BUNDLED_OBSERVANCES) {
    assert.ok(!ids.has(record.id), `duplicate id ${record.id}`);
    ids.add(record.id);
    assert.ok(record.dateRuleText.length > 10, `${record.id} needs a rule description`);
    assert.ok(record.sources.length > 0, `${record.id} needs a source`);
    for (const code of record.countries) {
      assert.ok(COUNTRY_NAMES[code], `${record.id} references unknown country ${code}`);
    }
    if (record.scope === 'international') {
      assert.equal(
        record.countries.length === 0 || record.countries.length > 2,
        true,
        `${record.id} scope mismatch`,
      );
    }
  }
});

test('the fixture covers every category and every rule kind', () => {
  const categories = new Set(BUNDLED_OBSERVANCES.map((o) => o.category));
  const kinds = new Set(BUNDLED_OBSERVANCES.map((o) => o.dateRule.kind));
  for (const category of ['public-holiday', 'religious', 'awareness', 'cultural', 'commemoration']) {
    assert.ok(categories.has(category as never), `missing category ${category}`);
  }
  for (const kind of ['fixed', 'nth-weekday', 'easter-offset', 'lunar']) {
    assert.ok(kinds.has(kind as never), `missing rule kind ${kind}`);
  }
});

void ({} as Country);
