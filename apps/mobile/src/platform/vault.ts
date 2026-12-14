/**
 * The encrypted backup, on the client — the half that makes the promise true.
 *
 * `apps/cloud` has stored and versioned an opaque blob for months, and nothing
 * ever produced one. Settings said "backup" and there was no backup. This is the
 * missing half: the key is derived from a passphrase **here**, the ciphertext is
 * built **here**, and the server only ever receives base64 it cannot read.
 *
 * What that buys, stated plainly:
 *
 *  - The operator cannot restore somebody's dates, cannot search them, and
 *    cannot be compelled to hand over a readable copy. That is not a policy, it
 *    is arithmetic: the passphrase never leaves the page.
 *  - The cost is real and is said out loud in the UI: **forget the passphrase
 *    and the backup is gone.** There is no reset, because a reset would mean an
 *    escrow, and an escrow is the thing this design exists to avoid.
 *
 * Parameters: PBKDF2-HMAC-SHA256, 600,000 iterations, 16-byte random salt,
 * AES-256-GCM with a 12-byte IV. The salt, IV and iteration count travel inside
 * the envelope so a future increase stays readable by the file it produced —
 * a backup that only the current build can open is not a backup.
 */
import type { PersonalDate } from '../domain/personalDate.ts';

/** The envelope format. Bump only if the shape changes incompatibly. */
export const VAULT_FORMAT = 1;

/**
 * OWASP's floor for PBKDF2-HMAC-SHA256 (2023), not a round number that felt big.
 * It is recorded in the envelope, so raising it later does not orphan old files.
 */
export const PBKDF2_ITERATIONS = 600_000;

/**
 * Refused above this, below the server's 8 MB account quota, so the person gets
 * a useful sentence here instead of a 413 after a slow upload.
 */
export const MAX_SEALED_BYTES = 4 * 1024 * 1024;

export type VaultPayload = {
  /** The store's format version, so a future migration can recognise the file. */
  format: number;
  savedAt: string;
  records: PersonalDate[];
};

/** The decrypted envelope: what the server holds, minus the encryption. */
type Envelope = {
  v: number;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  data: string;
};

export class VaultError extends Error {
  readonly kind: 'unsupported' | 'wrong_passphrase' | 'corrupt' | 'too_large';

  constructor(kind: VaultError['kind'], message: string) {
    super(message);
    this.name = 'VaultError';
    this.kind = kind;
  }
}

/* ------------------------------------------------------------------ */
/* Bytes and base64                                                    */
/* ------------------------------------------------------------------ */

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  // Bounded spread: 8,192 arguments per call keeps the stack safe on Hermes and
  // on a desktop browser alike.
  const CHUNK = 8_192;
  for (let index = 0; index < bytes.length; index += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(index, index + CHUNK));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function subtle(): SubtleCrypto {
  const crypto = globalThis.crypto as Crypto | undefined;
  if (!crypto?.subtle) {
    throw new VaultError(
      'unsupported',
      'This device cannot encrypt a backup. The web app in a modern browser can; the Android app cannot yet.',
    );
  }
  return crypto.subtle;
}

function randomBytes(length: number): Uint8Array {
  const crypto = globalThis.crypto as Crypto | undefined;
  if (!crypto?.getRandomValues) {
    throw new VaultError('unsupported', 'This device has no secure random source.');
  }
  return crypto.getRandomValues(new Uint8Array(length));
}

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);

  return subtle().deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/* ------------------------------------------------------------------ */
/* The two operations that matter                                      */
/* ------------------------------------------------------------------ */

/**
 * Encrypts the records. The result is the exact string the server stores: base64
 * of the envelope, nothing else.
 */
export async function sealVault(
  passphrase: string,
  records: readonly PersonalDate[],
  { now = new Date(), iterations = PBKDF2_ITERATIONS }: { now?: Date; iterations?: number } = {},
): Promise<string> {
  if (passphrase.trim().length < 8) {
    throw new VaultError('wrong_passphrase', 'Use a passphrase of at least eight characters.');
  }

  const payload: VaultPayload = { format: VAULT_FORMAT, savedAt: now.toISOString(), records: [...records] };
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveKey(passphrase, salt, iterations);

  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipher = new Uint8Array(
    await subtle().encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, plaintext),
  );

  const envelope: Envelope = {
    v: VAULT_FORMAT,
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(cipher),
  };

  const sealed = toBase64(new TextEncoder().encode(JSON.stringify(envelope)));
  if (sealed.length > MAX_SEALED_BYTES) {
    throw new VaultError(
      'too_large',
      'That is more than this backup holds. Export a file instead — it has no limit.',
    );
  }
  return sealed;
}

/**
 * Decrypts a sealed vault.
 *
 * AES-GCM authenticates, so a wrong passphrase and a tampered file are the same
 * failure to the cipher — and different failures to the person. A wrong
 * passphrase is recoverable (try again); a tampered file means the copy on the
 * server is not the copy this app wrote, which is worth saying instead of
 * blaming the typist.
 */
export async function openVault(passphrase: string, sealed: string): Promise<VaultPayload> {
  let envelope: Envelope;
  try {
    envelope = decodeEnvelope(sealed);
  } catch {
    throw new VaultError('corrupt', 'That backup is not readable. It may have been written by another app.');
  }

  if (
    typeof envelope?.data !== 'string' ||
    typeof envelope?.salt !== 'string' ||
    typeof envelope?.iv !== 'string'
  ) {
    throw new VaultError('corrupt', 'That backup is missing the parts needed to open it.');
  }

  const iterations = typeof envelope.iterations === 'number' ? envelope.iterations : PBKDF2_ITERATIONS;
  const key = await deriveKey(passphrase, fromBase64(envelope.salt), iterations);

  let plaintext: ArrayBuffer;
  try {
    plaintext = await subtle().decrypt(
      { name: 'AES-GCM', iv: fromBase64(envelope.iv) as unknown as BufferSource },
      key,
      fromBase64(envelope.data) as unknown as BufferSource,
    );
  } catch {
    throw new VaultError('wrong_passphrase', 'That passphrase does not open this backup.');
  }

  try {
    const payload = JSON.parse(new TextDecoder().decode(plaintext)) as VaultPayload;
    if (!Array.isArray(payload.records)) throw new Error('no records');
    return payload;
  } catch {
    throw new VaultError(
      'corrupt',
      'The backup opened, but its contents are not dates this app understands.',
    );
  }
}

/**
 * The envelope back out of the sealed string.
 *
 * Throws like `JSON.parse`, and is caught by the caller: a sealed vault that is
 * not base64 of JSON was never written by this app, and saying so is better than
 * letting a SyntaxError surface as "wrong passphrase".
 */
function decodeEnvelope(sealed: string): Envelope {
  return JSON.parse(new TextDecoder().decode(fromBase64(sealed))) as Envelope;
}

/** The iteration count inside a sealed vault — used by a restore screen that wants to say how strong it is. */
export function vaultStrength(sealed: string): number | null {
  try {
    return decodeEnvelope(sealed).iterations ?? null;
  } catch {
    return null;
  }
}
