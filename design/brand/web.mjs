/**
 * Renders the assets the *website* needs, as opposed to the app stores.
 *
 *   cd design/brand && npm install && node web.mjs
 *
 * Three files, each with a job the favicon cannot do:
 *
 *   site/icon-192.png · site/icon-512.png  the manifest's icons. Chrome will not
 *                                          offer to install a site without a 192
 *                                          and a 512, and "Add to Home Screen"
 *                                          is how a web app becomes an app.
 *   site/og.png                            1200×630, the card that appears when
 *                                          mtd.name.ng is pasted into a chat.
 *                                          Without it the preview is a square
 *                                          icon with a white border.
 *
 * Type is set in the app's own faces (Bodoni Moda for the display line, Inter
 * for the rest), read straight out of the app's dependencies. A card set in
 * whatever the operating system calls serif is a card that looks like someone
 * else's.
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const siteDir = path.join(here, '../../site');
const fonts = path.join(here, '../../apps/mobile/node_modules/@expo-google-fonts');

const fontFiles = [
  path.join(fonts, 'bodoni-moda/600SemiBold/BodoniModa_600SemiBold.ttf'),
  path.join(fonts, 'inter/400Regular/Inter_400Regular.ttf'),
  path.join(fonts, 'inter/500Medium/Inter_500Medium.ttf'),
  path.join(fonts, 'source-code-pro/500Medium/SourceCodePro_500Medium.ttf'),
];

for (const file of fontFiles) {
  if (!fs.existsSync(file)) {
    console.error(`Missing ${file}. Run npm install in apps/mobile first.`);
    process.exit(1);
  }
}

const PAPER = '#FDF8F4';
const INK = '#1D1613';
const MUTED = '#6B5750';
const EMBER = '#AF4326';
const GOLD = '#7C5A14';

const source = fs.readFileSync(path.join(here, 'mark.svg'), 'utf8');
const inner = source.slice(source.indexOf('>', source.indexOf('<svg')) + 1, source.lastIndexOf('</svg>')).trim();
const MARK_BOX = 512;

function render(svg, width, file) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Inter' },
  })
    .render()
    .asPng();
  fs.writeFileSync(path.join(siteDir, file), png);
  console.log(`  ${file} — ${width}px wide, ${(png.length / 1024).toFixed(1)} KB`);
}

/** The mark centred on a square, at a given fill ratio. */
function iconSvg(size, fill) {
  const scale = (size * fill) / MARK_BOX;
  const offset = (size - MARK_BOX * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${PAPER}"/>
    <g transform="translate(${offset},${offset}) scale(${scale})">${inner}</g>
  </svg>`;
}

const markSize = 300;
const markScale = markSize / MARK_BOX;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="warm" cx="0.12" cy="0.05" r="0.9">
      <stop offset="0" stop-color="${EMBER}" stop-opacity="0.16"/>
      <stop offset="0.55" stop-color="${EMBER}" stop-opacity="0.05"/>
      <stop offset="1" stop-color="${EMBER}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cool" cx="1" cy="1" r="0.8">
      <stop offset="0" stop-color="#0E5E55" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#0E5E55" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="${PAPER}"/>
  <rect width="1200" height="630" fill="url(#warm)"/>
  <rect width="1200" height="630" fill="url(#cool)"/>

  <g transform="translate(88,96)">
    <text font-family="Source Code Pro" font-size="15" letter-spacing="3.4" fill="${GOLD}">THE ALMANAC OF YOUR OWN DAYS</text>

    <text y="104" font-family="Bodoni Moda" font-size="66" fill="${INK}">The dates that matter,</text>
    <text y="176" font-family="Bodoni Moda" font-size="66" fill="${INK}">kept on your device.</text>

    <line x1="0" y1="236" x2="120" y2="236" stroke="${EMBER}" stroke-width="2"/>

    <text y="292" font-family="Inter" font-size="25" fill="${MUTED}">Birthdays and anniversaries with a reminder that arrives in time.</text>
    <text y="332" font-family="Inter" font-size="25" fill="${MUTED}">Forty-eight public observances, each with a source you can open.</text>

    <text y="410" font-family="Source Code Pro" font-size="16" letter-spacing="2" fill="${GOLD}">NO ACCOUNT · NO SYNC · NOTHING UPLOADED</text>
  </g>

  <g transform="translate(828,168) scale(${markScale})">${inner}</g>

  <line x1="88" y1="536" x2="1112" y2="536" stroke="#E3D2C5" stroke-width="1"/>
  <text x="88" y="576" font-family="Source Code Pro" font-size="16" letter-spacing="2.6" fill="${MUTED}">MTD.NAME.NG</text>
  <text x="1112" y="576" text-anchor="end" font-family="Source Code Pro" font-size="16" letter-spacing="2.6" fill="${MUTED}">MARK THE DATE</text>
</svg>`;

console.log('Rendering web assets');
render(iconSvg(192, 0.74), 192, 'icon-192.png');
render(iconSvg(512, 0.74), 512, 'icon-512.png');
render(og, 1200, 'og.png');
console.log('Done. Files in site/.');
