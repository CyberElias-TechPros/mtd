/**
 * The site's gate. No dependencies, no build, runs in a second.
 *
 * The deployment is two things in one output: the app at `/`, and these pages
 * beside it at their own paths. So this file checks the pages as pages, and
 * checks the handful of facts that keep the two halves telling the same story.
 *
 * A static page is easy to get wrong in ways nobody notices until a store
 * reviewer does: a broken internal link, a page with no canonical URL, a claim
 * the CSP would break, a policy that disagrees with the copy inside the app.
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

// `/` belongs to the app, not to a page here. `apps/mobile/scripts/build-web.mjs`
// copies these files next to the exported app and lets the shell keep the root.
if (routes.has('/')) fail('site/ has an index.html, but the app owns `/` — the story lives at /about');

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

  /*
   * JSON-LD is inert data. The one executable third-party script permitted is
   * the exact AdSense loader on the public information pages; every other
   * executable script, inline handler and javascript: URL remains a failure.
   */
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>/gi)];
  const hasAdsense = page !== '404.html' && page !== 'index.html';
  const adsenseTags = scriptTags.filter(([, attributes]) =>
    attributes.includes('src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9117572925263537"'),
  );
  if (hasAdsense && adsenseTags.length !== 1) fail(`${page}: expected exactly one AdSense loader with the configured publisher ID`);
  if (!hasAdsense && adsenseTags.length) fail(`${page}: AdSense must not load on the app shell or 404 page`);
  for (const [tag, attributes] of scriptTags) {
    if (/type="application\/ld\+json"/i.test(attributes)) continue;
    if (attributes.includes('src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9117572925263537"')
        && /\basync\b/.test(attributes) && /crossorigin="anonymous"/.test(attributes)) continue;
    fail(`${page}: unexpected executable <script> (${tag.slice(0, 60)})`);
  }
  if (/src\s*=\s*["'][^"']*javascript:/i.test(html)) fail(`${page}: a javascript: URL`);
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

  // Structured data: present, parseable, and describing this page rather than
  // some other one. A block that does not parse is worse than none, because it
  // reads as "we tried" while a machine gets nothing.
  if (indexable) {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    if (blocks.length === 0) fail(`${page}: no JSON-LD — nothing for a search engine to index beyond text`);

    let types = [];
    for (const [, json] of blocks) {
      try {
        const parsed = JSON.parse(json);
        const nodes = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
        for (const node of nodes) {
          if (!node['@context'] && !parsed['@context']) fail(`${page}: a JSON-LD node has no @context`);
          if (node['@type']) types.push(node['@type']);
          if (node.url && !String(node.url).startsWith('https://mtd.name.ng')) {
            fail(`${page}: JSON-LD url is not on mtd.name.ng (${node.url})`);
          }
        }
      } catch {
        fail(`${page}: a JSON-LD block does not parse`);
      }
    }

    // The page has to be described, not just decorated: a breadcrumb alone does
    // not say what the page is.
    if (!types.some((type) => type !== 'BreadcrumbList')) {
      fail(`${page}: JSON-LD has only a breadcrumb, so it never says what the page is`);
    }
  }
}

/* ---------------------------------------------------------------- */
/* 1b. What machines read that people do not                          */
/* ---------------------------------------------------------------- */

const robots = readFileSync(join(root, 'robots.txt'), 'utf8');
for (const crawler of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
  if (!robots.includes(crawler)) fail(`robots.txt: ${crawler} is not named, so an assistant has to guess`);
}
if (!robots.includes('Sitemap: https://mtd.name.ng/sitemap.xml')) fail('robots.txt: no sitemap');
if (/^Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt: disallows everything');

const llms = readFileSync(join(root, 'llms.txt'), 'utf8');
if (!llms.startsWith('# ')) fail('llms.txt: must open with an H1 (the convention, and the only parse there is)');
if (!/^> /m.test(llms)) fail('llms.txt: no summary blockquote under the title');
for (const page of routes.keys()) {
  if (page === '/' || page === '/404') continue;
  if (!llms.includes(`https://mtd.name.ng${page}`)) fail(`llms.txt: does not mention ${page}`);
}
if (!llms.includes('support@mtd.name.ng')) fail('llms.txt: no contact address');

// The dates page is generated from the app's catalogue; a hand edit would be a
// second source of truth for the one thing this site is quoted for.
const dates = readFileSync(join(root, 'dates.html'), 'utf8');
if (!/generated from the app/i.test(dates)) fail('dates.html: not the generated page');
if (/\sstyle\s*=/i.test(dates)) fail('dates.html: inline style');
if (!dates.includes('application/ld+json')) fail('dates.html: no structured data');

/* ---------------------------------------------------------------- */
/* 2. Internal links resolve                                         */
/* ---------------------------------------------------------------- */

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  const links = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)].map((match) => match[1]);

  for (const link of new Set(links)) {
    if (link === '/') continue; // the app's root, served by the same deployment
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
/* 3b. The site is honest about what the web build cannot do          */
/* ---------------------------------------------------------------- */

const about = readFileSync(join(root, 'about.html'), 'utf8');
if (!about.includes('href="/"')) fail('about.html: no link into the app at `/`');
if (!/browser/i.test(about)) fail('about.html: never mentions that it runs in the browser');
if (!/reminder/i.test(about)) fail('about.html: does not say that reminders need the phone app');

// Every page should offer the way in, not only the way to the paperwork.
for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  if (page !== '404.html' && !html.includes('href="/"')) {
    fail(`${page}: no link to the app at / — a visitor should never be stuck in the legal pages`);
  }
}

/* ---------------------------------------------------------------- */
/* 4. Deployment hygiene                                             */
/* ---------------------------------------------------------------- */

/*
 * The headers live with the app, because that is the deployment these pages
 * ship inside. Checked here anyway: the pages are the reason the policy matters,
 * and a header edited during app work can quietly loosen them.
 */
const adsTxt = readFileSync(join(root, 'ads.txt'), 'utf8').trim();
const webBuild = readFileSync(join(repo, 'apps/mobile/scripts/build-web.mjs'), 'utf8');
if (webBuild.includes('adsbygoogle.js') || webBuild.includes('ca-pub-9117572925263537')) {
  fail('build-web.mjs: AdSense must not be injected into the app shell');
}
if (adsTxt !== 'google.com, pub-9117572925263537, DIRECT, f08c47fec0942fa0') {
  fail('ads.txt: missing the AdSense seller declaration for the configured publisher ID');
}
const vercel = JSON.parse(readFileSync(join(repo, 'apps/mobile/vercel.json'), 'utf8'));
const headerRows = (vercel.headers ?? []).flatMap((rule) => rule.headers ?? []);
const cspRules = (vercel.headers ?? []).filter((rule) =>
  (rule.headers ?? []).some((header) => header.key === 'Content-Security-Policy'),
);
const appCsp = cspRules.find((rule) => rule.source.includes('?!about'))?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
const adsCsp = cspRules.find((rule) => rule.source.startsWith('/(about|privacy'))?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
if (!appCsp.includes("script-src 'self'")) fail('vercel.json: app scripts must stay same-origin');
if (appCsp.includes('googlesyndication.com')) fail('vercel.json: AdSense origins must not be allowed by the app policy');
if (appCsp.includes("script-src 'self' 'unsafe-inline'")) fail('vercel.json: no inline scripts in the app policy');
if (!appCsp.includes("style-src 'self'")) fail('vercel.json: the app CSP must allow its stylesheet');
if (!adsCsp.includes('https://pagead2.googlesyndication.com') || !adsCsp.includes('frame-src')) {
  fail('vercel.json: ad-page CSP must allow AdSense scripts and frames');
}
if (!appCsp.includes('frame-ancestors') || !adsCsp.includes('frame-ancestors')) {
  fail('vercel.json: nothing should be able to frame the app or information pages');
}
if (!appCsp.includes("default-src 'self'") || !appCsp.includes("object-src 'none'")) fail('vercel.json: app CSP needs restrictive default-src and object-src');
if (!adsCsp.includes("object-src 'none'")) fail('vercel.json: ad-page CSP must block plugin objects');
for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'Strict-Transport-Security']) {
  if (!headerRows.some((header) => header.key === key)) fail(`vercel.json: missing ${key}`);
}
if (!vercel.rewrites?.length) fail('vercel.json: the app needs a rewrite or every screen 404s');

/*
 * The rewrite sends everything that is not on its exclusion list to the app
 * shell. A static page missing from that list is served as the app instead of
 * itself — which is how 404.html became unreachable — so every real route is
 * checked against it rather than assumed to be listed.
 */
const rewriteBlob = JSON.stringify(vercel.rewrites);
for (const [, page] of routes) {
  const route = page === 'index.html' ? null : page.replace(/\.html$/, '');
  if (route === null || route === '404') continue;
  if (!rewriteBlob.includes(route)) fail(`vercel.json: the rewrite does not exclude /${route}, so it serves the app instead`);
}
const rewriteSource = vercel.rewrites?.[0]?.source ?? '';
if (!rewriteSource.includes('.well-known') || !rewriteSource.includes('ads')) {
  fail('vercel.json: /.well-known/security.txt or /ads.txt is rewritten to the app shell and cannot be read');
}

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
for (const route of ['/', '/about', '/dates', '/privacy', '/support', '/delete-account', '/terms']) {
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
