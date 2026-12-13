/* eslint-disable no-undef -- __MTD_*__ are build-time placeholders, replaced by scripts/build-web.mjs */
/*
 * The service worker, generated at build time.
 *
 * This file is a template: `scripts/build-web.mjs` replaces the three
 * placeholders below with the real version and the real file list, then writes
 * the result to `dist/sw.js`. Nothing here is hand-edited in the deployment.
 *
 * Why it exists at all: the product's entire claim is that your dates are on
 * your device and work without a server. A web app that shows a blank page the
 * moment the train enters a tunnel breaks that claim in the most visible way
 * possible. With this, the second visit works with the network switched off —
 * the app shell, the bundle, the fonts, the pages and the icons are all local.
 *
 * The rules, and why each is what it is:
 *
 *  - **Navigations are network-first.** A deploy should be visible on the next
 *    load; only a failed fetch falls back to the cache.
 *  - **Everything else is cache-first.** Every asset here is either hashed and
 *    immutable or a file that changes only with a deploy, and a deploy changes
 *    the cache name.
 *  - **A deep link offline gets the shell, not a 404.** `/calendar` is not a
 *    file; the app routes itself once the shell loads.
 *  - **The old cache is deleted on activation.** One version in storage, not
 *    six, because a browser that runs out of quota evicts the lot.
 */

const VERSION = '__MTD_VERSION__';
const CACHE = `mtd-${VERSION}`;
const SHELL = '/index.html';

/** Route → the file that serves it. The app's own routes fall through to SHELL. */
const PAGES = __MTD_PAGES__;

/** Every file in the deployment, as URLs. */
const PRECACHE = __MTD_PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // One file failing must not fail the install: the app still works online,
      // and a missing icon is not a reason to have no worker at all.
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: 'reload' }));
          } catch {
            /* skip this file */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith('mtd-') && key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function offlineNavigation(pathname) {
  const cache = await caches.open(CACHE);
  const page = PAGES[pathname];
  if (page) {
    const hit = await cache.match(page);
    if (hit) return hit;
  }
  // `caches.match` searches every cache, not only this version's. During a
  // handover the previous worker answers navigations while the new one is
  // deleting the old cache, and a flaky install can leave a file out of this
  // version's precache — in both cases the shell is very likely in another
  // `mtd-*` cache, and showing the app beats a network error.
  return (
    (await cache.match(SHELL)) ||
    (await caches.match(SHELL)) ||
    (await caches.match('/')) ||
    Response.error()
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never let the worker serve itself or its registration from a stale cache.
  if (url.pathname === '/sw.js' || url.pathname === '/sw-register.js') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          const path = url.pathname.replace(/\/$/, '') || '/';
          return offlineNavigation(path);
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      if (hit) return hit;
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        // A subresource that cannot be fetched — an aborted request as the page
        // navigates away, a font behind a captive portal — must not reject
        // `respondWith`, which is what prints "Uncaught (in promise) TypeError:
        // Failed to fetch" in the console of someone who merely reloaded.
        return Response.error();
      }
    })(),
  );
});
