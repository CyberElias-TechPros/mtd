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
import { planCloudReconcile } from '../domain/cloudSchedule';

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

/**
 * A refusal from the server, with its status intact.
 *
 * The screens need to tell "your sign-in expired" apart from "the mail could not
 * be sent": one is answered by requesting a new link, the other by trying again.
 * A bare `Error` with a string in it would force the UI to match on prose.
 */
export class CloudError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'CloudError';
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${cloudOrigin()}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok)
    throw new CloudError(body.error ?? `The server refused that (${response.status}).`, response.status);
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

/**
 * Asks for a link that returns to `next` when it is opened.
 *
 * Without it the person who asked from Settings lands on Home, and nothing on
 * screen says the sign-in worked — the flow ends in silence.
 */
export async function requestSignInLink(email: string, next = '/settings'): Promise<void> {
  await call('/api/auth/request', { method: 'POST', body: JSON.stringify({ email, next }) });
}

export async function signOutOfCloud(): Promise<void> {
  await call('/api/auth/session', { method: 'DELETE' });
}

export interface ScheduledReminder {
  fireAt: string;
  label: string;
  dedupeKey: string;
}

export interface HeldReminder {
  id: string;
  fireAt: string;
  dedupeKey: string | null;
  status: string;
}

/**
 * Makes the server's schedule match the device's, and says what changed.
 *
 * Sending a schedule was previously append-only: `createReminder` is idempotent
 * by key, so re-sending never duplicated anything, but it also never removed
 * anything — a deleted date kept its email, and a changed lead time kept the old
 * one. This diffs first (see `planCloudReconcile`) and deletes what no longer
 * belongs before creating what is missing.
 */
export async function reconcileCloudReminders(
  reminders: ScheduledReminder[],
): Promise<{ scheduled: number; removed: number; unchanged: number }> {
  const held = await call<{ reminders: HeldReminder[] }>('/api/reminders');
  const plan = planCloudReconcile(held.reminders, reminders);

  for (const id of plan.deleteIds) {
    await call('/api/reminders', { method: 'DELETE', body: JSON.stringify({ id }) });
  }
  for (const draft of plan.create) {
    await call('/api/reminders', {
      method: 'POST',
      body: JSON.stringify({ channel: 'email', ...draft }),
    });
  }

  return { scheduled: plan.create.length, removed: plan.deleteIds.length, unchanged: plan.unchanged };
}

export async function cancelAllCloudReminders(): Promise<number> {
  const { reminders } = await call<{ reminders: HeldReminder[] }>('/api/reminders');
  const pending = reminders.filter((reminder) => reminder.status === 'pending');
  for (const reminder of pending) {
    await call('/api/reminders', { method: 'DELETE', body: JSON.stringify({ id: reminder.id }) });
  }
  return pending.length;
}
