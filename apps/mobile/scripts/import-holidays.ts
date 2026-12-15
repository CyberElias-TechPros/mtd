/**
 * Import public holidays without the network — the offline counterpart to
 * `catalogue:sync`.
 *
 * Why it exists: `date.nager.at` is the project's chosen source and it is not
 * always reachable (a sandbox, a CI runner behind a proxy, a laptop on a train).
 * Blocked on that, the catalogue sat at 20 countries for months — which is the
 * single largest gap in the product, not a nice-to-have.
 *
 * So: compute the same two years from **`python-holidays`** (MIT), which derives
 * its dates from official sources and states them in code, and feed the result
 * through the *same* rule inference and grouping the live import uses. The
 * records land as `provisional`, attributed to the library by name and URL, and
 * every curated record still wins over them in `mergeCatalogue`.
 *
 * Produce the input with three lines in a virtualenv:
 *
 *   python3 -m venv /tmp/venv && /tmp/venv/bin/pip install holidays
 *   /tmp/venv/bin/python - <<'EOF' > /tmp/holidays.json
 *   import json, re, holidays
 *   out = []
 *   for code in sorted(holidays.list_supported_countries()):
 *       if len(code) != 2 or not code.isalpha():
 *           continue
 *       try:
 *           table = holidays.country_holidays(code, years=[2027, 2028], language="en_US")
 *       except Exception:
 *           continue
 *       for day, name in sorted(table.items()):
 *           name = str(name).strip()
 *           if "estimated" in name.lower():
 *               continue          # a lunar date we cannot compute is not a fixed one
 *           name = re.sub(r"\s*\((observed|substitute day)[^)]*\)$", "", name, flags=re.I).strip()
 *           out.append({"country": code, "year": day.year, "date": day.isoformat(), "name": name})
 *   print(json.dumps(out))
 *   EOF
 *
 * Then:
 *
 *   npm run catalogue:import -- --from=/tmp/holidays.json
 *
 * The output is committed exactly like a live import: `catalogue/generated.json`,
 * `src/content/catalogue.generated.ts` and the country names beside it. Nothing
 * here runs in CI or at runtime — a dataset that changes under a build is not a
 * dataset a person can review.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { groupHolidays, type ImportSource, type Normalised } from '../src/catalogue/nager.ts';
import type { Observance } from '../src/domain/observance.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const SNAPSHOT = join(root, 'catalogue', 'generated.json');
const MODULE = join(root, 'src', 'content', 'catalogue.generated.ts');
const MODULE_COUNTRIES = join(root, 'src', 'content', 'catalogue.countries.ts');

const RETRIEVED_AT = '2026-12-10';

const PYTHON_HOLIDAYS: ImportSource = {
  name: (country) => `python-holidays — ${country}`,
  type: 'Library — dates computed from official rules',
  // The repository itself, at the version's tree: a person can open it and read
  // the module for that country. Not a link to a rendered API, because there is
  // no API — saying otherwise would be the kind of small lie this catalogue exists
  // to avoid.
  url: () => 'https://github.com/vacanza/holidays/tree/stable/holidays/countries',
  // Short on purpose: the long version was 180 characters repeated 1,000 times,
  // which is 180 KB of the bundle saying the same sentence. The source array
  // carries the detail and the record page links to it.
  provenance: 'Imported from python-holidays (MIT), not yet read by a person.',
};

type Input = { country: string; year: number; date: string; name: string }[];

/**
 * Codes the library ships that are not the code the catalogue is keyed by.
 *
 * `python-holidays` carries `UK` alongside `GB`: the same country, twice. Import
 * both and the United Kingdom appears as two records on 25 December, and the
 * coverage panel counts a country twice in a list it is not in. The alias is
 * folded here and the duplicate dates are dropped below.
 */
const ALIASES: Record<string, string> = { UK: 'GB' };

/** English country names, from ICU — no dependency, and it is the same data a phone has. */
function countryName(code: string): string | null {
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code);
    if (!name || name === code) return null;
    return name;
  } catch {
    return null;
  }
}

function renderModule(records: Observance[], retrievedAt: string): string {
  const body = records.map((record) => `  ${JSON.stringify(record)},`).join('\n');
  return `/**
 * GENERATED FILE — do not edit.
 *
 * Written by \`npm run catalogue:import\` from python-holidays (MIT) on ${retrievedAt}.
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
`;
}

function renderCountries(countries: { code: string; name: string }[]): string {
  return `/**
 * GENERATED FILE — do not edit.
 *
 * Country names for imported records, from ICU through \`Intl.DisplayNames\`.
 * Curated names in \`catalogue.ts\` win over these, and a code with no name here
 * still renders as the code rather than as a blank.
 */
import type { Country } from '../domain/observance';

export const IMPORTED_COUNTRIES = [
${countries.map((item) => `  { code: ${JSON.stringify(item.code)}, name: ${JSON.stringify(item.name)} },`).join('\n')}
] as Country[];
`;
}

const fromArg = process.argv.find((argument) => argument.startsWith('--from='));
if (!fromArg) {
  console.error('usage: npm run catalogue:import -- --from=/tmp/holidays.json');
  process.exit(1);
}

const inputPath = resolve(fromArg.slice('--from='.length));
if (!existsSync(inputPath)) {
  console.error(`no such file: ${inputPath}`);
  process.exit(1);
}

const input = JSON.parse(readFileSync(inputPath, 'utf8')) as Input;

/**
 * Only real countries.
 *
 * The library also ships sub-national and non-ISO tables; a code ICU cannot name
 * is not a country a person can live in, and guessing a name for it would put a
 * wrong label in front of a user.
 */
const named = new Map<string, string>();
for (const entry of input) {
  if (!named.has(entry.country)) {
    const name = countryName(entry.country);
    if (name) named.set(entry.country, name);
  }
}

const seen = new Set<string>();
const entries: Normalised[] = [];
for (const entry of input) {
  const country = ALIASES[entry.country] ?? entry.country;
  if (!named.has(country)) continue;
  // Folding an alias can produce the same date twice (GB and UK both name
  // Christmas Day); one record is the fact, two is a bug that doubles a day.
  const key = `${country}|${entry.date}|${entry.name}`;
  if (seen.has(key)) continue;
  seen.add(key);
  entries.push({
    country,
    year: entry.year,
    date: entry.date,
    name: entry.name,
    localName: entry.name,
    kind: 'public-holiday' as const,
  });
}

const { records, skipped } = groupHolidays(entries, RETRIEVED_AT, PYTHON_HOLIDAYS);

const usedCountries = [...new Set(records.flatMap((record) => record.countries))].sort();
const countries = usedCountries
  .map((code) => ({ code, name: named.get(code) ?? code }))
  .filter((entry) => entry.name !== entry.code);

mkdirSync(dirname(SNAPSHOT), { recursive: true });
writeFileSync(
  SNAPSHOT,
  `${JSON.stringify(
    {
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      years: [...new Set(input.map((entry) => entry.year))].sort(),
      countries: [...named.keys()].sort(),
      sources: [
        {
          name: 'python-holidays',
          url: 'https://github.com/vacanza/holidays',
          licence: 'MIT',
          retrievedAt: RETRIEVED_AT,
          note: 'Dates computed from official national rules, in code.',
        },
      ],
      records,
      skipped,
    },
    null,
    2,
  )}\n`,
);

writeFileSync(MODULE, renderModule(records, RETRIEVED_AT));
writeFileSync(MODULE_COUNTRIES, renderCountries(countries));

const folded = input.filter((entry) => ALIASES[entry.country] !== undefined).length;
console.log(
  [
    `catalogue:import — ${records.length} records over ${usedCountries.length} countries`,
    `  entries read: ${entries.length} of ${input.length} (${folded} alias codes folded, ${input.length - entries.length - folded} duplicates or unnameable)`,
    `  no yearly rule: ${skipped.length} (lunar dates, one-off events)`,
    '  every record is provisional; run `npm run coverage` for the new shape',
  ].join('\n'),
);
