import { getStore } from '../data/store';
import type { SchemeName } from './tokens';

/**
 * Appearance preference, stored beside the dates.
 *
 * "System" is the default and the honest one: the app should look like the rest
 * of the phone unless someone asks otherwise. The choice is a flag in the same
 * local store the dates use, so it survives a relaunch without an account and
 * without a settings service.
 */
export type ThemePreference = 'system' | SchemeName;

const KEY = 'theme_preference';

let current: ThemePreference = 'system';
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeThemePreference(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stable while nothing changes, which is what `useSyncExternalStore` requires. */
export function getThemePreference(): ThemePreference {
  return current;
}

export async function loadThemePreference(): Promise<void> {
  try {
    const stored = await getStore().getFlag(KEY);
    if ((stored === 'light' || stored === 'dark' || stored === 'system') && stored !== current) {
      current = stored;
      emit();
    }
  } catch {
    // A missing or unreadable flag keeps the system default. Not worth a screen.
  }
}

export async function setThemePreference(next: ThemePreference): Promise<void> {
  current = next;
  emit();
  try {
    await getStore().setFlag(KEY, next);
  } catch {
    // The in-memory choice still applies for this session.
  }
}
