/**
 * Import public holidays for every country we can, and open nothing by itself.
 *
 *   npm run catalogue:sync                 # the 20 declared countries, next year and the one after
 *   npm run catalogue:sync -- --all        # every country Nager publishes
 *   npm run catalogue:sync -- --check      # exit 2 if the snapshot would change
 *   npm run catalogue:sync -- --fixture=./fixtures/nager   # no network; used by the tests
 *
 * Why two years: a rule ("fourth Thursday of November") cannot be inferred from
 * one date. Two is the minimum that distinguishes "the same day every year" from
 * "a date that happened to fall there once", and `src/catalogue/rules.ts` refuses
 * to guess beyond that.
 *
 * Why the network lives here and not in the app: the browser's CSP allows one
 * origin, the app's whole claim is that it works with the network off, and an
 * import that reaches a user unseen cannot be reviewed. This runs in CI; its
 * output is a pull request a person merges.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { groupHolidays, normalise, type Normalised } from '../src/catalogue/nager.ts';
import { diffSnapshots, describeDiff } from '../src/catalogue/diff.ts';
import type { Observance } from '../src/domain/observance.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const SNAPSHOT = process.env['CATALOGUE_SNAPSHOT'] ?? join(root, 'catalogue', 'generated.json');
const MODULE = process.env['CATALOGUE_MODULE'] ?? join(root, 'src', 'content', 'catalogue.generated.ts');
const MODULE_COUNTRIES =
  process.env['CATALOGUE_COUNTRIES'] ?? join(root, 'src', 'content', 'catalogue.countries.ts');
const API = 'https://date.nager.at/api/v3';

type Args = {
  years: number[];
  countries: string[];
  all: boolean;
  check: boolean;
  fixture: string | null;
  quiet: boolean;
};

function parseArgs(argv: string[]): Args {
  const thisYear = new Date().getUTCFullYear();
  const args: Args = {
    years: [thisYear + 1, thisYear + 2],
    countries: [],
    all: false,
    check: false,
    fixture: null,
    quiet: false,
  };
  for (const arg of argv) {
    if (arg === '--all') args.all = true;
    else if (arg === '--check') args.check = true;
    else if (arg === '--quiet') args.quiet = true;
    else if (arg.startsWith('--year=')) {
      const year = Number(arg.slice(7));
      if (!Number.isInteger(year)) throw new Error(`--year must be a year, got ${arg}`);
      args.years = [year, year + 1];
    } else if (arg.startsWith('--country=')) {
      for (const code of arg.slice(10).split(',')) {
        const upper = code.trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(upper)) args.countries.push(upper);
      }
    } else if (arg.startsWith('--fixture=')) args.fixture = arg.slice(10);
    else if (arg === '--help') {
      console.log(
        'usage: catalogue-sync [--year=YYYY] [--country=NG,GB] [--all] [--check] [--fixture=DIR] [--quiet]',
      );
      process.exit(0);
    } else throw new Error(`unknown argument ${arg}`);
  }
  return args;
}

/**
 * The declared country list, read from the source rather than imported: the
 * pipeline must not depend on the app's module graph, which pulls in the whole
 * React Native world for a file that is just data.
 */
function declaredCountries(): string[] {
  const source = readFileSync(join(root, 'src', 'content', 'catalogue.ts'), 'utf8');
  const block = source.slice(
    source.indexOf('export const COUNTRIES'),
    source.indexOf('export const COUNTRY_NAMES'),
  );
  return [...block.matchAll(/code: '([A-Z]{2})'/g)].map((match) => match[1]!);
}

async function getJson(url: string, fixture: string | null, fixtureName: string): Promise<unknown> {
  if (fixture) {
    const path = join(fixture, `${fixtureName}.json`);
    if (!existsSync(path)) throw new Error(`fixture missing: ${path}`);
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  }
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': 'mark-the-date catalogue sync (+https://mtd.name.ng)' },
        signal: AbortSignal.timeout(20_000),
      });
      if (response.status === 204) return [];
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return (await response.json()) as unknown;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 750));
    }
  }
  throw new Error(`${url}: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  // Names come from the same publisher as the dates, so a country can never be
  // listed with a name that disagrees with its holidays. A failure here is not a
  // reason to lose the import: codes without names still render as codes.
  let available: { code: string; name: string }[] = [];
  try {
    const payload = (await getJson(
      `${API}/AvailableCountries`,
      args.fixture,
      'AvailableCountries',
    )) as unknown[];
    available = (Array.isArray(payload) ? payload : [])
      .map((item) => ({
        code: (item as { countryCode?: unknown }).countryCode,
        name: (item as { name?: unknown }).name,
      }))
      .filter(
        (item): item is { code: string; name: string } =>
          typeof item.code === 'string' && typeof item.name === 'string',
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  } catch (error) {
    console.warn(
      `catalogue: country names unavailable — ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const countries = args.all
    ? available.map((item) => item.code)
    : args.countries.length > 0
      ? [...new Set(args.countries)].sort()
      : declaredCountries();

  if (countries.length === 0) throw new Error('no countries to import');

  const entries: Normalised[] = [];
  const rejected: string[] = [];
  const missing: string[] = [];

  for (const country of countries) {
    for (const year of args.years) {
      try {
        const payload = await getJson(
          `${API}/PublicHolidays/${year}/${country}`,
          args.fixture,
          `${year}-${country}`,
        );
        const result = normalise(payload, country, year);
        entries.push(...result.entries);
        rejected.push(...result.rejected);
      } catch (error) {
        missing.push(`${country} ${year}: ${error instanceof Error ? error.message : String(error)}`);
      }
      if (!args.fixture) await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  const retrievedAt = new Date().toISOString().slice(0, 10);
  const { records, skipped } = groupHolidays(entries, retrievedAt);

  const snapshot = {
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    years: args.years,
    countries,
    sources: [
      {
        name: 'Nager.Date',
        url: 'https://date.nager.at',
        licence: 'MIT',
        retrievedAt,
        note: 'Public holidays aggregated from official national sources.',
      },
    ],
    records,
    skipped,
    rejected,
    missing,
  };

  const previous: Observance[] = existsSync(SNAPSHOT)
    ? ((JSON.parse(readFileSync(SNAPSHOT, 'utf8')) as { records?: Observance[] }).records ?? [])
    : [];
  const diff = diffSnapshots(previous, records);

  if (args.check) {
    if (diff.empty) {
      if (!args.quiet) console.log('catalogue: unchanged');
      return;
    }
    console.log(describeDiff(diff, { years: args.years, generatedAt: snapshot.generatedAt }));
    process.exitCode = 2;
    return;
  }

  mkdirSync(dirname(SNAPSHOT), { recursive: true });
  writeFileSync(SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`);

  const body = records.map((record) => `  ${JSON.stringify(record)},`).join('\n');
  writeFileSync(
    MODULE,
    `/**
 * GENERATED FILE — do not edit.
 *
 * Written by \`npm run catalogue:sync\` from Nager.Date (MIT) on ${retrievedAt}.
 * Every record here is \`review: 'provisional'\` until a person opens its source;
 * the merge in \`catalogue.ts\` lets curated records win and drops imports that
 * duplicate them. To change a date by hand, change the curated catalogue.
 */
import type { Observance } from '../domain/observance';

export const GENERATED_OBSERVANCES = [
${body}
] as Observance[];

/** When the import ran, so the UI can say how old the machine-read half is. */
export const GENERATED_AT = '${retrievedAt}';
`,
  );

  const used = new Set(records.flatMap((record) => record.countries));
  const named = available.filter((item) => used.has(item.code));
  writeFileSync(
    MODULE_COUNTRIES,
    `/**
 * GENERATED FILE — do not edit.
 *
 * Country names for imported records, published by Nager.Date (MIT) with the
 * holidays themselves. Curated names in \`catalogue.ts\` win over these, and a
 * code with no name here still renders as the code rather than as a blank.
 */
import type { Country } from '../domain/observance';

export const IMPORTED_COUNTRIES = [
${named.map((item) => `  { code: ${JSON.stringify(item.code)}, name: ${JSON.stringify(item.name)} },`).join('\n')}
] as Country[];
`,
  );

  if (!args.quiet) {
    console.log(
      [
        `catalogue: ${records.length} imported records from ${countries.length} countries`,
        `  days rejected by validation: ${rejected.length}`,
        `  holidays skipped (no yearly rule): ${skipped.length}`,
        `  countries/years that failed: ${missing.length}`,
        `  diff vs shipped snapshot: +${diff.added.length} -${diff.removed.length} ~${diff.changed.length}`,
        `  countries named: ${named.length}`,
      ].join('\n'),
    );
  }
}

main().catch((error: unknown) => {
  console.error(`catalogue:sync failed — ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
