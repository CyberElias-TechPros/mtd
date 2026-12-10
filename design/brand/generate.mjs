/**
 * Renders the brand assets from mark.svg.
 *
 *   cd design/brand && npm install && npm run generate
 *
 * Outputs to design/brand/icons/ and copies into apps/mobile/assets/ so the
 * Expo config and the app use the same files. Rerun after editing mark.svg.
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, 'icons');
const appAssets = path.join(here, '../../apps/mobile/assets');

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(appAssets, { recursive: true });

const CREAM = '#FAF5F1';
const source = fs.readFileSync(path.join(here, 'mark.svg'), 'utf8');
const inner = source.slice(source.indexOf('>', source.indexOf('<svg')) + 1, source.lastIndexOf('</svg>')).trim();

/** Wrap the 512-unit mark in a square canvas at a given fill ratio. */
function compose({ size, background = null, fill = 0.62 }) {
  const scale = (size * fill) / 512;
  const offset = (size - 512 * scale) / 2;
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    ${bg}
    <g transform="translate(${offset},${offset}) scale(${scale})">${inner}</g>
  </svg>`;
}

function render(svg, size, file) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(outDir, file), png);
  fs.writeFileSync(path.join(appAssets, file), png);
  console.log(`  ${file} — ${size}px, ${(png.length / 1024).toFixed(1)} KB`);
}

console.log('Rendering brand assets');

// App icon: opaque cream, mark at 62% for optical breathing room.
render(compose({ size: 1024, background: CREAM, fill: 1.0 }), 1024, 'icon.png');

// Android adaptive icon: transparent, mark inside the 66% safe zone.
render(compose({ size: 1024, fill: 0.88 }), 1024, 'adaptive-icon.png');

// Splash: transparent mark; the splash background comes from app.json.
render(compose({ size: 512, fill: 1.0 }), 512, 'splash-icon.png');

// Web favicon: near-square mark, cream ground so it reads on light tab bars.
render(compose({ size: 48, background: CREAM, fill: 1.15 }), 48, 'favicon.png');

console.log('Done. Files in icons/ and apps/mobile/assets/.');
