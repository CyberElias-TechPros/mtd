/**
 * Public observances: the record, the date rules, search, and coverage.
 *
 * Two things here are worth more than they look:
 *
 *  1. **Date rules are structured, not prose.** "Fourth Thursday of November"
 *     and "Easter minus 21 days" are computed, so they stay right in 2027 and
 *     2033. A date stored as `month: 11, day: 27` would be wrong every year but
 *     one.
 *  2. **A rule we cannot compute says so.** Islamic, Hebrew, and Hindu
 *     calendars need tables or sighting data; until that exists, the record
 *     reports `unsupportedRule` instead of inventing a date. A guessed date in a
 *     calendar is worse than a stated gap.
 *
 * Pure and self-contained at runtime apart from the date primitives, so the
 * whole of it is covered by `node --test`.
 */
import {
  addDays,
  compareISO,
  daysBetween,
  daysInMonth,
  parseISO,
  toISO,
  type ISODate,
} from './occurrence.ts';
import { ISO_3166_1_CODES, ISO_3166_1_COUNT } from '../content/iso.ts';

export type ObservanceCategory = 'public-holiday' | 'religious' | 'awareness' | 'cultural' | 'commemoration';

export type ObservanceScope = 'international' | 'national' | 'regional';

export type DateRule =
  /** A fixed month and day, e.g. 10 December. */
  | { kind: 'fixed'; month: number; day: number }
  /** A weekday position, e.g. fourth Thursday of November. `nth: -1` means last. */
  | { kind: 'nth-weekday'; month: number; weekday: number; nth: number }
  /** Days from Easter, e.g. Good Friday is -2, Mothering Sunday -21. */
  | { kind: 'easter-offset'; days: number; computus: 'western' | 'orthodox' }
  /** A calendar we do not compute yet. Reported, never guessed. */
  | { kind: 'lunar'; calendar: 'islamic' | 'hebrew' | 'hindu' | 'ethiopian' | 'chinese' };

export type Source = {
  name: string;
  type: string;
  /** Required, not optional: a record whose source cannot be opened is a rumour. */
  url: string;
  /** When an editor last checked the source. */
  reviewed: ISODate;
};

export type Observance = {
  id: string;
  name: string;
  category: ObservanceCategory;
  scope: ObservanceScope;
  /** ISO 3166-1 alpha-2 codes. Empty with `international` scope. */
  countries: string[];
  dateRule: DateRule;
  /** How the date is decided, in words a user can check. */
  dateRuleText: string;
  description: string;
  review: 'reviewed' | 'provisional';
  sources: Source[];
  /** Free-text search aids: local names, spellings, related words. */
  aliases?: string[];
};

export type Country = { code: string; name: string };

/* ------------------------------------------------------------------ */
/* Date rules                                                          */
/* ------------------------------------------------------------------ */

/** Anonymous Gregorian computus. Returns the western Easter Sunday. */
export function westernEaster(year: number): ISODate {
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
  return toISO(year, month, day);
}

/**
 * Orthodox Easter, expressed in the Gregorian calendar.
 *
 * The Julian computus (Meeus) gives a *Julian* date, which is then shifted by
 * the current 13-day Julian–Gregorian offset. Using the western computus plus 13
 * days would be wrong: the two computus methods differ in the lunar correction,
 * not only in the calendar.
 *
 * Checked against published dates: 2024-05-05, 2025-04-20, 2026-04-12,
 * 2027-05-02. The offset returns to 12 days in 2100.
 */
export function orthodoxEaster(year: number): ISODate {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return addDays(toISO(year, month, day), 13);
}

export function easterFor(year: number, computus: 'western' | 'orthodox'): ISODate {
  return computus === 'orthodox' ? orthodoxEaster(year) : westernEaster(year);
}

/** The date a rule occupies in a given year, or `null` when it cannot be computed. */
export function occurrenceInYear(rule: DateRule, year: number): ISODate | null {
  switch (rule.kind) {
    case 'fixed': {
      if (rule.month < 1 || rule.month > 12) return null;
      const day = Math.min(rule.day, daysInMonth(year, rule.month));
      return toISO(year, rule.month, day);
    }

    case 'nth-weekday': {
      if (rule.month < 1 || rule.month > 12) return null;
      const firstWeekday = new Date(Date.UTC(year, rule.month - 1, 1)).getUTCDay();
      if (rule.nth > 0) {
        const offset = (rule.weekday - firstWeekday + 7) % 7;
        const day = 1 + offset + (rule.nth - 1) * 7;
        if (day > daysInMonth(year, rule.month)) return null;
        return toISO(year, rule.month, day);
      }
      if (rule.nth === -1) {
        const lastDay = daysInMonth(year, rule.month);
        const lastWeekday = new Date(Date.UTC(year, rule.month - 1, lastDay)).getUTCDay();
        const back = (lastWeekday - rule.weekday + 7) % 7;
        return toISO(year, rule.month, lastDay - back);
      }
      return null;
    }

    case 'easter-offset':
      return addDays(easterFor(year, rule.computus), rule.days);

    case 'lunar':
      // Deliberate: no computed date is better than a wrong one.
      return null;
  }
}

/** Why a date cannot be shown, when it cannot. */
export function unsupportedReason(rule: DateRule): string | null {
  if (rule.kind !== 'lunar') return null;
  const calendars: Record<Extract<DateRule, { kind: 'lunar' }>['calendar'], string> = {
    islamic: 'Islamic (Hijri)',
    hebrew: 'Hebrew',
    hindu: 'Hindu (lunisolar)',
    ethiopian: 'Ethiopian',
    chinese: 'Chinese (lunisolar)',
  };
  return `${calendars[rule.calendar]} calendar dates depend on observation or local tables, which this build does not carry yet.`;
}

/** Next occurrence on or after `from`, plus the latest year searched. */
export function nextOccurrenceOf(rule: DateRule, from: ISODate): ISODate | null {
  const start = parseISO(from);
  if (!start) return null;
  for (let year = start.year; year <= start.year + 8; year += 1) {
    const candidate = occurrenceInYear(rule, year);
    if (candidate && compareISO(candidate, from) >= 0) return candidate;
  }
  return null;
}

export type ObservanceOccurrence = {
  observance: Observance;
  date: ISODate;
  daysAway: number;
};

/** Every occurrence in the window, soonest first. Uncomputable rules are omitted. */
export function upcomingObservances(
  observances: Observance[],
  { from, horizonDays = 365 }: { from: ISODate; horizonDays?: number },
): ObservanceOccurrence[] {
  const until = addDays(from, horizonDays);
  const found: ObservanceOccurrence[] = [];

  for (const observance of observances) {
    const first = nextOccurrenceOf(observance.dateRule, from);
    if (!first || compareISO(first, until) > 0) continue;
    found.push({ observance, date: first, daysAway: daysBetween(from, first) });
  }

  return found.sort(
    (a, b) =>
      compareISO(a.date, b.date) ||
      // On the same day, the record a person read comes before one a machine
      // imported. With 235 countries in the catalogue, "1 May" is no longer one
      // entry — and the curated one is the one an editor stands behind.
      reviewedFirst(a.observance, b.observance) ||
      a.observance.name.localeCompare(b.observance.name),
  );
}

/** `reviewed` before `provisional`; 0 when they are the same, so sorting moves on. */
function reviewedFirst(a: Observance, b: Observance): number {
  if (a.review === b.review) return 0;
  return a.review === 'reviewed' ? -1 : 1;
}

/** Observances that fall on a given calendar day. */
export function observancesOnDate(observances: Observance[], iso: ISODate): Observance[] {
  return observances.filter(
    (observance) => occurrenceInYear(observance.dateRule, Number(iso.slice(0, 4))) === iso,
  );
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

const CATEGORY_LABELS: Record<ObservanceCategory, string> = {
  'public-holiday': 'Public holiday',
  religious: 'Religious',
  awareness: 'Awareness',
  cultural: 'Cultural',
  commemoration: 'Commemoration',
};

export function categoryLabel(category: ObservanceCategory): string {
  return CATEGORY_LABELS[category];
}

/** Lowercase, strip accents and punctuation, so "día" and "dia" both match. */
export function normalise(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SearchFilters = {
  categories?: ObservanceCategory[];
  country?: string;
};

/** One record, with every field normalised once instead of on every keystroke. */
export type SearchEntry = {
  observance: Observance;
  name: string;
  country: string;
  category: string;
  aliases: string;
  description: string;
  rule: string;
};

/**
 * Builds the index. Call it when the catalogue changes, not when the query does:
 * normalising hundreds of records on every keypress is the difference between a search
 * that feels local and one that feels like a request.
 */
export function buildSearchIndex(
  observances: Observance[],
  countryNames: Record<string, string> = {},
): SearchEntry[] {
  return observances.map((observance) => ({
    observance,
    name: normalise(observance.name),
    country: normalise(observance.countries.map((code) => countryNames[code] ?? code).join(' ')),
    category: normalise(categoryLabel(observance.category)),
    aliases: normalise((observance.aliases ?? []).join(' ')),
    description: normalise(observance.description),
    rule: normalise(observance.dateRuleText),
  }));
}

/**
 * Ranked search over a prebuilt index. Every term must match somewhere, and the
 * ranking puts a name match above a description match — searching "christ"
 * should return Christmas before a commemoration that mentions Christians in its
 * text.
 */
export function searchIndex(
  index: SearchEntry[],
  query: string,
  { categories, country }: SearchFilters = {},
): Observance[] {
  const terms = normalise(query).split(' ').filter(Boolean);

  const scored = index
    .filter((entry) => {
      if (categories && categories.length > 0 && !categories.includes(entry.observance.category)) {
        return false;
      }
      if (country && !entry.observance.countries.includes(country)) return false;
      return true;
    })
    .map((entry) => {
      let score = 0;
      for (const term of terms) {
        let termScore = 0;
        if (entry.name === term) termScore = 100;
        else if (entry.name.startsWith(term)) termScore = 80;
        else if (entry.name.includes(term)) termScore = 60;
        else if (entry.aliases.includes(term)) termScore = 45;
        else if (entry.country.includes(term)) termScore = 40;
        else if (entry.category.includes(term)) termScore = 30;
        else if (entry.rule.includes(term)) termScore = 20;
        else if (entry.description.includes(term)) termScore = 10;

        if (termScore === 0) return { observance: entry.observance, score: 0 }; // one unmatched term fails the record
        score += termScore;
      }

      return { observance: entry.observance, score };
    })
    .filter((entry) => terms.length === 0 || entry.score > 0);

  return scored
    .sort((a, b) => b.score - a.score || a.observance.name.localeCompare(b.observance.name))
    .map((entry) => entry.observance);
}

/** Convenience wrapper for one-off searches: builds the index, then queries it. */
export function searchObservances(
  observances: Observance[],
  query: string,
  filters: SearchFilters = {},
  countryNames: Record<string, string> = {},
): Observance[] {
  return searchIndex(buildSearchIndex(observances, countryNames), query, filters);
}

/* ------------------------------------------------------------------ */
/* Coverage                                                            */
/* ------------------------------------------------------------------ */

export type CoverageStats = {
  total: number;
  reviewed: number;
  provisional: number;
  /** Observances that apply everywhere rather than in named countries. */
  international: number;
  /** Records whose date this build cannot compute. */
  unsupportedRules: number;
  byCategory: { category: ObservanceCategory; label: string; count: number }[];
  byCountry: { code: string; name: string; count: number }[];
  countriesCovered: number;
  /** Countries this build ships metadata for. Not "the countries of the world". */
  countriesKnown: number;
  /**
   * The ISO 3166-1 assigned code list's length — the key space, not a count of
   * sovereign states. It is what lets the product say "243 of 249" instead of the
   * flattering "20 of 20", and it is data (`content/iso`), not a constant.
   */
  countriesInWorld: number;
  /** Codes a record names that ISO has not assigned (XK, and any typo). */
  countriesOutsideIso: string[];
  /** Covered countries as a share of that larger number, 0–1. */
  shareOfWorld: number;
  /** Shipped countries with no records of their own — the honest list, not a footnote. */
  countriesMissing: { code: string; name: string }[];
};

/**
 * Coverage is a first-class number, not a disclaimer. A product that claims to
 * track "global observances" has to show how global it actually is, including
 * the countries it has nothing for.
 *
 * Country coverage counts **national and regional** records only. An
 * international day recognised in twenty countries is not coverage of those
 * twenty countries — it is one global record. Blurring the two would let a
 * catalogue of UN days claim to cover Japan.
 */
/** 193 UN member states plus the two permanent observers. */
/**
 * The denominator: the ISO 3166-1 assigned code list, from `content/iso`.
 *
 * It was 195 — the number of *sovereign states* the UN recognises — which made
 * the coverage percentage flattering and wrong, and it disagreed with the scripts,
 * which used 249. Both were literals typed into the source. Neither could be
 * checked, and a country like Puerto Rico or Hong Kong could hold records and
 * never count. The list is now data (`catalogue/iso-3166-1.json`, generated by
 * `npm run iso:list`) and this is its length.
 */
export const COUNTRIES_IN_WORLD = ISO_3166_1_COUNT;

export function coverageStats(observances: Observance[], countries: Country[]): CoverageStats {
  const national = observances.filter((observance) => observance.scope !== 'international');
  const counts = new Map<string, number>();
  for (const observance of national) {
    for (const code of observance.countries) {
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }

  /**
   * Only ISO codes count towards the fraction.
   *
   * A record naming a code outside the list — Kosovo (`XK`) is the real case —
   * is still a record, still shown, still counted in `total`, but it cannot be
   * part of a fraction whose denominator is a list it is not in. It is reported
   * instead, so a typo in a country code shows up as a line rather than as a
   * percentage that quietly rounds to the same thing.
   */
  const iso = new Set<string>(ISO_3166_1_CODES);
  const byCountry = [...counts.entries()]
    .filter(([code]) => iso.has(code))
    .map(([code, count]) => ({ code, name: countries.find((c) => c.code === code)?.name ?? code, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const countriesOutsideIso = [...counts.keys()].filter((code) => !iso.has(code)).sort();

  const categories: ObservanceCategory[] = [
    'public-holiday',
    'religious',
    'awareness',
    'cultural',
    'commemoration',
  ];

  return {
    total: observances.length,
    reviewed: observances.filter((o) => o.review === 'reviewed').length,
    provisional: observances.filter((o) => o.review === 'provisional').length,
    international: observances.filter((o) => o.scope === 'international').length,
    unsupportedRules: observances.filter(
      (o) => occurrenceInYear(o.dateRule, new Date().getUTCFullYear()) === null,
    ).length,
    byCategory: categories
      .map((category) => ({
        category,
        label: categoryLabel(category),
        count: observances.filter((o) => o.category === category).length,
      }))
      .filter((entry) => entry.count > 0),
    byCountry,
    countriesCovered: byCountry.length,
    countriesKnown: countries.length,
    countriesInWorld: COUNTRIES_IN_WORLD,
    countriesOutsideIso,
    shareOfWorld: byCountry.length / COUNTRIES_IN_WORLD,
    countriesMissing: countries
      .filter((country) => !counts.has(country.code))
      .map(({ code, name }) => ({ code, name })),
  };
}
