/**
 * The optional server, from the browser.
 *
 * Session handling here is a cookie and nothing else: the sign-in link lands on
 * mtd.name.ng with an httpOnly cookie for api.mtd.name.ng — same site, so the
 * browser sends it on a credentialed fetch — and no token is ever written into
 * JavaScript where an extension or an XSS could read it.
 *
 * Every call is optional by design. No function here is ever reached unless the
 * person has turned the feature on, which is what keeps the sentence "the app
 * has never made a request to it" true.
 */
const PRODUCTION_ORIGIN = 'https://api.mtd.name.ng';
const LOCAL_ORIGIN = 'http://localhost:3000';

export function cloudOrigin(): string {
  if (typeof window === 'undefined') return PRODUCTION_ORIGIN;
  const host = window.location.hostname;
  // A local page talks to a local server; everything else talks to production.
  return host === 'localhost' || host === '127.0.0.1' ? LOCAL_ORIGIN : PRODUCTION_ORIGIN;
}

export function cloudAvailable(): boolean {
  return typeof fetch === 'function' && typeof window !== 'undefined';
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

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${cloudOrigin()}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? `The server refused that (${response.status}).`);
  return body;
}

export async function cloudSession(): Promise<CloudSession> {
  try {
    return await call<CloudSession>('/api/auth/session');
  } catch {
    // Offline, or the server is down: the app is unaffected, and the section
    // says "not reachable" rather than pretending nobody is signed in.
    return { signedIn: false };
  }
}

export async function requestSignInLink(email: string): Promise<void> {
  await call('/api/auth/request', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function signOutOfCloud(): Promise<void> {
  await call('/api/auth/session', { method: 'DELETE' });
}

export interface ScheduledReminder {
  fireAt: string;
  label: string;
  dedupeKey: string;
}

/** Sends a schedule. The server is idempotent by `dedupeKey`, so this is safe twice. */
export async function scheduleCloudReminders(reminders: ScheduledReminder[]): Promise<number> {
  let scheduled = 0;
  for (const reminder of reminders) {
    await call('/api/reminders', {
      method: 'POST',
      body: JSON.stringify({ channel: 'email', ...reminder }),
    });
    scheduled += 1;
  }
  return scheduled;
}

export async function cancelAllCloudReminders(): Promise<void> {
  const { reminders } = await call<{ reminders: { id: string }[] }>('/api/reminders');
  for (const reminder of reminders) {
    await call('/api/reminders', { method: 'DELETE', body: JSON.stringify({ id: reminder.id }) });
  }
}
