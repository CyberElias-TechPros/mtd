/**
 * The site's gate. No dependencies, no build, runs in a second.
 *
 * Four static pages are easy to get wrong in ways nobody notices until a store
 * reviewer does: a broken internal link, a page with no canonical URL, a claim
 * that the CSP would break, or a policy that disagrees with the copy inside the
 * app. Each of those is checked here rather than trusted.
 *
 *   node site/scripts/check.mjs
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..');

const failures = [];
const notes = [];

function fail(message) {
  failures.push(message);
}

function note(message) {
  notes.push(message);
}

/** Every HTML page, plus the paths Vercel will serve them at (cleanUrls). */
const pages = readdirSync(root)
  .filter((file) => file.endsWith('.html'))
  .sort();

const routes = new Map();
for (const page of pages) {
  const route = page === 'index.html' ? '/' : page === '404.html' ? '/404' : `/${page.replace(/\.html$/, '')}`;
  routes.set(route, page);
}

if (!pages.includes('404.html')) fail('no 404.html: a mistyped address should not hit a bare browser error');

/* ---------------------------------------------------------------- */
/* 1. Every page is complete                                         */
/* ---------------------------------------------------------------- */

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');

  // The 404 is deliberately not indexable and has no canonical URL: it is the
  // page you get when the address was wrong, so pointing search engines at it
  // would be a mistake. Everything else must be complete.
  const indexable = page !== '404.html';

  for (const required of [
    '<title>',
    'lang="en-GB"',
    'href="/styles.css"',
    'id="main"',
    ...(indexable ? ['name="description"'] : []),
  ]) {
    if (!html.includes(required)) fail(`${page}: missing ${required}`);
  }

  if (!/name="viewport"/.test(html)) fail(`${page}: no viewport meta — the page would be unzoomed on a phone`);

  // A store reviewer follows this URL; it must declare itself canonical.
  if (indexable) {
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!canonical) fail(`${page}: no canonical URL`);
    else if (!canonical.startsWith('https://mtd.name.ng')) fail(`${page}: canonical is not on mtd.name.ng (${canonical})`);
  }

  // The claim on the home page and in the footer is that there is no script.
  if (/<script\b/i.test(html)) fail(`${page}: contains a <script> — the site promises none, and the CSP blocks it`);
  if (/\son[a-z]+\s*=/i.test(html)) fail(`${page}: contains an inline event handler (onclick and friends)`);
  if (/\sstyle\s*=/i.test(html)) fail(`${page}: contains an inline style attribute — the CSP forbids it`);

  // An <img> without alt is an accessibility failure; there are none today, so
  // this is a tripwire for when one is added.
  for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
    if (!/\salt=/.test(tag)) fail(`${page}: <img> without alt: ${tag.slice(0, 80)}`);
  }

  if (!html.includes('href="mailto:support@mtd.name.ng"')) {
    fail(`${page}: does not offer the support address`);
  }
}

/* ---------------------------------------------------------------- */
/* 2. Internal links resolve                                         */
/* ---------------------------------------------------------------- */

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  const links = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)].map((match) => match[1]);

  for (const link of new Set(links)) {
    if (link === '/') continue;
    const candidate = pathForRoute(link);
    if (!candidate) fail(`${page}: link to ${link} has no file behind it`);
  }
}

function pathForRoute(route) {
  if (routes.has(route)) return routes.get(route);
  const direct = join(root, route.replace(/^\//, ''));
  if (existsSync(direct) && !direct.endsWith('/')) return route;
  for (const extension of ['.html', '.png', '.css', '.txt', '.xml', '.ico']) {
    if (existsSync(`${direct}${extension}`)) return route;
  }
  return null;
}

/* ---------------------------------------------------------------- */
/* 3. The policy says what the code does                             */
/* ---------------------------------------------------------------- */

const privacy = readFileSync(join(root, 'privacy.html'), 'utf8');
const legal = readFileSync(join(repo, 'apps/mobile/src/content/legal.ts'), 'utf8');

/**
 * The in-app policy and the web policy are the same document in two places, so
 * the headings must match. A silent divergence — the app promising one thing and
 * the site another — is exactly the kind of error nobody would catch by reading.
 */
const appHeadings = [...legal.matchAll(/title:\s*'([^']+)'/g)].map((match) => match[1]);
if (appHeadings.length < 5) fail('legal.ts: expected the policy headings, found almost none');

/** Punctuation-blind, so "stores, and where" matches "stores and where". */
const plain = (text) => text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const privacyPlain = plain(privacy);

for (const heading of appHeadings) {
  if (!privacyPlain.includes(plain(heading))) {
    fail(`privacy.html does not contain the app's section "${heading}"`);
  }
}

/** The repo's markdown copy must carry the same headings (GitHub readers). */
const repoPolicy = readFileSync(join(repo, 'PRIVACY.md'), 'utf8');
const repoPlain = plain(repoPolicy);
for (const heading of appHeadings) {
  if (!repoPlain.includes(plain(heading))) {
    fail(`PRIVACY.md does not contain the app's section "${heading}"`);
  }
}

/** Claims that must not drift away from the truth. */
const mustSay = [
  ['nothing is collected', 'the policy must open by saying nothing is collected'],
  ['no analytics', 'the policy must state there is no analytics'],
  ['delete all personal dates', 'the policy must name the delete control as the app labels it'],
  ['support@mtd.name.ng', 'the policy must give a contact address'],
];
for (const [phrase, why] of mustSay) {
  if (!privacy.toLowerCase().includes(phrase)) fail(`privacy.html: ${why}`);
}

/* ---------------------------------------------------------------- */
/* 4. Deployment hygiene                                             */
/* ---------------------------------------------------------------- */

const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const csp = vercel.headers?.[0]?.headers?.find((header) => header.key === 'Content-Security-Policy')?.value ?? '';
if (!csp.includes("default-src 'none'")) fail('vercel.json: the CSP should start from default-src none');
if (!csp.includes("style-src 'self'")) fail('vercel.json: the CSP must allow the site stylesheet');

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
for (const route of ['/', '/privacy', '/support', '/terms']) {
  const loc = route === '/' ? 'https://mtd.name.ng/' : `https://mtd.name.ng${route}`;
  if (!sitemap.includes(`<loc>${loc}</loc>`)) fail(`sitemap.xml: missing ${loc}`);
}

/**
 * The manifest the app declares is the one the app store reads. It must not
 * claim tracking, and it must not claim collection, because neither happens.
 */
const appJson = JSON.parse(readFileSync(join(repo, 'apps/mobile/app.json'), 'utf8'));
const manifest = appJson.expo?.ios?.privacyManifests;
if (manifest && manifest.NSPrivacyTracking !== false) fail('app.json: NSPrivacyTracking must be false');
if (manifest && (manifest.NSPrivacyCollectedDataTypes ?? []).length > 0) {
  fail('app.json: the app collects nothing, so NSPrivacyCollectedDataTypes must stay empty');
}

/* ---------------------------------------------------------------- */
/* 5. Report                                                         */
/* ---------------------------------------------------------------- */

note(`${pages.length} pages: ${pages.join(', ')}`);
note(`${routes.size} routes, ${privacy.length.toLocaleString('en-GB')} bytes of policy`);

for (const message of notes) console.log(`  ${message}`);

if (failures.length > 0) {
  console.error(`\n${failures.length} problem${failures.length === 1 ? '' : 's'}:`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}

console.log(`\nSite check passed. ${routes.size} routes, all links resolve, policy matches the app.`);
