/**
 * The only two kinds of secret this server holds.
 *
 * Magic-link and session tokens are never stored: what goes in the database is
 * their SHA-256, so a database dump is a list of hashes rather than a list of
 * working sessions. Everything random comes from `crypto.randomBytes` — no
 * `Math.random`, no timestamps in the token, nothing guessable.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** URL-safe, 32 bytes by default: short enough to live in a link, long enough to be unguessable. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Constant-time compare for anything a stranger can supply. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function hmac(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

/** A short, signed, single-purpose string — used for unsubscribe links. */
export function signedToken(secret: string, value: string): string {
  return `${value}.${hmac(secret, value)}`;
}

export function verifySignedToken(secret: string, token: string): string | null {
  const index = token.lastIndexOf('.');
  if (index <= 0) return null;
  const value = token.slice(0, index);
  const signature = token.slice(index + 1);
  return safeEqual(hmac(secret, value), signature) ? value : null;
}
