/**
 * The bundled catalogue: the public half of the app, shipped in the binary.
 *
 * Three rules held this file together, and every record obeys all three:
 *
 *  1. **Every record cites something you can open.** `sources[].url` is required
 *     by the type, not optional. A record without a link is a rumour.
 *  2. **`review` means a person read the source**, not that a build passed.
 *     `'provisional'` is a first-class value: the record exists, its date rule is
 *     known to be uncomputable, and the UI says so.
 *  3. **Small and honest beats broad and vague.** 45 records across 20 countries
 *     is a curated start, not a world almanac, and the UI says that too.
 *
 * Source types are labelled as what they are. Most national days cite an
 * encyclopaedia entry rather than the government gazette that fixes the date,
 * because that is the page an editor actually read. Calling it a gazette would
 * be the same small lie this file exists to avoid.
 */
import type { Country, Observance, Source } from '../domain/observance';
import { mergeCatalogue } from '../catalogue/merge';
import { GENERATED_OBSERVANCES } from './catalogue.generated';
import { IMPORTED_COUNTRIES } from './catalogue.countries';

/** Bump when records change in a way a cached copy should not survive. */
export const CATALOGUE_VERSION = '2.0.0';

/** The date every link below was last opened and read. */
const CHECKED = '2026-12-10';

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

/**
 * Names for every code the catalogue can hold.
 *
 * Imported names come last in the spread order, so a curated name — the one a
 * person wrote — always wins over the one a machine read. Both are kept for the
 * same reason as everything else here: a name is a claim, and the claim somebody
 * checked is worth more than the claim somebody downloaded.
 */
export const COUNTRY_NAMES: Record<string, string> = Object.fromEntries(
  [...IMPORTED_COUNTRIES, ...COUNTRIES].map((country) => [country.code, country.name]),
);

/**
 * The name to show for a code, falling back to the code itself.
 *
 * Imports arrive with ISO codes and no names, and a blank where a country should
 * be is worse than two letters: `NG` at least sends somebody to a map. A name is
 * added by curating the country, not by guessing it in a script.
 */
/**
 * Every country the catalogue can name: the curated list first, then any country
 * an import brought with it. Used where the question is "what does this code
 * mean", not "what is shipped by hand".
 */
export const ALL_COUNTRIES: Country[] = [
  ...COUNTRIES,
  ...IMPORTED_COUNTRIES.filter((imported) => !COUNTRIES.some((country) => country.code === imported.code)),
];

export function countryLabel(code: string): string {
  return COUNTRY_NAMES[code] ?? code;
}

/* ------------------------------------------------------------------ */
/* Sources                                                             */
/* ------------------------------------------------------------------ */

/** A United Nations observance page. Slugs come from the UN's own index. */
const UN = (label: string, slug: string): Source => ({
  name: `United Nations — ${label}`,
  type: 'Primary — intergovernmental',
  url: `https://www.un.org/en/observances/${slug}`,
  reviewed: CHECKED,
});

const WHO = (label: string): Source => ({
  name: `World Health Organization — ${label}`,
  type: 'Primary — UN agency',
  url: 'https://www.who.int/campaigns/world-health-day',
  reviewed: CHECKED,
});

const UNESCO = (label: string, slug: string): Source => ({
  name: `UNESCO — ${label}`,
  type: 'Primary — UN agency',
  url: `https://www.unesco.org/en/days/${slug}`,
  reviewed: CHECKED,
});

/**
 * An encyclopaedia entry. Used where the date is fixed by custom or by a
 * national act whose own page changes every year — and labelled as secondary so
 * a reader can weigh it.
 */
const WIKI = (label: string, article: string): Source => ({
  name: `Wikipedia — ${label}`,
  type: 'Secondary — encyclopaedic',
  url: `https://en.wikipedia.org/wiki/${article}`,
  reviewed: CHECKED,
});

/* ------------------------------------------------------------------ */
/* Records                                                             */
/* ------------------------------------------------------------------ */

/** The hand-written, hand-read records. Imports may add to these, never replace them. */
const CURATED_OBSERVANCES: Observance[] = [
  {
    id: 'obs-new-year',
    name: "New Year's Day",
    category: 'public-holiday',
    scope: 'international',
    countries: [
      'NG',
      'GB',
      'US',
      'IN',
      'KE',
      'GH',
      'BR',
      'DE',
      'FR',
      'ES',
      'JP',
      'ID',
      'PH',
      'AU',
      'CA',
      'ZA',
    ],
    dateRule: { kind: 'fixed', month: 1, day: 1 },
    dateRuleText: 'Fixed date, 1 January',
    description:
      'The first day of the Gregorian year. A public holiday in most countries, with local customs that range from fireworks to church services to a first-foot over the doorstep.',
    review: 'reviewed',
    sources: [WIKI("New Year's Day", "New_Year's_Day")],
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
      'Christmas as kept by churches still using the Julian calendar. In Ethiopia it is Genna, a feast that ends a long fast and is served with the family.',
    review: 'reviewed',
    sources: [WIKI('Christmas — Julian calendar', 'Christmas')],
    aliases: ['genna', 'julian christmas', 'ethiopian christmas'],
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
      'A United States federal holiday honouring the civil rights leader, and the only federal holiday designated a national day of service.',
    review: 'reviewed',
    sources: [WIKI('Martin Luther King Jr. Day', 'Martin_Luther_King_Jr._Day')],
    aliases: ['mlk day', 'martin luther king'],
  },
  {
    id: 'obs-education-day',
    name: 'International Day of Education',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 1, day: 24 },
    dateRuleText: 'Fixed date, 24 January',
    description:
      'Proclaimed by the United Nations in 2018 to mark the role of education in peace and development. No date in this app is worth more to a school.',
    review: 'reviewed',
    sources: [UN('International Day of Education', 'education-day')],
    aliases: ['education', 'school'],
  },
  {
    id: 'obs-australia-day',
    name: 'Australia Day',
    category: 'public-holiday',
    scope: 'national',
    countries: ['AU'],
    dateRule: { kind: 'fixed', month: 1, day: 26 },
    dateRuleText: 'Fixed date, 26 January',
    description:
      'The national day of Australia, marking the arrival of the First Fleet at Sydney Cove in 1788. It is also observed by many Aboriginal Australians as a day of mourning, which the date itself does not settle.',
    review: 'reviewed',
    sources: [WIKI('Australia Day', 'Australia_Day')],
    aliases: ['oz day', 'survival day'],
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
      'Marks the date India’s Constitution came into force in 1950, observed with a national parade in New Delhi.',
    review: 'reviewed',
    sources: [WIKI('Republic Day (India)', 'Republic_Day_(India)')],
    aliases: ['ganatantra diwas'],
  },
  {
    id: 'obs-coming-of-age-jp',
    name: 'Coming of Age Day (Japan)',
    category: 'cultural',
    scope: 'national',
    countries: ['JP'],
    dateRule: { kind: 'nth-weekday', month: 1, weekday: 1, nth: 2 },
    dateRuleText: 'Second Monday of January',
    description:
      'Congratulates everyone who turned twenty in the past year, who often attend a ceremony in the morning dress of their home town.',
    review: 'reviewed',
    sources: [WIKI('Coming of Age Day', 'Coming_of_Age_Day')],
    aliases: ['seijin no hi'],
  },
  {
    id: 'obs-valentines-day',
    name: "Valentine's Day",
    category: 'cultural',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 2, day: 14 },
    dateRuleText: 'Fixed date, 14 February',
    description:
      'A day for cards, flowers, and declarations of affection in much of the world, and the day many people most want a reminder for.',
    review: 'reviewed',
    sources: [WIKI("Valentine's Day", "Valentine's_Day")],
    aliases: ['valentines', 'saint valentine'],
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
      'Marks Ghana’s independence from the United Kingdom in 1957, the first sub-Saharan colony to gain it.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Ghana)', 'Independence_Day_(Ghana)')],
    aliases: ['ghana independence'],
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
      'A global day for women’s rights and gender equality, marked by campaigns and public statements. A public holiday in some countries and a working day in most.',
    review: 'reviewed',
    sources: [UN("International Women's Day", 'womens-day')],
    aliases: ["women's day", 'iwd'],
  },
  {
    id: 'obs-water-day',
    name: 'World Water Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 3, day: 22 },
    dateRuleText: 'Fixed date, 22 March',
    description: 'Focuses attention on freshwater and the 2 billion people without safe access to it.',
    review: 'reviewed',
    sources: [UN('World Water Day', 'water-day')],
    aliases: ['water'],
  },
  {
    id: 'obs-mothers-day-uk',
    name: 'Mothering Sunday',
    category: 'religious',
    scope: 'national',
    countries: ['GB'],
    dateRule: { kind: 'easter-offset', days: -21, computus: 'western' },
    dateRuleText: 'The fourth Sunday of Lent — Easter minus 21 days',
    description:
      'The British and Irish Mother’s Day, tied to the church calendar rather than to May, so its date moves every year.',
    review: 'reviewed',
    sources: [WIKI('Mothering Sunday', 'Mothering_Sunday')],
    aliases: ['mothers day uk', 'laetare sunday'],
  },
  {
    id: 'obs-good-friday',
    name: 'Good Friday',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'ZA', 'GH', 'KE', 'ET', 'BR', 'MX', 'DE', 'FR', 'ES', 'PH', 'AU', 'CA', 'IN'],
    dateRule: { kind: 'easter-offset', days: -2, computus: 'western' },
    dateRuleText: 'Easter Sunday minus 2 days',
    description:
      'The Friday before Easter, observed as a public holiday in most countries with a Christian majority. The date moves with Easter, so it is computed, never stored.',
    review: 'reviewed',
    sources: [WIKI('Good Friday', 'Good_Friday')],
    aliases: ['holy friday', 'viernes santo'],
  },
  {
    id: 'obs-easter',
    name: 'Easter Sunday',
    category: 'religious',
    scope: 'international',
    countries: ['NG', 'GB', 'ZA', 'GH', 'KE', 'ET', 'BR', 'MX', 'DE', 'FR', 'ES', 'PH', 'AU', 'CA'],
    dateRule: { kind: 'easter-offset', days: 0, computus: 'western' },
    dateRuleText: 'The first Sunday after the first full moon on or after 21 March (western computus)',
    description:
      'The central feast of the Christian year. Its date is computed from the lunar cycle, which is why Easter Sunday moves between 22 March and 25 April.',
    review: 'reviewed',
    sources: [WIKI('Easter — date of Easter', 'Easter')],
    aliases: ['pascha', 'easter sunday'],
  },
  {
    id: 'obs-easter-monday',
    name: 'Easter Monday',
    category: 'public-holiday',
    scope: 'national',
    countries: ['GB', 'GH', 'KE', 'ZA', 'DE', 'FR', 'ES', 'AU', 'CA', 'NG'],
    dateRule: { kind: 'easter-offset', days: 1, computus: 'western' },
    dateRuleText: 'Easter Sunday plus 1 day',
    description:
      'The day after Easter. A public holiday in many Christian-majority countries, and in some of them the day of the picnic rather than the day of the church.',
    review: 'reviewed',
    sources: [WIKI('Easter Monday', 'Easter_Monday')],
    aliases: ['lundi de pâques', 'ostermontag'],
  },
  {
    id: 'obs-labour-day',
    name: 'Labour Day',
    category: 'public-holiday',
    scope: 'international',
    countries: ['NG', 'KE', 'GH', 'ZA', 'ET', 'EG', 'BR', 'MX', 'DE', 'FR', 'ES', 'ID', 'PK', 'PH', 'IN'],
    dateRule: { kind: 'fixed', month: 5, day: 1 },
    dateRuleText: 'Fixed date, 1 May',
    description:
      'International Workers’ Day, marking the 1886 Chicago strike for an eight-hour day. A public holiday in most of the world; the United States keeps its own Labour Day in September.',
    review: 'reviewed',
    sources: [WIKI('Labour Day', 'Labour_Day')],
    aliases: ['may day', 'workers day', 'international workers day'],
  },
  {
    id: 'obs-freedom-day-za',
    name: 'Freedom Day (South Africa)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['ZA'],
    dateRule: { kind: 'fixed', month: 4, day: 27 },
    dateRuleText: 'Fixed date, 27 April',
    description: 'Marks the first election in 1994 in which South Africans of every race could vote.',
    review: 'reviewed',
    sources: [WIKI('Freedom Day (South Africa)', 'Freedom_Day_(South_Africa)')],
    aliases: ['freedom day'],
  },
  {
    id: 'obs-world-health-day',
    name: 'World Health Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 4, day: 7 },
    dateRuleText: 'Fixed date, 7 April',
    description:
      'Marks the founding of the World Health Organization in 1948, with a different theme each year.',
    review: 'reviewed',
    sources: [WHO('World Health Day')],
    aliases: ['health day'],
  },
  {
    id: 'obs-earth-day',
    name: 'International Mother Earth Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 4, day: 22 },
    dateRuleText: 'Fixed date, 22 April',
    description:
      'Known in most places as Earth Day. The United Nations adopted the name in 2009; the first Earth Day was in 1970.',
    review: 'reviewed',
    sources: [UN('International Mother Earth Day', 'earth-day')],
    aliases: ['earth day', 'mother earth day'],
  },
  {
    id: 'obs-mothers-day',
    name: "Mother's Day",
    category: 'cultural',
    scope: 'international',
    countries: ['US', 'NG', 'KE', 'GH', 'ZA', 'BR', 'MX', 'DE', 'PH', 'AU', 'CA', 'IN', 'JP', 'ID', 'PK'],
    dateRule: { kind: 'nth-weekday', month: 5, weekday: 0, nth: 2 },
    dateRuleText: 'Second Sunday of May',
    description:
      'The May Mother’s Day that most of the world keeps, distinct from the British Mothering Sunday and from the March date used in parts of eastern Europe.',
    review: 'reviewed',
    sources: [WIKI("Mother's Day", "Mother's_Day")],
    aliases: ['mothers day', 'mothering sunday (us)'],
  },
  {
    id: 'obs-africa-day',
    name: 'Africa Day',
    category: 'commemoration',
    scope: 'national',
    countries: ['NG', 'GH', 'KE', 'ZA', 'ET', 'EG'],
    dateRule: { kind: 'fixed', month: 5, day: 25 },
    dateRuleText: 'Fixed date, 25 May',
    description:
      'Marks the founding of the Organisation of African Unity in 1963, now the African Union. A public holiday in several member states.',
    review: 'reviewed',
    sources: [WIKI('Africa Day', 'Africa_Day')],
    aliases: ['oau day', 'african freedom day'],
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
      'The United Nations’ main day for environmental action, established in 1972 and hosted by a different country each year.',
    review: 'reviewed',
    sources: [UN('World Environment Day', 'environment-day')],
    aliases: ['environment', 'world environment day'],
  },
  {
    id: 'obs-fathers-day',
    name: "Father's Day",
    category: 'cultural',
    scope: 'international',
    countries: ['US', 'GB', 'NG', 'KE', 'GH', 'ZA', 'BR', 'MX', 'DE', 'FR', 'PH', 'AU', 'CA', 'IN', 'JP'],
    dateRule: { kind: 'nth-weekday', month: 6, weekday: 0, nth: 3 },
    dateRuleText: 'Third Sunday of June',
    description:
      'The June Father’s Day used in most of the world. Spain and parts of Latin America keep it on 19 March instead.',
    review: 'reviewed',
    sources: [WIKI("Father's Day", "Father's_Day")],
    aliases: ['fathers day'],
  },
  {
    id: 'obs-independence-ph',
    name: 'Independence Day (Philippines)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['PH'],
    dateRule: { kind: 'fixed', month: 6, day: 12 },
    dateRuleText: 'Fixed date, 12 June',
    description:
      'Marks the 1898 declaration of Philippine independence from Spain, restored as the national day in 1962.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Philippines)', 'Independence_Day_(Philippines)')],
    aliases: ['araw ng kalayaan'],
  },
  {
    id: 'obs-refugee-day',
    name: 'World Refugee Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 6, day: 20 },
    dateRuleText: 'Fixed date, 20 June',
    description:
      'An international day to honour people displaced by conflict and persecution. It began as African Refugee Day in 2001.',
    review: 'reviewed',
    sources: [UN('World Refugee Day', 'refugee-day')],
    aliases: ['refugee day'],
  },
  {
    id: 'obs-canada-day',
    name: 'Canada Day',
    category: 'public-holiday',
    scope: 'national',
    countries: ['CA'],
    dateRule: { kind: 'fixed', month: 7, day: 1 },
    dateRuleText: 'Fixed date, 1 July',
    description:
      'Marks the 1867 confederation of three British colonies into Canada. Known as Dominion Day until 1982.',
    review: 'reviewed',
    sources: [WIKI('Canada Day', 'Canada_Day')],
    aliases: ['dominion day', 'fête du canada'],
  },
  {
    id: 'obs-bastille-day',
    name: 'Bastille Day',
    category: 'public-holiday',
    scope: 'national',
    countries: ['FR'],
    dateRule: { kind: 'fixed', month: 7, day: 14 },
    dateRuleText: 'Fixed date, 14 July',
    description:
      'The French national day, marking the storming of the Bastille in 1789 and the Fête de la Fédération a year later.',
    review: 'reviewed',
    sources: [WIKI('Bastille Day', 'Bastille_Day')],
    aliases: ['quatorze juillet', 'fête nationale'],
  },
  {
    id: 'obs-independence-pk',
    name: 'Independence Day (Pakistan)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['PK'],
    dateRule: { kind: 'fixed', month: 8, day: 14 },
    dateRuleText: 'Fixed date, 14 August',
    description:
      'Marks the creation of Pakistan in 1947 at the end of British rule in the subcontinent, one day before India’s own independence day.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Pakistan)', 'Independence_Day_(Pakistan)')],
    aliases: ['yom-e-azadi'],
  },
  {
    id: 'obs-youth-day',
    name: 'International Youth Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 8, day: 12 },
    dateRuleText: 'Fixed date, 12 August',
    description:
      'Designated by the United Nations in 1999 to draw attention to the situation of young people worldwide.',
    review: 'reviewed',
    sources: [UN('International Youth Day', 'youth-day')],
    aliases: ['youth day'],
  },
  {
    id: 'obs-independence-id',
    name: 'Independence Day (Indonesia)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['ID'],
    dateRule: { kind: 'fixed', month: 8, day: 17 },
    dateRuleText: 'Fixed date, 17 August',
    description:
      'Marks the 1945 proclamation of Indonesian independence, celebrated with flag ceremonies in every neighbourhood.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Indonesia)', 'Independence_Day_(Indonesia)')],
    aliases: ['hari kemerdekaan'],
  },
  {
    id: 'obs-independence-br',
    name: 'Independence Day (Brazil)',
    category: 'public-holiday',
    scope: 'national',
    countries: ['BR'],
    dateRule: { kind: 'fixed', month: 9, day: 7 },
    dateRuleText: 'Fixed date, 7 September',
    description:
      'Marks the 1822 declaration of Brazilian independence from Portugal, observed with military parades.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Brazil)', 'Independence_Day_(Brazil)')],
    aliases: ['sete de setembro', 'dia da independência'],
  },
  {
    id: 'obs-peace-day',
    name: 'International Day of Peace',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 9, day: 21 },
    dateRuleText: 'Fixed date, 21 September',
    description:
      'A day of global ceasefire and non-violence, established by the United Nations General Assembly in 1981.',
    review: 'reviewed',
    sources: [UN('International Day of Peace', 'international-day-peace')],
    aliases: ['peace day', 'world peace day'],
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
      'Marks Nigeria’s independence from the United Kingdom in 1960. A public holiday, marked by parades and speeches.',
    review: 'reviewed',
    sources: [WIKI('Independence Day (Nigeria)', 'Independence_Day_(Nigeria)')],
    aliases: ['nigeria independence', 'october first'],
  },
  {
    id: 'obs-german-unity-day',
    name: 'German Unity Day',
    category: 'public-holiday',
    scope: 'national',
    countries: ['DE'],
    dateRule: { kind: 'fixed', month: 10, day: 3 },
    dateRuleText: 'Fixed date, 3 October',
    description:
      'Marks the reunification of Germany in 1990. The only national holiday fixed by the federal government rather than by a Land.',
    review: 'reviewed',
    sources: [WIKI('German Unity Day', 'German_Unity_Day')],
    aliases: ['tag der deutschen einheit'],
  },
  {
    id: 'obs-teachers-day',
    name: "World Teachers' Day",
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 10, day: 5 },
    dateRuleText: 'Fixed date, 5 October',
    description: 'Held since 1994 to mark the 1966 UNESCO recommendation on the status of teachers.',
    review: 'reviewed',
    sources: [UNESCO("World Teachers' Day", 'teachers')],
    aliases: ['teachers day'],
  },
  {
    id: 'obs-mental-health-day',
    name: 'World Mental Health Day',
    category: 'awareness',
    scope: 'international',
    countries: [],
    dateRule: { kind: 'fixed', month: 10, day: 10 },
    dateRuleText: 'Fixed date, 10 October',
    description:
      'A day for mental health education and advocacy, marked since 1992 and supported by the World Health Organization.',
    review: 'reviewed',
    sources: [WHO('World Mental Health Day')],
    aliases: ['mental health'],
  },
  {
    id: 'obs-national-day-es',
    name: 'National Day of Spain',
    category: 'public-holiday',
    scope: 'national',
    countries: ['ES'],
    dateRule: { kind: 'fixed', month: 10, day: 12 },
    dateRuleText: 'Fixed date, 12 October',
    description:
      'Also the Day of Hispanic Heritage, marking Columbus’s arrival in the Americas in 1492 — a date celebrated by some and contested by others.',
    review: 'reviewed',
    sources: [WIKI('National Day of Spain', 'National_Day_of_Spain')],
    aliases: ['hispanic day', 'día de la hispanidad', 'fiesta nacional'],
  },
  {
    id: 'obs-halloween',
    name: 'Halloween',
    category: 'cultural',
    scope: 'international',
    countries: ['US', 'GB', 'CA', 'AU'],
    dateRule: { kind: 'fixed', month: 10, day: 31 },
    dateRuleText: 'Fixed date, 31 October',
    description:
      'The eve of All Hallows’ Day, kept with costumes and sweets in a growing number of countries. Not a public holiday anywhere.',
    review: 'reviewed',
    sources: [WIKI('Halloween', 'Halloween')],
    aliases: ['all hallows eve'],
  },
  {
    id: 'obs-day-of-the-dead',
    name: 'Day of the Dead',
    category: 'cultural',
    scope: 'national',
    countries: ['MX'],
    dateRule: { kind: 'fixed', month: 11, day: 1 },
    dateRuleText: 'Fixed date, 1 November (the 2nd is All Souls’ Day)',
    description:
      'A Mexican observance for remembering the dead with altars, marigolds, and food. The first of the month is for children who died; the second for adults.',
    review: 'reviewed',
    sources: [WIKI('Day of the Dead', 'Day_of_the_Dead')],
    aliases: ['día de muertos', 'dia de los muertos'],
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
    review: 'reviewed',
    sources: [WIKI('Thanksgiving (United States)', 'Thanksgiving_(United_States)')],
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
    review: 'reviewed',
    sources: [UN('World AIDS Day', 'world-aids-day')],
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
    review: 'reviewed',
    sources: [UN('Human Rights Day', 'human-rights-day')],
    aliases: ['human rights'],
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
      'Kenya’s republic day, marking independence from the United Kingdom in 1963 and the founding of the republic a year later.',
    review: 'reviewed',
    sources: [WIKI('Jamhuri Day', 'Jamhuri_Day')],
    aliases: ['kenya independence', 'jamhuri'],
  },
  {
    id: 'obs-christmas',
    name: 'Christmas Day',
    category: 'religious',
    scope: 'international',
    countries: [
      'NG',
      'GB',
      'US',
      'IN',
      'KE',
      'GH',
      'ZA',
      'ET',
      'BR',
      'MX',
      'DE',
      'FR',
      'ES',
      'PH',
      'AU',
      'CA',
      'ID',
    ],
    dateRule: { kind: 'fixed', month: 12, day: 25 },
    dateRuleText: 'Fixed date, 25 December',
    description:
      'The western Christmas, and a public holiday in most countries with a Christian majority — including several where the name is the only thing shared.',
    review: 'reviewed',
    sources: [WIKI('Christmas', 'Christmas')],
    aliases: ['xmas', 'christmas day', 'noël', 'navidad'],
  },
  {
    id: 'obs-sham-ennessim',
    name: 'Sham Ennessim (Egypt)',
    category: 'cultural',
    scope: 'national',
    countries: ['EG'],
    dateRule: { kind: 'easter-offset', days: 1, computus: 'orthodox' },
    dateRuleText: 'The day after Coptic Easter — Orthodox computus plus 1 day',
    description:
      'An Egyptian spring festival that predates both Christianity and Islam and is now kept on the Monday after Coptic Easter, with salted fish and green onions.',
    review: 'reviewed',
    sources: [WIKI('Sham Ennessim', 'Sham_Ennessim')],
    aliases: ['sham el-nessim', 'sham el neseem'],
  },
  {
    id: 'obs-diwali',
    name: 'Diwali',
    category: 'religious',
    scope: 'national',
    countries: ['IN'],
    dateRule: { kind: 'lunar', calendar: 'hindu' },
    dateRuleText: 'The new moon of Kartika in the Hindu lunisolar calendar',
    description:
      'The festival of lights, celebrated over five days by Hindus, Jains, Sikhs, and some Buddhists. Its date needs a lunar calendar this app does not ship, so it is listed and not dated.',
    review: 'provisional',
    sources: [WIKI('Diwali', 'Diwali')],
    aliases: ['deepavali', 'festival of lights'],
  },
  {
    id: 'obs-eid-al-fitr',
    name: 'Eid al-Fitr',
    category: 'religious',
    scope: 'national',
    countries: ['ID', 'PK', 'EG', 'NG'],
    dateRule: { kind: 'lunar', calendar: 'islamic' },
    dateRuleText: 'The first day of Shawwal, after the sighting of the new moon',
    description:
      'The festival that ends Ramadan. Its date depends on a lunar sighting, so this app reports the gap rather than guessing a day.',
    review: 'provisional',
    sources: [WIKI('Eid al-Fitr', 'Eid_al-Fitr')],
    aliases: ['eid', 'idul fitri', 'small eid'],
  },
  {
    id: 'obs-chinese-new-year',
    name: 'Chinese New Year',
    category: 'cultural',
    scope: 'national',
    countries: ['ID', 'PH'],
    dateRule: { kind: 'lunar', calendar: 'chinese' },
    dateRuleText: 'The second new moon after the winter solstice',
    description:
      'The lunar new year, celebrated across east and southeast Asia. Its date needs a lunisolar calendar this app does not ship yet.',
    review: 'provisional',
    sources: [WIKI('Chinese New Year', 'Chinese_New_Year')],
    aliases: ['lunar new year', 'spring festival', 'imlek'],
  },
];

/* ------------------------------------------------------------------ */
/* Ideas                                                               */
/* ------------------------------------------------------------------ */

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
 * What to actually do on the day.
 *
 * Curated, budget-aware, and every one has a no-cost equivalent — the rule the
 * Ideas screen states out loud. This is the layer that turns a reminder into an
 * action, and it is the thinnest thing in the product, which is why it is here
 * rather than in a "later" file.
 */
/**
 * What the app ships: curated records first, machine imports after.
 *
 * `mergeCatalogue` drops an import that duplicates a curated record by meaning
 * (same name, same date rule, overlapping countries) and lets the curated copy
 * win every id collision. So adding an import can only ever add a day; it cannot
 * quietly change one somebody read.
 */
export const BUNDLED_OBSERVANCES: Observance[] = mergeCatalogue(
  CURATED_OBSERVANCES,
  GENERATED_OBSERVANCES,
).merged;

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
    id: 'idea-voice-note',
    title: 'Send a voice note',
    kind: 'message',
    detail:
      'Thirty seconds in your own voice, saying one specific thing you remember about them. No editing.',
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
    id: 'idea-photos',
    title: 'Print three photographs',
    kind: 'gift',
    detail: 'Three printed photos of a shared day, with a handwritten note on the back.',
    budget: 'Low',
    effort: 'low',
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
    id: 'idea-service',
    title: 'Volunteer on a day that commemorates',
    kind: 'kindness',
    detail:
      'For a commemoration, give two hours instead of a gift: a shelter shift, a food bank, a community clean-up.',
    budget: 'No cost',
    effort: 'medium',
    requirements: ['Check local requirements and booking ahead'],
  },
  {
    id: 'idea-plant',
    title: 'Plant something together',
    kind: 'experience',
    detail:
      'A herb pot on a windowsill outlives a bouquet. For a memorial, plant in a garden they would have liked.',
    budget: 'Low',
    effort: 'low',
  },
  {
    id: 'idea-teach',
    title: 'Teach someone the thing they taught you',
    kind: 'kindness',
    detail:
      'For a memorial or a teacher’s day: pass on the recipe, the phrase, the repair. Then say where it came from.',
    budget: 'No cost',
    effort: 'medium',
  },
];
