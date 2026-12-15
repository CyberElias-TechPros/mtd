/**
 * Web Push, with the payload encrypted to each subscription's key.
 *
 * `web-push` is the one dependency this server takes beyond Next itself, and it
 * earns its place: RFC 8291 payload encryption by hand is a month of subtle
 * mistakes. Everything around it — what is stored, what is sent, when a
 * subscription is dropped — is here.
 */
import webpush from 'web-push';
import type { Db } from './db';
import { randomToken } from './tokens';

export interface Subscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface StoredSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

let configured = false;

export function pushConfigured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function configure(): void {
  if (configured) return;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error('push is not configured');
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:support@mtd.name.ng', publicKey, privateKey);
  configured = true;
}

export function publicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

export function validSubscription(value: unknown): Subscription {
  const candidate = value as Partial<Subscription> | null;
  if (!candidate || typeof candidate.endpoint !== 'string' || !/^https:\/\//.test(candidate.endpoint)) {
    throw new Error('a subscription needs an https endpoint');
  }
  const p256dh = candidate.keys?.p256dh;
  const auth = candidate.keys?.auth;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length < 20 || auth.length < 8) {
    throw new Error('a subscription needs its keys');
  }
  if (candidate.endpoint.length > 1024) throw new Error('that endpoint is too long');
  return { endpoint: candidate.endpoint, keys: { p256dh, auth } };
}

export async function saveSubscription(
  db: Db,
  accountId: string,
  subscription: Subscription,
  userAgent: string | null,
): Promise<void> {
  // The endpoint is unique: re-subscribing the same browser updates its keys
  // rather than piling up rows that all deliver the same notification twice.
  await db.run(
    `INSERT INTO push_subscriptions (id, account_id, endpoint, p256dh, auth, created_at, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET account_id = excluded.account_id,
       p256dh = excluded.p256dh, auth = excluded.auth, failed_at = NULL, user_agent = excluded.user_agent`,
    [randomToken(16), accountId, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, new Date().toISOString(), userAgent],
  );
}

export async function subscriptionsFor(db: Db, accountId: string): Promise<StoredSubscription[]> {
  const rows = await db.all<{ id: string; endpoint: string; p256dh: string; auth: string; failed_at: string | null }>(
    'SELECT id, endpoint, p256dh, auth, failed_at FROM push_subscriptions WHERE account_id = ? AND failed_at IS NULL',
    [accountId],
  );
  return rows.map((row) => ({ id: row.id, endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth }));
}

export async function dropSubscription(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM push_subscriptions WHERE id = ?', [id]);
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

export type PushResult = { ok: true } | { ok: false; gone: boolean; error: string };

/**
 * Sends one notification. A 404/410 from the push service means the browser
 * threw the subscription away; that is the only failure worth forgetting the
 * row for, and it is reported rather than swallowed so the caller can drop it.
 */
export async function sendPush(subscription: StoredSubscription, payload: PushPayload): Promise<PushResult> {
  configure();
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 24 },
    );
    return { ok: true };
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    const gone = status === 404 || status === 410;
    return { ok: false, gone, error: error instanceof Error ? error.message : 'push failed' };
  }
}
