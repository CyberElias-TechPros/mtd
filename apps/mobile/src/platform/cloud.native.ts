/**
 * The optional server, from Android — not yet.
 *
 * The web build signs in with an httpOnly cookie, which a phone does not have a
 * jar for; the native client needs its own token store and its own encryption
 * for the vault (JSC has no `crypto.subtle`). Until that exists, the section
 * does not render and the app is exactly the local-first calendar it was.
 *
 * This file exists rather than a `Platform.OS === 'web'` because Metro resolves
 * it, so no native bundle contains the browser code at all.
 */
export function cloudOrigin(): string {
  return '';
}

export function cloudAvailable(): boolean {
  return false;
}

export interface CloudAccount {
  id: string;
  email: string;
  owner: boolean;
}

export interface CloudSession {
  signedIn: boolean;
  account?: CloudAccount;
}

export interface ScheduledReminder {
  fireAt: string;
  label: string;
  dedupeKey: string;
}

export async function cloudSession(): Promise<CloudSession> {
  return { signedIn: false };
}

export async function requestSignInLink(_email: string, _next?: string): Promise<void> {
  throw new Error('Reminders by email are a browser feature for now.');
}

export async function signOutOfCloud(): Promise<void> {
  /* nothing to sign out of */
}

export async function reconcileCloudReminders(
  _reminders: ScheduledReminder[],
): Promise<{ scheduled: number; removed: number; unchanged: number }> {
  return { scheduled: 0, removed: 0, unchanged: 0 };
}

export async function cancelAllCloudReminders(): Promise<number> {
  return 0;
}
