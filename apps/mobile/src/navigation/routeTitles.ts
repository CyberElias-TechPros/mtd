/**
 * What each route is called out loud.
 *
 * One map, used for three things that must agree: the browser tab title, the
 * announcement a screen reader hears on arrival, and nothing else. Route names
 * are programming words (`MyDates`, `ObservanceDetail`); these are the words a
 * person would use.
 */

export type RouteLabel = { title: string; description: string };

const LABELS: Record<string, RouteLabel> = {
  Home: { title: 'Today', description: 'Today, in Mark The Date.' },
  Calendar: { title: 'Calendar', description: 'Calendar, in Mark The Date.' },
  Explore: { title: 'Explore', description: 'Public observances, in Mark The Date.' },
  MyDates: { title: 'My dates', description: 'Your dates, in Mark The Date.' },
  Ideas: { title: 'Ideas', description: 'Ideas, in Mark The Date.' },
  Settings: { title: 'Settings', description: 'Settings, in Mark The Date.' },
  Privacy: { title: 'Privacy', description: 'The privacy policy, in Mark The Date.' },
  SystemStates: { title: 'System states', description: 'System states, in Mark The Date.' },
  ObservanceDetail: { title: 'Observance', description: 'An observance, in Mark The Date.' },
  NotFound: { title: 'Not found', description: 'That page is not here.' },
};

export function routeLabel(name: string | undefined): RouteLabel {
  if (!name) return { title: 'Mark The Date', description: 'Mark The Date.' };
  return LABELS[name] ?? { title: name, description: `${name}, in Mark The Date.` };
}
