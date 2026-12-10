/**
 * Sample data — deliberately small, and labelled as sample in the UI.
 *
 * Nothing here is presented as verified coverage. The real catalogue arrives
 * through the editorial pipeline described in docs/01 §6; the app must never
 * imply this list is complete or checked.
 */

import { nextOccurrence, type ISODate } from '../utils/dates';

export type VerificationStatus = 'verified' | 'provisional';

export type ObservanceCategory =
  | 'public-holiday'
  | 'religious'
  | 'awareness'
  | 'cultural'
  | 'commemoration';

export type Observance = {
  id: string;
  name: string;
  category: ObservanceCategory;
  month: number;
  day: number;
  dateRule: string;
  scope: string;
  description: string;
  verification: VerificationStatus;
  source: { name: string; type: string; reviewed: string };
};

export type Idea = {
  id: string;
  title: string;
  kind: 'gift' | 'message' | 'experience' | 'kindness';
  detail: string;
  budget?: string;
  effort: 'low' | 'medium' | 'high';
  requirements?: string[];
};

export const observances: Observance[] = [
  {
    id: 'obs-human-rights-day',
    name: 'Human Rights Day',
    category: 'awareness',
    month: 12,
    day: 10,
    dateRule: 'Fixed date, 10 December',
    scope: 'International',
    description:
      'Marks the day the Universal Declaration of Human Rights was adopted in 1948. Observed with campaigns, statements and events by international bodies and civil society.',
    verification: 'verified',
    source: { name: 'United Nations', type: 'Primary — intergovernmental', reviewed: '2026-11-28' },
  },
  {
    id: 'obs-christmas',
    name: 'Christmas Day',
    category: 'religious',
    month: 12,
    day: 25,
    dateRule: 'Fixed date, 25 December (Gregorian)',
    scope: 'International · public holiday in many countries',
    description:
      'Christian celebration of the birth of Jesus. In many countries it is a public holiday with distinct local customs and a secular, family-centred character.',
    verification: 'verified',
    source: { name: 'National government gazettes', type: 'Primary — official', reviewed: '2026-11-20' },
  },
  {
    id: 'obs-boxing-day',
    name: 'Boxing Day',
    category: 'public-holiday',
    month: 12,
    day: 26,
    dateRule: 'Fixed date, 26 December',
    scope: 'Commonwealth countries and others',
    description:
      'The day after Christmas. A public holiday in several countries; customs range from sporting fixtures to charitable giving.',
    verification: 'verified',
    source: { name: 'National government gazettes', type: 'Primary — official', reviewed: '2026-11-20' },
  },
  {
    id: 'obs-new-year',
    name: "New Year's Day",
    category: 'public-holiday',
    month: 1,
    day: 1,
    dateRule: 'Fixed date, 1 January (Gregorian)',
    scope: 'International',
    description: 'The first day of the Gregorian year, observed as a public holiday in most countries.',
    verification: 'verified',
    source: { name: 'National government gazettes', type: 'Primary — official', reviewed: '2026-11-18' },
  },
  {
    id: 'obs-workers-day',
    name: "Workers' Day",
    category: 'public-holiday',
    month: 5,
    day: 1,
    dateRule: 'Fixed date, 1 May',
    scope: 'Nigeria and many other countries',
    description: 'International Labour Day, a public holiday in Nigeria and elsewhere, marked by labour events.',
    verification: 'provisional',
    source: {
      name: 'Public holiday schedules',
      type: 'Secondary — pending primary confirmation',
      reviewed: '2026-11-12',
    },
  },
];

export const ideas: Idea[] = [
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
];

export type Upcoming<T> = T & { date: ISODate };

/** Observances falling on the given calendar day. */
export function observancesOn(month: number, day: number): Observance[] {
  return observances.filter((o) => o.month === month && o.day === day);
}

/** Upcoming observances, soonest first. */
export function upcomingObservances(limit = 6): Upcoming<Observance>[] {
  return observances
    .map((o) => ({ ...o, date: nextOccurrence(o.month, o.day) }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
}

/**
 * Personal dates are no longer sample data: they live in the local store and
 * their occurrences are computed in `src/domain/occurrence.ts`. See
 * `src/data/personalDatesRepository.ts`.
 */
