/**
 * First-run persistence: the flag, and the one question that reads it.
 *
 * Thin on purpose, like `appOpens.ts` — the rules live in `domain/firstRun.ts`
 * and are tested there, because this file imports the platform-resolved store
 * and a Node test cannot load it.
 */
import {
  firstRunVerdict,
  onboardingFlagKey,
  onboardingFlagValue,
  type FirstRunVerdict,
} from '../domain/firstRun.ts';
import { getStore } from './store';

/**
 * Reads the flag and the store once. A failure is not a reason to block the
 * app behind a flow the user may have already seen: on any error we say `app`
 * and let them in, because a broken database is a bigger problem than a missing
 * introduction.
 */
export async function resolveFirstRun(): Promise<FirstRunVerdict> {
  try {
    const store = getStore();
    const [flag, records] = await Promise.all([store.getFlag(onboardingFlagKey()), store.list()]);
    return firstRunVerdict(flag, records.length > 0);
  } catch {
    return 'app';
  }
}

/**
 * Finish or skip. Both write the same value; `void` because nothing can sensibly
 * be done if the flag fails to write — the worst case is one repeated screen.
 */
export async function completeOnboarding(): Promise<void> {
  try {
    await getStore().setFlag(onboardingFlagKey(), onboardingFlagValue());
  } catch {
    /* the next launch may show the flow again; nothing is lost */
  }
}
