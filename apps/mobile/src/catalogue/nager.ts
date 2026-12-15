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
import type { Observance, DateRule } from '../domain/observance.ts';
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

/**
 * Countries, in a sentence a person can read.
 *
 * A record can cover 200 countries; naming every one of them turns a one-line
 * description into an essay, and the description is rendered under a title in a
 * list. Five and a count is the same fact, in a size that fits.
 */
export function listCountries(countries: readonly string[]): string {
  if (countries.length <= 6) return countries.join(', ');
  return `${countries.slice(0, 5).join(', ')} and ${countries.length - 5} more`;
}

function dedupeByUrl<T extends { url: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

export function groupHolidays(
  entries: Normalised[],
  retrievedAt: string,
  source: ImportSource = NAGER_SOURCE,
): GroupResult {
  const publishable = entries.filter((entry) => entry.kind !== 'skipped');

  /**
   * Infer the rule **per country**, then merge the countries that agree.
   *
   * Grouping by name first was wrong in a way that cost twelve countries their
   * whole catalogue: "New Year's Day" is 1 January in Switzerland and 11
   * September in Ethiopia, so one outlier made the rule unattestable and the
   * entire group — 200 countries — was skipped. The same happens to "New Year"
   * in Islamic-calendar states, "Independence Day" everywhere, and any name two
   * cultures happen to share.
   *
   * Per country, every group is coherent; then two countries that share a name
   * *and* a rule become one record, which is the behaviour the tests describe.
   */
  const byCountry = new Map<string, Normalised[]>();
  for (const entry of publishable) {
    const key = `${entry.country}|${entry.name.toLowerCase()}`;
    const bucket = byCountry.get(key);
    if (bucket) bucket.push(entry);
    else byCountry.set(key, [entry]);
  }

  const skipped: { name: string; reason: string }[] = [];
  const skippedSeen = new Set<string>();
  const groups = new Map<string, { rule: DateRule; entries: Normalised[] }>();

  for (const [, group] of byCountry) {
    const dated: DatedYear[] = group.map((entry) => ({ year: entry.year, date: entry.date }));
    const rule = inferRule(dated);
    if (!rule) {
      const name = group[0]?.name ?? '';
      if (!skippedSeen.has(`${name}|${group[0]?.country}`)) {
        skippedSeen.add(`${name}|${group[0]?.country}`);
        const years = new Set(dated.map((d) => d.year)).size;
        skipped.push({
          name,
          // One line per name, not per country: 200 copies of "no yearly rule"
          // is not a report, it is noise.
          reason: years < 2 ? 'seen in one year only' : 'no yearly rule fits the dates',
        });
      }
      continue;
    }

    const name = group[0]?.name ?? '';
    // Group on the slug, not the spelling: "National Heroes' Day" and "National
    // Heroes Day" are one id once slugged, and two records cannot share an id.
    const key = `${slug(name)}|${ruleKey(rule)}`;
    const existing = groups.get(key);
    if (existing) existing.entries.push(...group);
    else groups.set(key, { rule, entries: [...group] });
  }

  const records: Observance[] = [];

  for (const { rule, entries: group } of groups.values()) {
    const name = group[0]?.name ?? '';
    const key = name.toLowerCase();
    const countries = [...new Set(group.map((entry) => entry.country))].sort();
    const localNames = [...new Set(group.map((entry) => entry.localName))].filter(
      (local) => local.toLowerCase() !== key,
    );
    const category = group.some((entry) => entry.kind === 'public-holiday')
      ? ('public-holiday' as const)
      : ('commemoration' as const);

    records.push({
      id: `gen-${slug(name)}-${ruleKey(rule)}`,
      name,
      category,
      scope: 'national',
      countries,
      dateRule: rule,
      dateRuleText: describeRule(rule),
      description: `A ${category === 'public-holiday' ? 'public holiday' : 'commemoration'} in ${listCountries(countries)}. ${source.provenance}`,
      review: 'provisional',
      // One entry per *distinct* URL. Nager publishes a page per country, so three
      // countries means three links; a library publishes one page for all of them,
      // and writing it out three times is 400 bytes of duplicated string per
      // record across a thousand records.
      sources: dedupeByUrl(
        countries.slice(0, 3).map((country) => ({
          name: source.name(country),
          type: source.type,
          url: source.url(country, group[0]?.year ?? 0),
          reviewed: retrievedAt,
        })),
      ),
      aliases: localNames.map((local) => local.toLowerCase()).slice(0, 6),
    });
  }

  // Dedupe skipped by name: the same holiday is unattestable in many countries
  // and that is one fact, not two hundred.
  const uniqueSkipped: { name: string; reason: string }[] = [];
  const seenNames = new Set<string>();
  for (const item of skipped) {
    if (seenNames.has(item.name)) continue;
    seenNames.add(item.name);
    uniqueSkipped.push(item);
  }

  records.sort((a, b) => a.id.localeCompare(b.id));
  return { records, skipped: uniqueSkipped };
}
