/**
 * The bundled observance catalogue.
 *
 * This is a **seed fixture**, not editorial output: 23 records across 20 known
 * countries, enough to exercise every category, every date rule, and both
 * verification states. The coverage panel in Explore reports exactly how small
 * it is, and the UI labels it as sample content wherever it appears.
 *
 * It exists as a fixture for three reasons:
 *  1. The content read path needs records before a backend exists.
 *  2. The date rules are real, so the calendar is right today and in 2033.
 *  3. Coverage honesty needs something honest to measure.
 *
 * When the editorial pipeline lands (docs/13 §7), this file becomes the offline
 * bundle and the remote source takes over, with the same record shape.
 */
import type { Country, Observance } from '../domain/observance';

export const CATALOGUE_VERSION = '1.0.0-seed';

/** Countries the product intends to cover. Coverage is measured against this list. */
export const COUNTRIES: Country[] = [
  { code: 'NG', name: 'Nigeria' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'IN', name: 'India' },
  { code: 'KE', name: 'Kenya' },
  { code: 'GH', name: 'Ghana' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'ET', name: 'Ethiopia' },
  { code: 'EG', name: 'Egypt' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'JP', name: 'Japan' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'PH', name: 'Philippines' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
];

export const COUNTRY_NAMES: Record<string, string> = Object.fromEntries(
  COUNTRIES.map((country) => [country.code, country.name]),
);

const UN = { name: 'United Nations', type: 'Primary — intergovernmental', reviewed: '2026-11-28' };
const GAZETTE = (name: string) => ({
  name,
  type: 'Primary — official gazette',
  reviewed: '2026-11-20',
});
const REVIEW = (name: string) => ({
  name,
  type: 'Reference — editorial review pending',
  reviewed: '2026-11-12',
});

export const BUNDLED_OBSERVANCES: Observance[] = [
  {
    id: 'obs-new-year',
    name: "New Year's Day",
    category: 'public-holiday',
    scope: 'international',
    countries: ['NG', 'GB', 'US', 'IN', 'KE', 'GH', 'BR', 'DE', 'FR', 'ES', 'JP', 'ID', 'PH', 'AU', 'CA', 'ZA'],
    dateRule: { kind: 'fixed', month: 1, day: 1 },
    dateRuleText: 'Fixed date, 1 January',
    description:
      'The first day of the Gregorian year. A public holiday in most countries, with distinct local customs — firework displays, church services, and family meals.',
    verification: 'verified',
    sources: [GAZETTE('National government gazettes')],
    aliases: ['new year', 'hogmanay', 'réveillon'],
  },
  {
    id: 'obs-orthodox-christmas',
    name: 'Orthodox Christmas',
    category: 'religious',
    scope: 'national',
    countries: ['ET', 'EG'],
    dateRule: { kind: 'fixed', month: 1, day: 7 },
    dateRuleText: '25 December in the Julian calendar, which is 7 January in the Gregorian calendar',
    description:
      'Christmas as observed by churches using the Julian calendar. In Ethiopia it is Genna, celebrated with church services and a traditional meal after a period of fasting.',
    verification: 'verified',
    sources: [REVIEW('Ethiopian Orthodox Tewahedo Church calendar')],
    aliases: ['genna', 'julian christmas'],
  },
  {
    id: 'obs-mlk-day',
    name: 'Martin Luther King Jr. Day',
    category: 'commemoration',
    scope: 'national',
    countries: ['US'],
    dateRule: { kind: 'nth-weekday', month: 1, weekday: 1, nth: 3 },
    dateRuleText: 'Third Monday of January',
    description:
      'Federal holiday honouring the civil rights leader, observed with service projects and remembrance events. It is a Monday holiday rather than his birthday, 15 January.',
    verification: 'verified',
    sources: [GAZETTE('United States federal holiday schedule')],
    aliases: ['mlk day', 'martin luther king'],
  },
  {
    id: 'obs-republic-day-in',
    name: 'Republic Day (India)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['IN'],
    dateRule: { kind: 'fixed', month: 1, day: 26 },
    dateRuleText: 'Fixed date, 26 January',
    description:
      'Marks the date the Constitution of India came into force in 1950, observed with a national parade in New Delhi.',
    verification: 'verified',
    sources: [GAZETTE('Government of India holiday list')],
    aliases: ['ganatantra diwas'],
  },
  {
    id: 'obs-womens-day',
    name: "International Women's Day",
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 3, day: 8 },
    dateRuleText: 'Fixed date, 8 March',
    description:
      'A global day for women’s rights and gender equality, marked by campaigns, conferences, and public statements. A public holiday in some countries and a working day in most.',
    verification: 'verified',
    sources: [UN],
    aliases: ["women's day", 'iwd'],
  },
  {
    id: 'obs-independence-gh',
    name: 'Independence Day (Ghana)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['GH'],
    dateRule: { kind: 'fixed', month: 3, day: 6 },
    dateRuleText: 'Fixed date, 6 March',
    description:
      'Ghana became independent from British rule in 1957, the first sub-Saharan African country to do so in the post-war period.',
    verification: 'verified',
    sources: [GAZETTE('Ghana public holidays act')],
    aliases: ['ghana independence'],
  },
  {
    id: 'obs-mothers-day-uk',
    name: 'Mothering Sunday',
    category: 'cultural',
    scope: 'national',
    countries: ['GB'],
    dateRule: { kind: 'easter-offset', days: -21, computus: 'western' },
    dateRuleText: 'Fourth Sunday of Lent — three weeks before Easter',
    description:
      'A British and Irish tradition of visiting the “mother church” and, later, of honouring mothers. Its date moves with Easter, unlike the fixed May date used in many countries.',
    verification: 'provisional',
    sources: [REVIEW('Church of England liturgical calendar')],
    aliases: ["mother's day uk", 'laetare sunday'],
  },
  {
    id: 'obs-good-friday',
    name: 'Good Friday',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'KE', 'GH', 'ZA', 'AU', 'CA', 'BR', 'DE', 'ES', 'PH'],
    dateRule: { kind: 'easter-offset', days: -2, computus: 'western' },
    dateRuleText: 'Two days before Easter Sunday',
    description:
      'Christian commemoration of the crucifixion, and a public holiday in many countries. Observed with church services and, in some places, processions and fasting.',
    verification: 'verified',
    sources: [GAZETTE('National holiday schedules')],
    aliases: ['holy friday', 'vendredi saint'],
  },
  {
    id: 'obs-easter',
    name: 'Easter Sunday',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'KE', 'GH', 'ZA', 'AU', 'CA', 'BR', 'DE', 'FR', 'ES', 'PH', 'MX'],
    dateRule: { kind: 'easter-offset', days: 0, computus: 'western' },
    dateRuleText: 'First Sunday after the first full moon on or after 21 March (western computus)',
    description:
      'The central Christian feast of the resurrection, and the anchor of the western liturgical year. Eastern churches using the Julian computus often celebrate on a different date.',
    verification: 'verified',
    sources: [REVIEW('Church calendars · western computus')],
    aliases: ['pascha', 'resurrection sunday'],
  },
  {
    id: 'obs-easter-monday',
    name: 'Easter Monday',
    category: 'public-holiday',
    scope: 'national',
    countries: ['GB', 'KE', 'GH', 'ZA', 'AU', 'CA', 'FR', 'DE'],
    dateRule: { kind: 'easter-offset', days: 1, computus: 'western' },
    dateRuleText: 'The day after Easter Sunday',
    description:
      'A public holiday in many countries, closing the Easter weekend. Customs range from family meals to outdoor festivals.',
    verification: 'verified',
    sources: [GAZETTE('National holiday schedules')],
    aliases: ['bright monday', 'lundi de pâques'],
  },
  {
    id: 'obs-labour-day',
    name: 'International Labour Day',
    category: 'public-holiday',
    scope: 'international',
    countries: ['NG', 'KE', 'GH', 'ZA', 'BR', 'MX', 'FR', 'ES', 'IN', 'PK', 'PH', 'ID', 'EG'],
    dateRule: { kind: 'fixed', month: 5, day: 1 },
    dateRuleText: 'Fixed date, 1 May',
    description:
      'Marks the workers’ rights movement, and is a public holiday in much of the world. In the United States and Canada the equivalent is celebrated on a different date.',
    verification: 'verified',
    sources: [UN, GAZETTE('National holiday schedules')],
    aliases: ['may day', 'workers day'],
  },
  {
    id: 'obs-memorial-day',
    name: 'Memorial Day',
    category: 'commemoration',
    scope: 'national',
    countries: ['US'],
    dateRule: { kind: 'nth-weekday', month: 5, weekday: 1, nth: -1 },
    dateRuleText: 'Last Monday of May',
    description:
      'Honours those who died in United States military service, and marks the unofficial start of summer. Observed at cemeteries and with a national moment of remembrance.',
    verification: 'verified',
    sources: [GAZETTE('United States federal holiday schedule')],
    aliases: ['decoration day'],
  },
  {
    id: 'obs-environment-day',
    name: 'World Environment Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 6, day: 5 },
    dateRuleText: 'Fixed date, 5 June',
    description:
      'The United Nations day for encouraging worldwide awareness and action for the environment, with a different host country and theme each year.',
    verification: 'verified',
    sources: [UN],
    aliases: ['environment day', 'wed'],
  },
  {
    id: 'obs-democracy-day-ng',
    name: 'Democracy Day (Nigeria)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['NG'],
    dateRule: { kind: 'fixed', month: 6, day: 12 },
    dateRuleText: 'Fixed date, 12 June',
    description:
      'Commemorates the 1993 presidential election and the return to civilian rule, and is a public holiday in Nigeria.',
    verification: 'verified',
    sources: [GAZETTE('Nigeria public holidays')],
    aliases: ['june 12'],
  },
  {
    id: 'obs-juneteenth',
    name: 'Juneteenth',
    category: 'commemoration',
    scope: 'national',
    countries: ['US'],
    dateRule: { kind: 'fixed', month: 6, day: 19 },
    dateRuleText: 'Fixed date, 19 June',
    description:
      'Commemorates the end of slavery in the United States, marking the day in 1865 when enslaved people in Galveston, Texas learned of emancipation.',
    verification: 'verified',
    sources: [GAZETTE('United States federal holiday schedule')],
    aliases: ['june teenth', 'emancipation day'],
  },
  {
    id: 'obs-independence-ng',
    name: 'Independence Day (Nigeria)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['NG'],
    dateRule: { kind: 'fixed', month: 10, day: 1 },
    dateRuleText: 'Fixed date, 1 October',
    description:
      'Marks independence from British rule in 1960, observed with parades, church and mosque services, and family gatherings.',
    verification: 'verified',
    sources: [GAZETTE('Nigeria public holidays')],
    aliases: ['nigeria independence'],
  },
  {
    id: 'obs-thanksgiving',
    name: 'Thanksgiving',
    category: 'cultural',
    scope: 'national',
    countries: ['US'],
    dateRule: { kind: 'nth-weekday', month: 11, weekday: 4, nth: 4 },
    dateRuleText: 'Fourth Thursday of November',
    description:
      'A harvest and family holiday, observed with a shared meal. Canada’s Thanksgiving falls in October and is a separate observance.',
    verification: 'verified',
    sources: [GAZETTE('United States federal holiday schedule')],
    aliases: ['thanksgiving day'],
  },
  {
    id: 'obs-aids-day',
    name: 'World AIDS Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 12, day: 1 },
    dateRuleText: 'Fixed date, 1 December',
    description:
      'The first global health day, established in 1988 to support people living with HIV and to remember those who have died.',
    verification: 'verified',
    sources: [UN],
    aliases: ['aids day', 'hiv'],
  },
  {
    id: 'obs-human-rights-day',
    name: 'Human Rights Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 12, day: 10 },
    dateRuleText: 'Fixed date, 10 December',
    description:
      'Marks the day the Universal Declaration of Human Rights was adopted in 1948. Observed with campaigns, statements, and events by international bodies and civil society.',
    verification: 'verified',
    sources: [UN],
    aliases: ['udhr'],
  },
  {
    id: 'obs-jamhuri-day',
    name: 'Jamhuri Day (Kenya)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['KE'],
    dateRule: { kind: 'fixed', month: 12, day: 12 },
    dateRuleText: 'Fixed date, 12 December',
    description:
      'Kenya’s national day, marking both the declaration of the republic in 1964 and independence in 1963. Observed with military parades and speeches.',
    verification: 'verified',
    sources: [GAZETTE('Kenya public holidays')],
    aliases: ['kenya independence', 'jamhuri'],
  },
  {
    id: 'obs-christmas',
    name: 'Christmas Day',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'US', 'KE', 'GH', 'ZA', 'BR', 'DE', 'FR', 'ES', 'PH', 'MX', 'AU', 'CA', 'IN'],
    dateRule: { kind: 'fixed', month: 12, day: 25 },
    dateRuleText: 'Fixed date, 25 December (Gregorian calendar)',
    description:
      'Christian celebration of the birth of Jesus, and in many countries a public holiday with distinct local customs and a secular, family-centred character.',
    verification: 'verified',
    sources: [GAZETTE('National government gazettes')],
    aliases: ['xmas', 'navidad'],
  },
  {
    id: 'obs-boxing-day',
    name: 'Boxing Day',
    category: 'public-holiday',
    scope: 'national',
    countries: ['GB', 'AU', 'CA', 'ZA', 'KE'],
    dateRule: { kind: 'fixed', month: 12, day: 26 },
    dateRuleText: 'Fixed date, 26 December',
    description:
      'The day after Christmas, traditionally for gifts to tradespeople and servants, now a public holiday and a day of sport and sales.',
    verification: 'verified',
    sources: [GAZETTE('National holiday schedules')],
    aliases: ['st stephen’s day'],
  },
  {
    id: 'obs-kwanzaa',
    name: 'Kwanzaa',
    category: 'cultural',
    scope: 'national',
    countries: ['US'],
    dateRule: { kind: 'fixed', month: 12, day: 26 },
    dateRuleText: 'Begins 26 December and runs for seven days',
    description:
      'A week-long celebration of African-American heritage and values, observed with candle-lighting and reflection on seven principles.',
    verification: 'provisional',
    sources: [REVIEW('Cultural observance — no single authority')],
    aliases: ['kwanza'],
  },
  {
    id: 'obs-hanukkah',
    name: 'Hanukkah',
    category: 'religious',
    scope: 'international',
    countries: ['US', 'GB', 'CA', 'AU', 'FR'],
    dateRule: { kind: 'lunar', calendar: 'hebrew' },
    dateRuleText: '25 Kislev in the Hebrew calendar — eight nights',
    description:
      'The Jewish festival of lights, commemorating the rededication of the Temple. Its Gregorian date moves each year because the Hebrew calendar is lunisolar.',
    verification: 'provisional',
    sources: [REVIEW('Hebrew calendar — tables pending')],
    aliases: ['chanukah', 'festival of lights'],
  },
  {
    id: 'obs-diwali',
    name: 'Diwali',
    category: 'religious',
    scope: 'international',
    countries: ['IN', 'GB', 'US', 'CA', 'AU'],
    dateRule: { kind: 'lunar', calendar: 'hindu' },
    dateRuleText: 'Amavasya of Kartika in the Hindu lunisolar calendar',
    description:
      'The festival of lights, celebrated across Hindu, Jain, Sikh, and Buddhist traditions with lamps, sweets, and family visits.',
    verification: 'provisional',
    sources: [REVIEW('Hindu calendar — regional variation')],
    aliases: ['deepavali', 'festival of lights'],
  },
  {
    id: 'obs-eid-al-fitr',
    name: 'Eid al-Fitr',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'IN', 'PK', 'ID', 'EG', 'KE', 'GH'],
    dateRule: { kind: 'lunar', calendar: 'islamic' },
    dateRuleText: '1 Shawwal in the Islamic calendar, on the sighting of the new moon',
    description:
      'Marks the end of Ramadan with communal prayer, gifts, and family meals. The date depends on local moon sighting, so it can differ by a day between countries.',
    verification: 'provisional',
    sources: [REVIEW('Islamic calendar — sighting dependent')],
    aliases: ['eid', 'ramadan ends'],
  },
  {
    id: 'obs-ramadan',
    name: 'Ramadan begins',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'IN', 'PK', 'ID', 'EG', 'KE', 'GH'],
    dateRule: { kind: 'lunar', calendar: 'islamic' },
    dateRuleText: '1 Ramadan in the Islamic calendar, on the sighting of the new moon',
    description:
      'The month of fasting, prayer, and charity observed by Muslims worldwide. Start and end dates are confirmed locally by moon sighting.',
    verification: 'provisional',
    sources: [REVIEW('Islamic calendar — sighting dependent')],
    aliases: ['ramadhan'],
  },
];

export type IdeaKind = 'gift' | 'message' | 'experience' | 'kindness';

export type Idea = {
  id: string;
  title: string;
  kind: IdeaKind;
  detail: string;
  budget?: string;
  effort: 'low' | 'medium' | 'high';
  requirements?: string[];
};

/**
 * Idea seeds. Curated, budget-aware, and every one has a no-cost equivalent —
 * which is the product rule the Ideas screen states out loud.
 */
export const BUNDLED_IDEAS: Idea[] = [
  {
    id: 'idea-call',
    title: 'Call instead of texting',
    kind: 'message',
    detail: 'A five-minute call on the day is remembered longer than any message thread.',
    budget: 'No cost',
    effort: 'low',
  },
  {
    id: 'idea-meal',
    title: 'Cook their favourite meal',
    kind: 'experience',
    detail: 'Ask what they loved as a child, then make it. Prep time matters more than cost.',
    budget: 'Low',
    effort: 'medium',
  },
  {
    id: 'idea-donate',
    title: 'Give to a cause they care about',
    kind: 'kindness',
    detail: 'Give in their name to a cause they already support, and tell them which and why.',
    budget: 'Any',
    effort: 'low',
    requirements: ['Verify the organisation independently before giving'],
  },
  {
    id: 'idea-photos',
    title: 'Print three photographs',
    kind: 'gift',
    detail: 'Three printed photos of a shared day, with a handwritten note on the back.',
    budget: 'Low',
    effort: 'low',
  },
  {
    id: 'idea-service',
    title: 'Volunteer on a day that commemorates',
    kind: 'kindness',
    detail:
      'For a commemoration, give two hours instead of a gift: a shelter shift, a food bank, a community clean-up.',
    budget: 'No cost',
    effort: 'medium',
    requirements: ['Check local requirements and booking ahead'],
  },
];
