/**
 * The Nager.Date adapter: a payload of dates in, `Observance` records out.
 *
 * Nager.Date (<https://date.nager.at>, MIT) publishes public holidays per
 * country per year as JSON. It is the primary import because its licence asks
 * nothing of the app: no attribution on screen, no share-alike on the derived
 * dataset. `date-holidays` was the alternative and is CC-BY-SA, which attaches
 * to what we build from it — a question a free app need not answer.
 *
 * Two jobs, and they are separate so they can be tested separately:
 *
 *   `normalise` — validate. Anything that is not the shape we expect is
 *   rejected with a reason, never coerced. A payload we do not understand is a
 *   payload we do not publish.
 *
 *   `groupHolidays` — turn dated observations into yearly rules, across
 *   countries, so "Christmas Day" is one record observed in nine places rather
 *   than nine records that will drift apart.
 */
import type { Observance } from '../domain/observance.ts';
import { describeRule, inferRule, ruleKey, type DatedYear } from './rules.ts';

export type NagerKind = 'public-holiday' | 'commemoration' | 'skipped';

export type Normalised = {
  country: string;
  year: number;
  date: string;
  name: string;
  localName: string;
  kind: NagerKind;
};

export type NormalisedPayload = {
  entries: Normalised[];
  rejected: string[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Nager's `types` array → what the app's model can say about a day. */
function kindFor(types: string[]): NagerKind {
  const set = new Set(types);
  if (set.has('Public') || set.has('Bank') || set.has('Authorities')) return 'public-holiday';
  if (set.has('Observance')) return 'commemoration';
  // 'School', 'Optional' and anything added later: real, but not a day this
  // product would remind somebody about, so it is counted rather than published.
  return 'skipped';
}

/** Every entry, or the reason it was refused. */
export function normalise(payload: unknown, country: string, year: number): NormalisedPayload {
  if (!Array.isArray(payload)) {
    return { entries: [], rejected: [`${country} ${year}: payload is not an array`] };
  }
  const entries: Normalised[] = [];
  const rejected: string[] = [];
  for (const [index, raw] of payload.entries()) {
    if (typeof raw !== 'object' || raw === null) {
      rejected.push(`${country} ${year} [${index}]: not an object`);
      continue;
    }
    const item = raw as Record<string, unknown>;
    const date = item['date'];
    const name = item['name'];
    if (typeof date !== 'string' || !DATE.test(date)) {
      rejected.push(`${country} ${year} [${index}]: date ${JSON.stringify(date)} is not YYYY-MM-DD`);
      continue;
    }
    if (typeof name !== 'string' || name.trim().length === 0) {
      rejected.push(`${country} ${year} [${index}]: no name`);
      continue;
    }
    const types = Array.isArray(item['types'])
      ? item['types'].filter((t): t is string => typeof t === 'string')
      : ['Public'];
    const localName = typeof item['localName'] === 'string' ? item['localName'] : name;
    entries.push({
      country: country.toUpperCase(),
      year,
      date,
      name: name.trim(),
      localName: localName.trim(),
      kind: kindFor(types),
    });
  }
  return { entries, rejected };
}

const slug = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

export type GroupResult = {
  records: Observance[];
  skipped: { name: string; reason: string }[];
};

/**
 * Group across countries and years into rules.
 *
 * Grouping key is the English name, because that is the only field Nager keeps
 * consistent across countries — `localName` is the translation, and merging on
 * it would produce "Neujahr" and "New Year's Day" as two holidays.
 */
/**
 * Where an import came from, so a record never attributes itself to the wrong
 * dataset. The default is the API this pipeline was written for; the offline
 * importer passes the library it actually read (`python-holidays`, MIT) when the
 * network is not available.
 */
export type ImportSource = {
  name: (country: string) => string;
  type: string;
  url: (country: string, year: number) => string;
  /** One sentence, used in the record's description. */
  provenance: string;
};

export const NAGER_SOURCE: ImportSource = {
  name: (country) => `Nager.Date — ${country} public holidays`,
  type: 'Secondary — aggregated from official sources',
  url: (country, year) => `https://date.nager.at/api/v3/PublicHolidays/${year}/${country}`,
  provenance:
    'Imported by machine from the Nager.Date dataset, which aggregates official sources; ' +
    'no person has read the government gazette for this entry yet.',
};

export function groupHolidays(
  entries: Normalised[],
  retrievedAt: string,
  source: ImportSource = NAGER_SOURCE,
): GroupResult {
  const publishable = entries.filter((entry) => entry.kind !== 'skipped');

  const groups = new Map<string, Normalised[]>();
  for (const entry of publishable) {
    const key = entry.name.toLowerCase();
    const bucket = groups.get(key);
    if (bucket) bucket.push(entry);
    else groups.set(key, [entry]);
  }

  const records: Observance[] = [];
  const skipped: { name: string; reason: string }[] = [];

  for (const [key, group] of groups) {
    const dated: DatedYear[] = group.map((entry) => ({ year: entry.year, date: entry.date }));
    const rule = inferRule(dated);
    if (!rule) {
      const years = new Set(dated.map((d) => d.year)).size;
      skipped.push({
        name: group[0]?.name ?? key,
        reason: years < 2 ? 'seen in one year only' : 'no yearly rule fits the dates',
      });
      continue;
    }

    const countries = [...new Set(group.map((entry) => entry.country))].sort();
    const localNames = [...new Set(group.map((entry) => entry.localName))].filter(
      (local) => local.toLowerCase() !== key,
    );
    const category = group.some((entry) => entry.kind === 'public-holiday')
      ? ('public-holiday' as const)
      : ('commemoration' as const);
    const name = group[0]?.name ?? key;

    records.push({
      id: `gen-${slug(name)}-${ruleKey(rule)}`,
      name,
      category,
      scope: 'national',
      countries,
      dateRule: rule,
      dateRuleText: describeRule(rule),
      description: `A ${category === 'public-holiday' ? 'public holiday' : 'commemoration'} in ${countries.join(', ')}. ${source.provenance}`,
      review: 'provisional',
      sources: countries.slice(0, 3).map((country) => ({
        name: source.name(country),
        type: source.type,
        url: source.url(country, group[0]?.year ?? 0),
        reviewed: retrievedAt,
      })),
      aliases: localNames.map((local) => local.toLowerCase()).slice(0, 6),
    });
  }

  records.sort((a, b) => a.id.localeCompare(b.id));
  return { records, skipped };
}
