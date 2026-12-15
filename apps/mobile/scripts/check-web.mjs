/**
 * The web deployment's gate. `npm run build:web && npm run check:web`.
 *
 * The site's own checker (`site/scripts/check.mjs`) proves the *pages* are
 * right. This one proves the *output* is: that the shell a browser receives
 * points at files that exist, that the manifest's icons are the size they claim,
 * that the generated service worker caches exactly what shipped, and that
 * nothing in the folder needs a network the product does not have.
 *
 * No dependencies, no browser: everything here is a fact about the folder that
 * Vercel will serve, which is why it can run in under a second on every push.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');

const problems = [];
const notes = [];
const fail = (message) => problems.push(message);

const fileAt = (url) => join(dist, url.replace(/^\//, '').split(/[?#]/)[0]);

const exists = (url) => {
  try {
    return statSync(fileAt(url)).isFile();
  } catch {
    return false;
  }
};

/** `/privacy` is a clean URL for `privacy.html`, which is what Vercel serves. */
const resolves = (url) => exists(url) || exists(`${url.replace(/\/$/, '')}.html`);

const URLS_IN_ATTR = /\b(?:href|src)="(\/[^"]*)"/g;

function localUrls(html) {
  return [...html.matchAll(URLS_IN_ATTR)].map((match) => match[1]);
}

/** Width and height out of a PNG's IHDR, so an icon cannot lie about its size. */
function pngSize(bytes) {
  if (bytes.length < 24 || bytes.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/* ------------------------------------------------------------------ */
/* 1. The shell a browser actually parses                              */
/* ------------------------------------------------------------------ */

let shell;
try {
  shell = readFileSync(join(dist, 'index.html'), 'utf8');
} catch {
  console.error('\nNo dist/index.html. Run `npm run build:web` first.\n');
  process.exit(1);
}

const REQUIRED_IN_SHELL = [
  ['<html lang="en-GB">', 'the page language'],
  ['<title>Mark The Date', 'a title'],
  ['name="description"', 'a description'],
  ['rel="canonical"', 'a canonical URL'],
  ['name="theme-color"', 'a theme colour'],
  ['property="og:title"', 'an Open Graph title'],
  ['property="og:image"', 'an Open Graph image'],
  ['name="twitter:card"', 'a Twitter card'],
  ['rel="manifest"', 'a web app manifest'],
  ['rel="apple-touch-icon"', 'an iOS icon'],
  ['viewport-fit=cover', 'a viewport that reaches the notch'],
  ['<noscript>', 'a no-JavaScript answer'],
  ['/about', 'a way out without JavaScript'],
  ['sw-register.js', 'the service worker registration'],
];

for (const [needle, what] of REQUIRED_IN_SHELL) {
  if (!shell.includes(needle)) fail(`index.html: missing ${what} (${needle})`);
}

for (const url of localUrls(shell)) {
  if (url.startsWith('//')) continue;
  if (!resolves(url)) fail(`index.html: ${url} does not exist in the deployment`);
}

const scripts = [...shell.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
if (scripts.length === 0) fail('index.html: no script — the app would never start');
for (const src of scripts) {
  if (!exists(src)) {
    fail(`${src}: referenced by the shell but not in the deployment`);
    continue;
  }
  // The app bundle is one large hashed file; the worker registration is not.
  if (src.startsWith('/_expo/')) {
    const size = statSync(fileAt(src)).size;
    if (size < 200_000) fail(`${src}: only ${Math.round(size / 1024)} KB — that is not the app bundle`);
  }
}

// Inline *executable* scripts would be refused by the deployment's CSP, so a page
// with one is a page with a script that never runs. `application/ld+json` is
// inert data, not code: it is exempt on purpose, because it is the only way a
// search engine learns what the page is about without running the bundle.
const inlineScripts = [...shell.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)];
for (const [tag, attributes] of inlineScripts) {
  if (!/type="application\/ld\+json"/.test(attributes)) {
    fail(`index.html: inline script is not inert JSON-LD (${tag.slice(0, 60)})`);
  }
}

// The structured data has to parse, or a search engine silently gets nothing.
const blocks = [...shell.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
if (blocks.length === 0) fail('index.html: no JSON-LD — the page says nothing a machine can index');
for (const [, json] of blocks) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed['@context'] || !(parsed['@type'] || parsed['@graph'])) {
      fail('index.html: a JSON-LD block has no @context and no @type/@graph');
    }
  } catch {
    fail('index.html: a JSON-LD block does not parse');
  }
}

// The no-JavaScript block is what a crawler that does not execute the bundle
// reads. Empty, or back to "you need JavaScript", and the page is invisible.
const noscript = shell.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
for (const required of ['<h1', 'href="/dates"', 'href="/privacy"', 'href="/about"']) {
  if (!noscript.includes(required)) fail(`index.html: <noscript> does not offer ${required}`);
}

/* ------------------------------------------------------------------ */
/* 2. The manifest                                                     */
/* ------------------------------------------------------------------ */

let manifest = null;
try {
  manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
} catch {
  fail('manifest.webmanifest: missing or not JSON');
}

if (manifest) {
  for (const key of ['name', 'short_name', 'start_url', 'display', 'background_color', 'theme_color']) {
    if (!manifest[key]) fail(`manifest.webmanifest: no ${key}`);
  }
  if (manifest.display !== 'standalone') {
    fail('manifest.webmanifest: display should be standalone — it is an app, not a tab');
  }
  const icons = manifest.icons ?? [];
  const sizes = new Set();
  for (const icon of icons) {
    if (!exists(icon.src)) {
      fail(`manifest.webmanifest: icon ${icon.src} does not exist`);
      continue;
    }
    const bytes = readFileSync(join(dist, icon.src.replace(/^\//, '')));
    const actual = pngSize(bytes);
    if (!actual) {
      fail(`manifest.webmanifest: ${icon.src} is not a PNG`);
      continue;
    }
    if (`${actual.width}x${actual.height}` !== icon.sizes) {
      fail(`manifest.webmanifest: ${icon.src} is ${actual.width}x${actual.height}, declared ${icon.sizes}`);
    }
    sizes.add(actual.width);
  }
  for (const size of [192, 512]) {
    if (!sizes.has(size)) fail(`manifest.webmanifest: no ${size}×${size} icon (needed to install)`);
  }
  if (!icons.some((icon) => (icon.purpose ?? '').includes('maskable'))) {
    fail('manifest.webmanifest: no maskable icon — Android will crop the mark');
  }

  // Long-press the installed icon: the three places worth going straight to.
  const shortcuts = manifest.shortcuts ?? [];
  if (shortcuts.length < 3) fail('manifest.webmanifest: no shortcuts — long-press has nowhere to go');
  for (const shortcut of shortcuts) {
    if (!shortcut.url?.startsWith('/')) fail(`manifest.webmanifest: shortcut ${shortcut.name} has no url`);
    const path = shortcut.url.replace(/^\//, '');
    // App routes have no file; the shell serves them. Only page routes must exist.
    if (path && !resolves(shortcut.url) && !['calendar', 'dates', 'explore'].includes(path)) {
      fail(`manifest.webmanifest: shortcut ${shortcut.name} points at ${shortcut.url}, which is nothing`);
    }
  }
  notes.push(`${icons.length} icons, installable`);
}

/* ------------------------------------------------------------------ */
/* 3. The service worker                                               */
/* ------------------------------------------------------------------ */

let worker = '';
try {
  worker = readFileSync(join(dist, 'sw.js'), 'utf8');
} catch {
  fail('sw.js: missing — the app would not open offline');
}

if (worker) {
  if (/__MTD_[A-Z]+__/.test(worker)) fail('sw.js: still contains a build placeholder');
  const version = worker.match(/const VERSION = '([0-9a-f]{8,})'/);
  if (!version) fail('sw.js: no version stamp, so a deploy could never invalidate the cache');

  const precache = worker.match(/const PRECACHE = (\[[^\]]*\]);/s);
  if (!precache) {
    fail('sw.js: no precache list');
  } else {
    const urls = JSON.parse(precache[1]);
    if (urls.length < 5) fail(`sw.js: only ${urls.length} files precached`);
    for (const url of urls) {
      if (!exists(url)) fail(`sw.js: precaches ${url}, which is not in the deployment`);
    }
    // Every page must be reachable offline, not only the shell.
    for (const page of [
      '/index.html',
      '/about.html',
      '/privacy.html',
      '/terms.html',
      '/support.html',
      '/delete-account.html',
    ]) {
      if (!urls.includes(page)) fail(`sw.js: ${page} is not cached, so it fails offline`);
    }
    notes.push(`${urls.length} files offline, version ${version?.[1] ?? '?'}`);
  }

  const pages = worker.match(/const PAGES = (\{[^}]*\});/s);
  if (!pages) fail('sw.js: no page map');
  else if (!JSON.parse(pages[1])['/privacy']) fail('sw.js: /privacy is not mapped to its file');
}

/* ------------------------------------------------------------------ */
/* 4. The pages beside the app                                         */
/* ------------------------------------------------------------------ */

const pagesOnDisk = readdirSync(dist).filter((name) => name.endsWith('.html'));
for (const name of [
  '404.html',
  'about.html',
  'privacy.html',
  'terms.html',
  'support.html',
  'delete-account.html',
  'dates.html',
]) {
  if (!pagesOnDisk.includes(name)) fail(`${name}: missing from the deployment`);
}

// Files a crawler asks for by name. They are copied from `site/`, which is the
// only reason they exist, and a deployment without them is a site that cannot be
// indexed properly even though every page in it is fine.
for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
  if (!existsSync(join(dist, file))) fail(`${file}: missing from the deployment`);
}

if (!existsSync(join(dist, '.well-known', 'security.txt'))) {
  fail('.well-known/security.txt: not copied into the deployment, so the address in it cannot be found');
}

for (const name of pagesOnDisk) {
  const html = readFileSync(join(dist, name), 'utf8');
  for (const url of localUrls(html)) {
    // `/` is the app, served by the shell; the static pages link to it.
    if (url === '/') continue;
    if (!resolves(url)) fail(`${name}: ${url} resolves to nothing`);
  }
  if (name !== 'index.html' && !html.includes('href="/"')) {
    fail(`${name}: no link to the app at /`);
  }
}

/* ------------------------------------------------------------------ */
/* 5. Nothing that needs a server the product does not have            */
/* ------------------------------------------------------------------ */

const files = [];
(function walk(dir, prefix = '') {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) walk(join(dir, entry.name), rel);
    else files.push(rel);
  }
})(dist);

for (const file of files.filter((f) => extname(f) === '.html')) {
  const html = readFileSync(join(dist, file), 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="(http:\/\/[^"]*)"/g)) {
    fail(`${file}: ${url} — the deployment is HTTPS only`);
  }
}

const totalBytes = files.reduce((sum, file) => sum + statSync(join(dist, file)).size, 0);
notes.push(`${files.length} files, ${(totalBytes / 1024 / 1024).toFixed(1)} MB`);

/* ------------------------------------------------------------------ */
/* 6. Payload budget                                                   */
/* ------------------------------------------------------------------ */

/**
 * What a phone downloads before it can show anything, measured compressed.
 *
 * The catalogue grew from 48 records to 597 on 2026-12-10 and took the shell
 * from ~215 KB to ~366 KB gzip. That is affordable once — the worker caches it
 * and the app then works offline forever — but it is the kind of number that
 * doubles while nobody looks, so it gets a ceiling now:
 *
 *   shell  ≤ 420 KB gzip   (index.js, the whole app including the catalogue)
 *   /dates ≤ 100 KB gzip   (the generated page, which a crawler reads)
 *
 * Trimming is the next lever, not raising these: the catalogue is one flat array
 * today, and a lazy chunk for it is worth roughly 150 KB of the shell.
 */
function gzipSize(file) {
  return gzipSync(readFileSync(join(dist, file)), { level: 9 }).length;
}

const bundles = files.filter((file) => file.endsWith('.js') && file.includes('/_expo/static/js/web/'));
const biggest = bundles.sort((a, b) => gzipSize(b) - gzipSize(a))[0];
if (biggest) {
  const size = gzipSize(biggest);
  notes.push(`shell ${Math.round(size / 1024)} KB gzip`);
  if (size > 420 * 1024) fail(`${biggest}: ${Math.round(size / 1024)} KB gzip — over the 420 KB budget`);
  // A number that only appears in a ledger nobody reads is not a gate; this one
  // fails a build that doubles it, and says what to do about it.
  if (size > 380 * 1024) {
    notes.push('  (within 10% of the ceiling — the catalogue wants a lazy chunk)');
  }
}

if (existsSync(join(dist, 'dates.html'))) {
  const size = gzipSize('dates.html');
  notes.push(`dates page ${Math.round(size / 1024)} KB gzip`);
  // Raised from 60 KB on 2026-12-10 when /dates grew to 1,049 records over 245
  // countries — one page carrying the whole catalogue. The next structural move is
  // not a bigger page but **one page per country** (`/dates/nigeria`), which is
  // both smaller and better for the question people actually search.
  if (size > 100 * 1024) fail(`dates.html: ${Math.round(size / 1024)} KB gzip — over the 100 KB budget`);
}

/* ------------------------------------------------------------------ */
/* 7. Report                                                           */
/* ------------------------------------------------------------------ */

for (const note of notes) console.log(`   ${note}`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log('\nWeb check passed. The deployment opens, installs and works offline.');
