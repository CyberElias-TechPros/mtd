/**
 * Proves the offline claim, without a browser.
 *
 * `check:web` reads the generated service worker as text. That is enough to know
 * it has no placeholder left in it, and not enough to know it works. This runs
 * the shipped `dist/sw.js` against a fake scope, fake caches and a network that
 * can be switched off, then asks it the only question that matters: with no
 * network, does `/calendar` still open the app, and does `/privacy` still open
 * the policy?
 *
 * It is a small implementation of the Cache API — `match`, `put`, `add`, `keys`,
 * `delete` — because that is the whole surface the worker uses. Anything the
 * worker needed beyond that would be a design mistake worth seeing here.
 *
 *   node scripts/test-service-worker.mjs      # after npm run build:web
 */
import { readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const ORIGIN = 'https://mtd.name.ng';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) {
    console.log(`  ok    ${name}`);
    return;
  }
  failures += 1;
  console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
};

/* ------------------------------------------------------------------ */
/* A network, which can be unplugged                                   */
/* ------------------------------------------------------------------ */

let online = true;

async function networkFetch(input) {
  if (!online) throw new TypeError('Failed to fetch');
  const url = new URL(typeof input === 'string' ? input : input.url, ORIGIN);
  const path = join(dist, decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html');
  let body;
  try {
    body = readFileSync(path);
  } catch {
    // cleanUrls: /about is about.html. The host does this; the fake must too.
    try {
      body = readFileSync(`${path}.html`);
    } catch {
      return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    }
  }
  const response = new Response(body, {
    status: 200,
    headers: { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' },
  });
  // Undici says `default`; a same-origin response in a browser says `basic`, and
  // the worker's policy depends on the difference.
  Object.defineProperty(response, 'type', { value: 'basic' });
  return response;
}

/* ------------------------------------------------------------------ */
/* The Cache API, as much of it as the worker uses                     */
/* ------------------------------------------------------------------ */

const keyOf = (request) =>
  new URL(typeof request === 'string' ? request : request.url, ORIGIN).href.replace(/#.*$/, '');

class MemoryCache {
  entries = new Map();

  async match(request) {
    const hit = this.entries.get(keyOf(request));
    return hit ? hit.clone() : undefined;
  }

  async put(request, response) {
    this.entries.set(keyOf(request), response);
  }

  async delete(request) {
    return this.entries.delete(keyOf(request));
  }

  async add(request) {
    const response = await networkFetch(request);
    if (!response.ok) throw new Error(`add failed: ${keyOf(request)} ${response.status}`);
    this.entries.set(keyOf(request), response);
  }
}

class MemoryCacheStorage {
  stores = new Map();

  async open(name) {
    if (!this.stores.has(name)) this.stores.set(name, new MemoryCache());
    return this.stores.get(name);
  }

  async keys() {
    return [...this.stores.keys()];
  }

  /** CacheStorage.match, which searches every cache rather than one. */
  async match(request) {
    for (const store of this.stores.values()) {
      const hit = await store.match(request);
      if (hit) return hit;
    }
    return undefined;
  }

  async delete(name) {
    return this.stores.delete(name);
  }
}

/* ------------------------------------------------------------------ */
/* The fake service worker scope                                       */
/* ------------------------------------------------------------------ */

const listeners = new Map();
const caches = new MemoryCacheStorage();

const self = {
  location: { origin: ORIGIN, href: `${ORIGIN}/sw.js` },
  addEventListener: (type, handler) => listeners.set(type, handler),
  skipWaiting: async () => undefined,
  clients: { claim: async () => undefined },
};

/**
 * A service worker resolves `new Request('/index.html')` against its own origin.
 * Node's Request has no origin to resolve against, so it gets one here — this is
 * the difference between the harness passing and the worker being wrong.
 */
const BrowserRequest = class extends Request {
  constructor(input, init) {
    super(typeof input === 'string' ? new URL(input, ORIGIN).href : input, init);
  }
};

const previous = {
  self: globalThis.self,
  caches: globalThis.caches,
  fetch: globalThis.fetch,
  Request: globalThis.Request,
};
Object.assign(globalThis, { self, caches, fetch: networkFetch, Request: BrowserRequest });

const swPath = join(dist, 'sw.js');
let source;
try {
  source = readFileSync(swPath, 'utf8');
} catch {
  console.error('\nNo dist/sw.js. Run `npm run build:web` first.\n');
  process.exit(1);
}
await import(pathToFileURL(swPath).href);

/** Fire an event and wait for everything it scheduled. */
async function dispatch(type, event) {
  const handler = listeners.get(type);
  if (!handler) throw new Error(`no ${type} listener`);
  const waiting = [];
  handler({ ...event, waitUntil: (promise) => waiting.push(promise) });
  await Promise.all(waiting);
}

/** Ask the worker for a URL the way a browser would. */
async function request(path, mode = 'cors') {
  const handler = listeners.get('fetch');
  const url = new URL(path, ORIGIN).href;
  // `navigate` is a mode a browser synthesises and a constructor refuses.
  const req = new Request(url, { method: 'GET' });
  Object.defineProperty(req, 'mode', { value: mode });
  let responded = null;
  handler({
    request: req,
    respondWith: (promise) => {
      responded = promise;
    },
  });
  if (!responded) return null; // the worker chose not to handle it
  try {
    return await responded;
  } catch {
    return null;
  }
}

const body = async (response) => (response ? response.text() : '');

/* ------------------------------------------------------------------ */
/* What a browser does, in order                                       */
/* ------------------------------------------------------------------ */

console.log('Service worker');

await dispatch('install', {});
const cacheNames = await caches.keys();
check(
  'install creates one versioned cache',
  cacheNames.length === 1 && /^mtd-[0-9a-f]{8,}$/.test(cacheNames[0]),
  cacheNames.join(', '),
);

const cache = await caches.open(cacheNames[0]);
check('the shell is cached', Boolean(await cache.match('/index.html')));
check('the policy page is cached', Boolean(await cache.match('/privacy.html')));
const bundle = readFileSync(join(dist, 'sw.js'), 'utf8').match(
  /\/_expo\/static\/js\/web\/index-[a-f0-9]+\.js/,
)?.[0];
check(
  'the app bundle is cached',
  Boolean(bundle && (await cache.match(bundle))),
  bundle ?? 'no bundle found',
);
check('the worker registration is not cached', !(await cache.match('/sw-register.js')));

// Online: a navigation is fetched, which is what makes a deploy visible.
const onlineAbout = await body(await request('/about', 'navigate'));
check(
  'online navigation returns the page',
  onlineAbout.includes('About — Mark The Date'),
  `${onlineAbout.length} bytes`,
);

// A deep link with no network: the shell, so the app can route itself.
online = false;

const offlineCalendar = await body(await request('/calendar', 'navigate'));
check(
  'offline /calendar returns the app shell',
  offlineCalendar.includes('<div id="root">'),
  `${offlineCalendar.length} bytes`,
);

const offlineObservance = await body(await request('/observance/world-water-day', 'navigate'));
check('offline /observance/:id returns the app shell', offlineObservance.includes('<div id="root">'));

const offlinePrivacy = await body(await request('/privacy', 'navigate'));
check(
  'offline /privacy returns the policy, not the app',
  offlinePrivacy.includes('Privacy policy'),
  `${offlinePrivacy.length} bytes`,
);

const offlineTerms = await body(await request('/terms', 'navigate'));
check('offline /terms returns the terms', offlineTerms.includes('Terms of use'));

const offlineAsset = await request('/styles.css');
check('offline assets come from the cache', Boolean(offlineAsset?.ok));

const offlineManifest = await request('/manifest.webmanifest');
check('offline manifest comes from the cache', Boolean(offlineManifest?.ok));

// A subresource that is neither cached nor reachable must resolve to a failed
// response rather than rejecting `respondWith`. Rejecting is what puts
// "Uncaught (in promise) TypeError: Failed to fetch" in the console of someone
// who reloaded while a file was still in flight.
const unreachable = await request('/never-cached.png');
check(
  'an unreachable subresource fails quietly instead of rejecting',
  unreachable !== null && unreachable.ok === false,
  unreachable === null ? 'the promise rejected' : `ok=${unreachable.ok}`,
);

// The worker must never cache or serve itself, or an update is unreachable.
const offlineWorker = await request('/sw.js');
check('the worker never serves itself', offlineWorker === null);

// A URL nobody ever visited, while offline, must not throw: the shell answers.
const offlineUnknown = await body(await request('/no-such-page', 'navigate'));
check('offline unknown URL still reaches the app', offlineUnknown.includes('<div id="root">'));

// A browser mid-handover: this version's cache has lost the shell (a flaky
// install, or the old cache deleted underneath a running worker), and an older
// one still has it. The app must still open; a network error is not an answer.
const handover = await caches.open('mtd-previousversion');
await handover.put('/index.html', await (await caches.open(cacheNames[0])).match('/index.html'));
await (await caches.open(cacheNames[0])).delete('/index.html');
const fromOlderCache = await body(await request('/calendar', 'navigate'));
check(
  'a navigation still finds the shell in an older cache',
  fromOlderCache.includes('<div id="root">'),
  `${fromOlderCache.length} bytes`,
);

online = true;

Object.assign(globalThis, previous);

/* ------------------------------------------------------------------ */

if (failures > 0) {
  console.error(`\n${failures} service worker check${failures === 1 ? '' : 's'} failed.`);
  process.exit(1);
}
console.log('\nService worker passes: installs, navigates, and works with the network off.');
