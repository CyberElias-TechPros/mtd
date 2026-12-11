/**
 * Web store — localStorage, for the browser preview only.
 *
 * Metro resolves `store.native.ts` on iOS and Android and this file everywhere
 * else, so screens never branch on platform. The record shape is identical to
 * SQLite's, which is why the same domain code and the same screens work on both.
 *
 * This is not the shipping web store: when the web shell is built (docs/02 §5)
 * it talks to the server, not to a browser's five megabytes.
 */
import type { PersonalDate } from '../domain/personalDate';
import { sanitizeRecords } from '../domain/recordCodec';
import type { PersonalDateStore } from './personalDateStore';

const RECORDS_KEY = 'mtd.personal-dates.v1';
const META_KEY = 'mtd.meta.v1';

/**
 * The shape of the stored envelope. Bumped only when stored records need
 * rewriting, and read on every load so a future migration has a hook rather
 * than a rewrite. A file written by a *newer* build is still read: the date
 * rules are additive, and refusing it would hide the user's own data from them.
 */
const STORE_FORMAT_VERSION = 1;

type Envelope = { version: number; records: PersonalDate[] };
type Meta = Record<string, string>;

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    // Safari private mode throws on write; probe once rather than fail later.
    const probe = '__mtd_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** In-memory fallback so the app still runs where storage is unavailable. */
const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  const lc = storage();
  return lc ? lc.getItem(key) : (memory.get(key) ?? null);
}

function writeRaw(key: string, value: string): void {
  const lc = storage();
  if (lc) lc.setItem(key, value);
  else memory.set(key, value);
}

function readEnvelope(): Envelope {
  const raw = readRaw(RECORDS_KEY);
  if (!raw) return { version: STORE_FORMAT_VERSION, records: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<Envelope>;
    if (!Array.isArray(parsed.records)) return { version: STORE_FORMAT_VERSION, records: [] };
    const version = typeof parsed.version === 'number' ? parsed.version : STORE_FORMAT_VERSION;
    // Validated, not cast: this string came from disk, and a half-finished write
    // or an older build can put anything in it.
    return { version, records: sanitizeRecords(parsed.records) };
  } catch {
    // Corrupt value: keep the user in the app with an empty set rather than crash.
    return { version: STORE_FORMAT_VERSION, records: [] };
  }
}

function writeEnvelope(records: PersonalDate[]): void {
  writeRaw(RECORDS_KEY, JSON.stringify({ version: STORE_FORMAT_VERSION, records }));
}

function readMeta(): Meta {
  const raw = readRaw(META_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Meta) : {};
  } catch {
    return {};
  }
}

const store: PersonalDateStore = {
  async list() {
    return readEnvelope().records.sort((a, b) => a.name.localeCompare(b.name));
  },

  async get(id) {
    return readEnvelope().records.find((record) => record.id === id) ?? null;
  },

  async insert(record) {
    const { records } = readEnvelope();
    writeEnvelope([...records.filter((r) => r.id !== record.id), record]);
  },

  async update(record) {
    const { records } = readEnvelope();
    writeEnvelope(records.map((r) => (r.id === record.id ? record : r)));
  },

  async remove(id) {
    const { records } = readEnvelope();
    writeEnvelope(records.filter((r) => r.id !== id));
  },

  async wipe() {
    writeEnvelope([]);
  },

  async getFlag(key) {
    return readMeta()[key] ?? null;
  },

  async setFlag(key, value) {
    writeMeta({ ...readMeta(), [key]: value });
  },
};

function writeMeta(meta: Meta): void {
  writeRaw(META_KEY, JSON.stringify(meta));
}

export function getStore(): PersonalDateStore {
  return store;
}
