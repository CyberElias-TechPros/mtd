/**
 * The catalogue's own rules, enforced.
 *
 * Content rots quietly: a link dies, a record loses its source, a country is
 * claimed without a record behind it. These tests are cheap and they make the
 * three promises in `catalogue.ts` mechanical rather than aspirational:
 *
 *   every record cites an openable source · reviewed means reviewed ·
 *   a small honest set, not a claim of global coverage
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BUNDLED_IDEAS,
  BUNDLED_OBSERVANCES,
  CATALOGUE_VERSION,
  COUNTRIES,
  countryLabel,
} from './catalogue.ts';
import { coverageStats, occurrenceInYear, type Observance } from '../domain/observance.ts';
import { ISO_3166_1_CODES, ISO_3166_1_COUNT } from './iso.ts';

/** Every host a source may point at. Anything else is a link nobody checked. */
/**
 * Where a record may point.
 *
 * The first five are primary or encyclopaedic sources a person reads. `github.com`
 * is there for the imported half, which is computed from a library whose rules
 * live in its repository (python-holidays, MIT) — the code *is* the source, and
 * pretending otherwise would mean citing a page that does not state the date.
 */
const ALLOWED_HOSTS = [
  'www.un.org',
  'www.who.int',
  'www.unesco.org',
  'www.fao.org',
  'en.wikipedia.org',
  'github.com',
];

const codes = new Set(COUNTRIES.map((country) => country.code));

test('ids are unique, and the version is a string a cache can compare', () => {
  const ids = BUNDLED_OBSERVANCES.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate id');
  assert.equal(typeof CATALOGUE_VERSION, 'string');
  assert.equal(new Set(BUNDLED_IDEAS.map((i) => i.id)).size, BUNDLED_IDEAS.length);
});

test('every record cites at least one source, and every source is openable', () => {
  for (const observance of BUNDLED_OBSERVANCES) {
    assert.ok(observance.sources.length >= 1, `${observance.id} has no source`);

    for (const source of observance.sources) {
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:', `${observance.id} has a non-https source`);
      assert.ok(
        ALLOWED_HOSTS.includes(url.host),
        `${observance.id} cites ${url.host}, which is not allowlisted`,
      );
      assert.ok(source.name.trim().length > 0, `${observance.id} has an unnamed source`);
      assert.ok(source.type.trim().length > 0, `${observance.id} has an untyped source`);
      assert.match(source.reviewed, /^\d{4}-\d{2}-\d{2}$/);
      assert.doesNotMatch(
        `${source.name} ${source.type}`.toLowerCase(),
        /pending|todo|tbd/,
        `${observance.id} points at an unwritten source`,
      );
    }
  }
});

test('scope and countries agree with each other', () => {
  for (const observance of BUNDLED_OBSERVANCES) {
    for (const code of observance.countries) {
      // An imported record may name a country the curated list has never heard
      // of; what must hold for every record is that the code is a code and that
      // something can be shown for it -- its name, or the code itself.
      assert.match(code, /^[A-Z]{2}$/, `${observance.id} names ${code}, which is not an ISO code`);
      assert.ok(countryLabel(code), `${observance.id} names ${code} with no name`);
      if (observance.review === 'reviewed') {
        assert.ok(
          codes.has(code),
          `${observance.id} is reviewed but names ${code}, which is not in COUNTRIES`,
        );
      }
    }

    // `countries` means "where this is a public holiday or officially kept",
    // so an international day may list the places that close for it. Coverage
    // counts national and regional records only, which is where the two would
    // otherwise blur.
    if (observance.scope !== 'international') {
      assert.ok(observance.countries.length > 0, `${observance.id} is national but names no country`);
    }
  }
});

test('every computable rule resolves for the next five years', () => {
  for (const observance of BUNDLED_OBSERVANCES) {
    if (observance.dateRule.kind === 'lunar') {
      assert.equal(observance.review, 'provisional', `${observance.id} cannot be reviewed accurately`);
      continue;
    }

    for (let year = 2026; year <= 2030; year += 1) {
      const date = occurrenceInYear(observance.dateRule, year);

      // A fifth weekday does not exist every year ("last Friday of April" is
      // fine; "the fifth Friday" is not). Such a record genuinely has no date
      // that year, and the app skips it rather than inventing one.
      if (!date && observance.dateRule.kind === 'nth-weekday' && observance.dateRule.nth === 5) continue;

      assert.ok(date, `${observance.id} has no date in ${year}`);
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(date.startsWith(String(year)), `${observance.id} returned ${date} for ${year}`);
    }
  }
});

test('descriptions are prose, not placeholders', () => {
  for (const observance of BUNDLED_OBSERVANCES) {
    assert.ok(observance.description.length >= 40, `${observance.id} description is too thin`);
    assert.ok(observance.description.length <= 400, `${observance.id} description is an essay`);
    assert.ok(observance.dateRuleText.length >= 8, `${observance.id} does not explain its date`);
    assert.doesNotMatch(observance.description, /\b(lorem|placeholder|sample text)\b/i);
  }
});

test('coverage is honest about the world, not just about the bundle', () => {
  const stats = coverageStats(BUNDLED_OBSERVANCES, COUNTRIES);

  assert.equal(stats.total, BUNDLED_OBSERVANCES.length);
  assert.equal(stats.reviewed + stats.provisional, stats.total);
  assert.equal(stats.countriesInWorld, ISO_3166_1_COUNT);
  assert.ok(stats.shareOfWorld > 0.5, 'the bundle covers most of the world');
  assert.ok(stats.shareOfWorld < 1, 'and it still does not claim all of it');
  assert.ok(stats.unsupportedRules >= 1, 'lunar records are counted, not hidden');
  assert.ok(
    stats.byCountry.every((entry) => entry.count >= 1),
    'a country appears only because it has a record',
  );
});

test('ideas offer a no-cost option and stay separate from dates', () => {
  assert.ok(BUNDLED_IDEAS.length >= 6);
  assert.ok(
    BUNDLED_IDEAS.some((idea) => idea.budget === 'No cost'),
    'the Ideas screen promises a no-cost option',
  );
  for (const idea of BUNDLED_IDEAS) {
    assert.ok(idea.detail.length >= 30, `${idea.id} is a slogan, not an idea`);
    assert.ok(['low', 'medium', 'high'].includes(idea.effort));
  }
});

test('the key space is the ISO list, and the catalogue can only use it', () => {
  // The denominator used to be a literal in three files (249 in the scripts, 195
  // in the app). It is now a list in the repository, so it can be read, diffed
  // and checked — and this is the check.
  assert.equal(ISO_3166_1_COUNT, ISO_3166_1_CODES.length);
  assert.equal(new Set(ISO_3166_1_CODES).size, ISO_3166_1_CODES.length, 'a duplicate code');
  assert.equal(ISO_3166_1_COUNT, 249, 'ISO 3166-1 has had 249 assigned codes since 2021');
  for (const code of ISO_3166_1_CODES) assert.match(code, /^[A-Z]{2}$/);

  const codes = new Set(BUNDLED_OBSERVANCES.flatMap((o) => o.countries));
  const iso = new Set<string>(ISO_3166_1_CODES);
  const outside = [...codes].filter((code) => !iso.has(code));
  assert.deepEqual(
    outside,
    ['XK'],
    'only Kosovo sits outside the list: ISO has not assigned it a code, and a record for it is still a record',
  );
});

test('a code outside the ISO list is reported, not counted as a country', () => {
  const stats = coverageStats(BUNDLED_OBSERVANCES, COUNTRIES);
  assert.deepEqual(stats.countriesOutsideIso, ['XK']);
  assert.ok(
    stats.countriesCovered <= ISO_3166_1_COUNT,
    'a record naming XK must not push the numerator past 249',
  );

  // And a typo looks like Kosovo, so the same channel reports it.
  const first = BUNDLED_OBSERVANCES[0];
  assert.ok(first);
  const withTypo: Observance[] = [...BUNDLED_OBSERVANCES, { ...first, id: 'obs-typo', countries: ['ZZ'] }];
  const typo = coverageStats(withTypo, COUNTRIES);
  assert.deepEqual(typo.countriesOutsideIso, ['XK', 'ZZ']);
  assert.equal(typo.countriesCovered, stats.countriesCovered);
});
