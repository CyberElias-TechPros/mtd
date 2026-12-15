/**
 * Generates `site/dates.html`: every observance the app ships, dated.
 *
 * Why a page and not just the app: the questions people actually type are
 * "when is Easter 2027", "public holidays in Nigeria 2027", "is Boxing Day on a
 * Monday". The app answers them for a person who already installed it. A static
 * page answers them for someone who has never heard of it — and it is the only
 * part of this product that can be found by a search engine or quoted by an
 * assistant, because the app itself is a client-side render with no URLs.
 *
 * Why generated: the dates must come from the same rules the app uses. A hand
 * written list would be right in the year it was written and wrong afterwards,
 * and the app's whole claim about dates is that they are computed rules, not
 * stored strings. `--check` re-renders and compares, so a page that drifts from
 * the catalogue fails CI.
 *
 *   npm run dates:page          # write site/dates.html
 *   npm run dates:check         # fail if it is out of date
 *
 * The years are fixed rather than "next year": a file that changes on 1 January
 * cannot be verified against itself, and the catalogue is imported for these two
 * years (see `catalogue/generated.json`).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BUNDLED_OBSERVANCES, countryLabel } from '../src/content/catalogue.ts';
import { occurrenceInYear } from '../src/domain/observance.ts';
import type { Observance } from '../src/domain/observance.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const OUT = join(root, '..', '..', 'site', 'dates.html');

/** The two years the page covers, and the only place they are named. */
const YEARS = [2027, 2028] as const;
const UPDATED = '2026-12-10';

const SITE = 'https://mtd.name.ng';

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const longDate = (iso: string): string =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`));

const shortDate = (iso: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${iso}T12:00:00Z`),
  );

/** A record's date in a year, or null when the calendar is one we do not compute. */
const dateIn = (record: Observance, year: number): string | null => occurrenceInYear(record.dateRule, year);

/** International first, then countries by name; inside a group, by date. */
function groups(records: readonly Observance[]): { key: string; title: string; rows: Observance[] }[] {
  const international = records.filter((record) => record.scope === 'international');
  const byCountry = new Map<string, Observance[]>();
  for (const record of records) {
    if (record.scope === 'international') continue;
    for (const code of record.countries) {
      const list = byCountry.get(code) ?? [];
      list.push(record);
      byCountry.set(code, list);
    }
  }

  const sortRows = (rows: Observance[]) =>
    [...rows].sort((a, b) => {
      const aDate = dateIn(a, YEARS[0]) ?? '9999-12-31';
      const bDate = dateIn(b, YEARS[0]) ?? '9999-12-31';
      return aDate.localeCompare(bDate) || a.name.localeCompare(b.name);
    });

  return [
    { key: 'international', title: 'Dates observed everywhere', rows: sortRows(international) },
    ...[...byCountry.entries()]
      .map(([code, rows]) => ({ key: code, title: countryLabel(code), rows: sortRows(rows), code }))
      .sort((a, b) => a.title.localeCompare(b.title)),
  ];
}

function row(record: Observance): string {
  const dates = YEARS.map((year) => {
    const iso = dateIn(record, year);
    // Two different absences, and they are not the same sentence: a lunar
    // calendar we cannot compute, versus a fifth weekday that simply does not
    // exist in that year.
    if (!iso) {
      const label = record.dateRule.kind === 'lunar' ? 'Not computed' : 'Not this year';
      return `<td class="dates-none">${label}</td>`;
    }
    return `<td><time datetime="${iso}">${escape(longDate(iso))}</time></td>`;
  }).join('\n              ');

  const source = record.sources[0];
  const sourceCell = source
    ? `<a href="${escape(source.url)}" rel="noopener">${escape(source.name)}</a>
                <small class="muted">${escape(source.type)} · read ${escape(source.reviewed)}</small>`
    : '<small class="muted">No source</small>';

  return `            <tr>
              <th scope="row">
                ${escape(record.name)}
                <small class="muted">${escape(record.dateRuleText)}${
                  record.review === 'provisional' ? ' · provisional' : ''
                }</small>
              </th>
              ${dates}
              <td>${sourceCell}</td>
            </tr>`;
}

/**
 * The questions that bring people here, answered from the same rules the table
 * shows — so the short answer and the long one can never disagree.
 */
function quickAnswers(records: readonly Observance[]): string {
  const find = (predicate: (record: Observance) => boolean) => records.find(predicate);
  const easter = find((record) => record.id.includes('easter') && record.scope === 'international');
  const goodFriday = find((record) => record.id.includes('good-friday'));
  const orthodox = find((record) => record.id.includes('orthodox'));

  const items: string[] = [];
  const describe = (record: Observance | undefined) => {
    if (!record) return null;
    const dates = YEARS.map((year) => {
      const iso = dateIn(record, year);
      return iso ? `${shortDate(iso)} ${year}` : `not computed for ${year}`;
    });
    return `${escape(record.name)}: ${dates.join(' and ')}.`;
  };

  for (const record of [easter, goodFriday, orthodox]) {
    const sentence = describe(record);
    if (sentence) items.push(`<li>${sentence}</li>`);
  }

  const provisional = records.filter((record) => record.review === 'provisional').length;
  items.push(
    `<li>This page covers ${records.length} records across ${
      new Set(records.flatMap((record) => record.countries)).size
    } countries. ${provisional > 0 ? `${provisional} are marked provisional.` : 'All are reviewed.'}</li>`,
  );

  return items.join('\n            ');
}

function render(records: readonly Observance[]): string {
  const allCountries = [...new Set(records.flatMap((record) => record.countries))].sort();
  const blocked = records.filter((record) => YEARS.some((year) => dateIn(record, year) === null));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `Public holidays and observances, ${YEARS[0]}–${YEARS[1]}`,
    description:
      'Computed dates for national public holidays and international observances, each with the source an editor read and the rule that decides the date.',
    url: `${SITE}/dates`,
    temporalCoverage: `${YEARS[0]}/${YEARS[1]}`,
    spatialCoverage: allCountries.map((code) => ({ '@type': 'Country', name: countryLabel(code) })),
    creator: { '@type': 'Organization', name: 'Mark The Date', url: `${SITE}/` },
    isAccessibleForFree: true,
    license: `${SITE}/terms`,
    dateModified: UPDATED,
    variableMeasured: 'The date each observance falls on, in the Gregorian calendar',
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Mark The Date', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Dates', item: `${SITE}/dates` },
    ],
  };

  const sections = groups(records)
    .map(
      (group) => `        <section id="${group.key}">
          <h2>${escape(group.title)}</h2>
          <table class="dates-table">
            <caption class="muted">${escape(group.title)}: ${group.rows.length} record${
              group.rows.length === 1 ? '' : 's'
            }</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">${YEARS[0]}</th>
                <th scope="col">${YEARS[1]}</th>
                <th scope="col">Where this comes from</th>
              </tr>
            </thead>
            <tbody>
${group.rows.map(row).join('\n')}
            </tbody>
          </table>
        </section>`,
    )
    .join('\n\n');

  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Public holidays and observances in ${YEARS[0]} and ${YEARS[1]} — Mark The Date</title>
    <meta
      name="description"
      content="Every public holiday and observance in this app, dated for ${YEARS[0]} and ${YEARS[1]} — Easter, Thanksgiving, national days and ${allCountries.length} countries — each with the rule that decides it and the source it came from."
    />
    <link rel="canonical" href="${SITE}/dates" />
    <link rel="icon" href="/favicon.png" type="image/png" />
    <link rel="apple-touch-icon" href="/mark-512.png" />
    <link rel="stylesheet" href="/styles.css" />
    <link rel="alternate" type="text/plain" href="/llms.txt" title="A plain-text summary for language models" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Mark The Date" />
    <meta property="og:title" content="Public holidays and observances in ${YEARS[0]} and ${YEARS[1]}" />
    <meta
      property="og:description"
      content="Dated, sourced and computed — the same rules the app uses, on one page."
    />
    <meta property="og:url" content="${SITE}/dates" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="en_GB" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${SITE}/og.png" />
    <meta name="theme-color" content="#FDF8F4" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#12100F" media="(prefers-color-scheme: dark)" />
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
    <script type="application/ld+json">
${JSON.stringify(breadcrumb, null, 2)}
    </script>
  </head>
  <body>
    <a class="skip" href="#main">Skip to content</a>

    <header class="masthead">
      <div class="wrap">
        <a class="brand" href="/" aria-label="Mark The Date, home">
          <svg width="28" height="32" viewBox="0 0 30 34" aria-hidden="true" focusable="false">
            <path d="M5 33 V14 a10 10 0 0 1 20 0 V33" fill="none" stroke="currentColor" stroke-width="1.6" />
            <circle cx="15" cy="8" r="2.2" fill="#AF4326" />
          </svg>
          <span class="brand-text">
            <span class="brand-name">Mark The Date</span>
            <span class="brand-domain">mtd.name.ng</span>
          </span>
        </a>
        <nav class="nav" aria-label="Primary">
          <a class="nav-cta" href="/">Open the app</a>
          <a href="/about">About</a>
          <a href="/dates" aria-current="page">Dates</a>
          <a href="/privacy">Privacy</a>
          <a href="/support">Support</a>
          <a href="/terms">Terms</a>
        </nav>
      </div>
    </header>

    <main id="main">
      <div class="wrap">
        <section class="hero">
          <p class="eyebrow">${YEARS[0]} and ${YEARS[1]}</p>
          <h1>When is it, this year and next.</h1>
          <p class="lede">
            Every date the app ships, worked out from a rule rather than copied from a list: Easter
            from the computus, Thanksgiving from "the fourth Thursday", a national day from the law
            that fixes it. Each row names the source a person opened, and the ${blocked.length} records
            whose calendar we do not compute say so instead of guessing.
          </p>

          <h2>The short answers</h2>
          <ul class="answers">
            ${quickAnswers(records)}
          </ul>

          <p>
            <a href="/">Open the app</a> to have these turned into reminders, or
            <a href="/about">read what it is</a>. No account, no sync: a reminder is scheduled by your
            own phone.
          </p>
        </section>

${sections}
      </div>
    </main>

    <footer>
      <div class="wrap">
        <div class="footer-links">
          <a href="/">Open the app</a>
          <a href="/about">About</a>
          <a href="/dates">Dates</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/support">Support</a>
          <a href="/delete-account">Delete your account</a>
          <a href="mailto:support@mtd.name.ng">support@mtd.name.ng</a>
        </div>
        <p class="footer-note">
          Generated from the app's own catalogue on ${UPDATED} · no cookies · no tracking scripts · no
          analytics · © 2026 Mark The Date
        </p>
      </div>
    </footer>
  </body>
</html>
`;
}

const records = BUNDLED_OBSERVANCES;
const html = render(records);

if (process.argv.includes('--check')) {
  const existing = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (existing !== html) {
    console.error(
      'dates: site/dates.html is out of date with the catalogue. Run `npm run dates:page` and commit the result.',
    );
    process.exitCode = 1;
  } else {
    console.log(`dates: site/dates.html matches the catalogue (${records.length} records)`);
  }
} else {
  writeFileSync(OUT, html);
  console.log(`dates: wrote site/dates.html — ${records.length} records, ${YEARS.join(' and ')}`);
}
