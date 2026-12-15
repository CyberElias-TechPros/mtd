/**
 * First run.
 *
 * The app used to open on Home with an empty list, a floating dock and no
 * explanation — which is fine for the person who built it and useless for
 * everyone else. Three things have to be said once, in order, before the app is
 * usable on its own terms: what it keeps, when it is allowed to notify, and
 * where the dates actually live.
 *
 * The decision of *whether* to say them is the only part worth testing, so it
 * lives here rather than in the screen. Two rules, both deliberate:
 *
 *  - A stored flag at the current version means done, for ever. Nobody is asked
 *    twice, and an update that adds a step to the flow does not re-open it.
 *  - Any date in the store means done, even with no flag. The flag is newer than
 *    the store: a person upgrading from a build without onboarding already knows
 *    how the app works, and interrupting them to explain it would be rude.
 *
 * A flag written by a *newer* build is honoured too. Guessing that a stranger's
 * app has changed underneath them and re-teaching it is worse than being one
 * version behind.
 */

/** Bump when a step is added or the wording changes meaning. */
export const ONBOARDING_VERSION = 1;

export type FirstRunVerdict = 'onboarding' | 'app';

/** The key this version's flag is stored under. */
export function onboardingFlagKey(): string {
  return `onboarding_v${ONBOARDING_VERSION}`;
}

/**
 * Reads the stored flag. `'true'` is accepted because that is what a build
 * without a version number would have written.
 */
export function isOnboardingDone(flag: string | null | undefined): boolean {
  if (flag === null || flag === undefined) return false;
  const trimmed = flag.trim();
  if (trimmed === '') return false;
  if (trimmed === 'true') return true;
  const version = Number(trimmed);
  return Number.isFinite(version) && version >= ONBOARDING_VERSION;
}

/**
 * The decision, given what the store says.
 *
 * `hasDates` is deliberately a boolean rather than a count: the question is
 * "does this person already keep something here?", and the answer stops
 * mattering after one.
 */
export function firstRunVerdict(flag: string | null | undefined, hasDates: boolean): FirstRunVerdict {
  if (isOnboardingDone(flag)) return 'app';
  if (hasDates) return 'app';
  return 'onboarding';
}

/** The value written when the flow is finished or skipped. `Skip` is `Done`. */
export function onboardingFlagValue(): string {
  return String(ONBOARDING_VERSION);
}
