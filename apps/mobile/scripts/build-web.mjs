/**
 * Builds `mtd.name.ng` — the app and its pages, in one deployment.
 *
 * The product is one codebase: React Native for the phone, React Native Web for
 * the browser. The same screens, the same domain rules, the same store contract
 * (SQLite on a phone, `localStorage` in a browser). So the website is not a
 * brochure about the app — it *is* the app, served at `/`, with the privacy
 * policy, terms and support pages beside it at their own URLs.
 *
 * Two things this script exists to get right, both of which are invisible until
 * they are wrong:
 *
 *  1. **The app owns `/`, and the static pages keep their paths.** Export first,
 *     then copy the pages in. Vercel serves an existing file before it applies a
 *     rewrite, so `/privacy` is the policy and `/calendar` falls through to the
 *     app's single-page shell.
 *  2. **The shell has to be worth arriving at.** A bare `index.html` with a
 *     `<noscript>` apology is what a crawler, a link preview and a slow phone all
 *     see first. It gets a real title, description, Open Graph tags, a paper
 *     background and a way out for anyone without JavaScript.
 *
 * Run with `npm run build:web`. Vercel runs exactly this.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = join(appRoot, '..', '..');
const siteRoot = join(repoRoot, 'site');
const out = join(appRoot, 'dist');

if (!existsSync(join(siteRoot, 'privacy.html'))) {
  console.error(`site/ is missing at ${siteRoot}; the deployment needs its pages.`);
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

console.log('› exporting the app for web');
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist'], {
  cwd: appRoot,
  stdio: 'inherit',
  env: { ...process.env, CI: '1' },
});

console.log('› copying the pages beside it');
/** Pages and their assets. `index.html` is the app's, so the site has none. */
for (const entry of readdirSync(siteRoot, { withFileTypes: true })) {
  // `.well-known/` is content — `security.txt` is a spec'd location, not a page,
  // and it has to keep its directory to be found at all.
  if (entry.isDirectory() && entry.name !== '.well-known') continue; // scripts/ is tooling
  if (entry.name === 'README.md' || entry.name === 'vercel.json') continue;
  cpSync(join(siteRoot, entry.name), join(out, entry.name), { recursive: entry.isDirectory() });
}

console.log('› dressing the shell');
const shellPath = join(out, 'index.html');
let shell = readFileSync(shellPath, 'utf8');

/**
 * What the app is, for a machine.
 *
 * `SoftwareApplication` rather than `Product`: there is no price, no seller and
 * no rating, and inventing any of those is how sites get their rich results
 * removed. `WebSite` and `Organization` sit beside it so a search engine can tie
 * the page, the publisher and the app together.
 */
function structuredData() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Mark The Date',
      url: 'https://mtd.name.ng/',
      inLanguage: 'en-GB',
      description: 'A calendar for birthdays, anniversaries and public observances, kept on your own device.',
      publisher: { '@type': 'Organization', name: 'Mark The Date', url: 'https://mtd.name.ng/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Mark The Date',
      url: 'https://mtd.name.ng/',
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Android, Web',
      browserRequirements: 'Requires JavaScript in a browser; the Android app does not.',
      inLanguage: 'en-GB',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
      description:
        'Birthdays, anniversaries and public holidays in one calendar. Reminders are scheduled ' +
        'by your own device. No account, no analytics, no advertising.',
      featureList: [
        'Personal dates with yearly, monthly, weekly or one-off rules',
        'Public holidays and observances for 235 countries, each with a cited source',
        'Reminders delivered by the phone itself, at an hour you choose',
        'Offline: works with no network at all',
        'Optional encrypted backup that the server cannot read',
      ],
      publisher: { '@type': 'Organization', name: 'Mark The Date', url: 'https://mtd.name.ng/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Mark The Date',
      url: 'https://mtd.name.ng/',
      logo: 'https://mtd.name.ng/icon-1024.png',
      email: 'support@mtd.name.ng',
      sameAs: ['https://github.com/CyberElias-TechPros/mtd'],
    },
  ];
}

const description =
  'Birthdays, anniversaries and public observances in one calendar. No account, no sync, ' +
  'nothing uploaded — your dates stay on your own device.';

const head = [
  `<meta name="description" content="${description}" />`,
  '<meta name="theme-color" content="#FDF8F4" media="(prefers-color-scheme: light)" />',
  '<meta name="theme-color" content="#12100F" media="(prefers-color-scheme: dark)" />',
  '<meta property="og:type" content="website" />',
  '<meta property="og:site_name" content="Mark The Date" />',
  '<meta property="og:title" content="Mark The Date" />',
  `<meta property="og:description" content="${description}" />`,
  '<meta property="og:url" content="https://mtd.name.ng/" />',
  '<meta property="og:image" content="https://mtd.name.ng/og.png" />',
  '<meta property="og:image:width" content="1200" />',
  '<meta property="og:image:height" content="630" />',
  '<meta property="og:image:alt" content="Mark The Date — the dates that matter, kept on your device." />',
  '<meta name="twitter:card" content="summary_large_image" />',
  '<meta name="twitter:title" content="Mark The Date — the dates that matter" />',
  `<meta name="twitter:description" content="${description}" />`,
  '<meta name="twitter:image" content="https://mtd.name.ng/og.png" />',
  '<meta name="twitter:image:alt" content="Mark The Date — the dates that matter, kept on your device." />',
  '<meta name="author" content="Mark The Date" />',
  '<meta property="og:locale" content="en_GB" />',
  // One directive, no tricks: the page is the same for a crawler and a person.
  '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1" />',
  // A plain-text summary for readers that do not run JavaScript, which is where
  // most assistants stop. It costs one file and it is the only document on the
  // site written for them rather than for a person.
  '<link rel="alternate" type="text/plain" href="/llms.txt" title="A plain-text summary for language models" />',
  '<link rel="manifest" href="/manifest.webmanifest" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="Mark The Date" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="format-detection" content="telephone=no" />',
  // Registered from a file, not an inline script: the CSP refuses inline scripts.
  '<script src="/sw-register.js" defer></script>',
  // Structured data, which is inert: nothing executes it, the CSP does not apply
  // to it, and it is the only part of this page a search engine can read without
  // running the app. Describes the product, the site and the publisher.
  `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': structuredData(),
  })}</script>`,
  '<link rel="canonical" href="https://mtd.name.ng/" />',
  '<link rel="apple-touch-icon" href="/mark-512.png" />',
  // Paper before the first frame, in either scheme. The app paints over it.
  '<style id="mtd-boot">html,body{background:#FDF8F4;margin:0}@media (prefers-color-scheme:dark){html,body{background:#12100F}}</style>',
].join('\n    ');

shell = shell.replace('<html lang="en">', '<html lang="en-GB">');
// Expo's template writes `httpEquiv`, which HTML ignores: it is `http-equiv`.
shell = shell.replace('httpEquiv="X-UA-Compatible"', 'http-equiv="X-UA-Compatible"');
// The app is full-bleed on a phone; `viewport-fit=cover` lets the canvas reach
// the notch instead of leaving two bands of paper above and below it.
shell = shell.replace(
  'content="width=device-width, initial-scale=1, shrink-to-fit=no"',
  'content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"',
);
shell = shell.replace('<title>Mark The Date</title>', '<title>Mark The Date — the dates that matter</title>');
shell = shell.replace(
  '<link rel="icon" href="/favicon.ico"/></head>',
  `<link rel="icon" href="/favicon.ico"/>\n    ${head}\n  </head>`,
);

/*
 * The no-JavaScript answer, which is also the answer a crawler that does not
 * execute the bundle will read. It used to say "this calendar needs JavaScript"
 * and stop — true, and useless. It now describes the product, names the dates it
 * knows, and offers the pages that do work without the bundle, because that is
 * what somebody who arrived from a search result actually needs.
 *
 * Inline styles are deliberate: `noscript` renders before the bundle's stylesheet
 * exists, and the deployment's CSP allows inline styles.
 */
const link = (href, text) => `<a href="${href}" style="color:#7C2B16">${text}</a>`;
const noscriptHtml = [
  '<noscript>',
  '      <div style="max-width:44rem;margin:9vh auto;padding:0 24px;font-family:Georgia,serif;color:#1D1613">',
  '        <p style="font-family:ui-monospace,monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#6B5750;margin:0 0 10px">Mark The Date</p>',
  '        <h1 style="font-size:34px;line-height:1.15;margin:0 0 14px">The dates that matter, kept on your own device.</h1>',
  '        <p style="font-family:system-ui,sans-serif;line-height:1.65;color:#4A3A34;margin:0 0 14px">',
  '          Birthdays, anniversaries and the days you would rather not forget, alongside public',
  '          holidays and observances from 235 countries. Reminders are scheduled by your phone,',
  '          not by a server. No account, no analytics, no advertising.',
  '        </p>',
  '        <p style="font-family:system-ui,sans-serif;line-height:1.65;color:#4A3A34;margin:0 0 14px">',
  '          <strong>The app itself needs JavaScript.</strong> These pages do not, and they explain',
  '          the rest:',
  '        </p>',
  '        <ul style="font-family:system-ui,sans-serif;line-height:1.9;color:#4A3A34;padding-left:20px;margin:0">',
  `          <li>${link('/dates', 'Every public holiday and observance, dated for 2027 and 2028')}</li>`,
  `          <li>${link('/about', 'What this is, and what it deliberately is not')}</li>`,
  `          <li>${link('/privacy', 'The privacy policy: what leaves a device, and when')}</li>`,
  `          <li>${link('/support', 'Why a reminder might not arrive')}</li>`,
  `          <li>${link('/delete-account', 'How to delete an account, with or without the app')}</li>`,
  '        </ul>',
  '        <p style="font-family:system-ui,sans-serif;line-height:1.65;color:#6B5750;margin:18px 0 0;font-size:14px">',
  '          Or write to <a href="mailto:support@mtd.name.ng" style="color:#7C2B16">support@mtd.name.ng</a>.',
  '        </p>',
  '      </div>',
  '    </noscript>',
].join('\n    ');

shell = shell.replace('<noscript> You need to enable JavaScript to run this app. </noscript>', noscriptHtml);

if (!shell.includes('meta name="description"')) {
  console.error('The exported shell did not have the shape this script expects; check expo export output.');
  process.exit(1);
}

writeFileSync(shellPath, shell);

/* ------------------------------------------------------------------ */
/* The offline layer, generated from what is actually in the output.   */
/* ------------------------------------------------------------------ */

console.log('› installing the offline layer');

const webRoot = join(appRoot, 'web');
for (const name of ['manifest.webmanifest', 'sw-register.js']) {
  const source = join(webRoot, name);
  if (!existsSync(source)) {
    console.error(`web/${name} is missing; the deployment needs it.`);
    process.exit(1);
  }
  cpSync(source, join(out, name));
}

/** Every file in the deployment, as a URL path. */
function walk(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = `${prefix}/${entry.name}`;
    return entry.isDirectory() ? walk(join(dir, entry.name), rel) : [rel];
  });
}

// The worker and its registration are never served from the cache, so they are
// not precached — a cached worker cannot update itself.
const NOT_CACHED = new Set(['/sw.js', '/sw-register.js']);
const urls = walk(out)
  .map((file) => file.replace(/\/+/g, '/'))
  .filter((url) => !NOT_CACHED.has(url))
  .sort();

/**
 * The version is a hash of the output itself. A build that changes one page
 * changes the cache name, which is what makes activation delete the old one —
 * so a deploy cannot leave a browser serving last week's bundle behind a shell
 * that no longer references it.
 */
const digest = createHash('sha256');
for (const url of urls) {
  digest.update(url);
  digest.update(readFileSync(join(out, url)));
}
const version = digest.digest('hex').slice(0, 12);

const PAGES = {
  '/': '/index.html',
  '/about': '/about.html',
  '/privacy': '/privacy.html',
  '/terms': '/terms.html',
  '/support': '/support.html',
  '/delete-account': '/delete-account.html',
  '/404': '/404.html',
};

const worker = readFileSync(join(webRoot, 'sw.js'), 'utf8')
  .replaceAll('__MTD_VERSION__', version)
  .replace('__MTD_PAGES__', JSON.stringify(PAGES))
  .replace('__MTD_PRECACHE__', JSON.stringify(urls));

if (/__MTD_[A-Z]+__/.test(worker)) {
  console.error('sw.js still has a placeholder in it; refusing to ship a worker that cannot work.');
  process.exit(1);
}
writeFileSync(join(out, 'sw.js'), worker);

const shellWritten = readFileSync(shellPath, 'utf8');
for (const needle of ['rel="manifest"', 'sw-register.js', 'og.png', 'viewport-fit=cover']) {
  if (!shellWritten.includes(needle)) {
    console.error(`the shell is missing ${needle}`);
    process.exit(1);
  }
}

console.log(`› offline: ${urls.length} files cached as mtd-${version}`);
console.log(`› preview: node site/scripts/serve.mjs 4173 apps/mobile/dist`);

const pages = readdirSync(out)
  .filter((name) => name.endsWith('.html') && name !== 'index.html')
  .map((name) => `/${name.replace(/\.html$/, '')}`)
  .sort();
console.log(`› deployed shape: the app at /, pages at ${pages.join(' ')}`);
