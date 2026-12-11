/**
 * Writes `design/tokens.json` from `src/theme/tokens.ts`.
 *
 * The design tokens have always had one source of truth in code, and a second
 * copy in JSON for the design side. The JSON had drifted so far it still
 * described the *previous* palette while claiming the current version number —
 * a document that lies about the product is worse than no document, because
 * people trust it.
 *
 * So the copy is generated, not maintained. `--check` compares instead of
 * writing, and CI runs it: if the two ever disagree again, the build says so
 * instead of a designer finding out.
 *
 * Run with `npm run tokens:write`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  brandAsset,
  colorSchemes,
  easing,
  fontFamily,
  gradients,
  layout,
  motion,
  radius,
  shadows,
  sizing,
  spacing,
  springs,
  type,
} from '../src/theme/tokens.ts';

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, '..', '..', '..', 'design', 'tokens.json');

const document = {
  $schema: 'https://design-tokens.github.io/community-group/format/',
  name: 'Mark The Date',
  version: '0.4.0',
  description:
    'Generated from apps/mobile/src/theme/tokens.ts — do not edit by hand. Run `npm run tokens:write` in apps/mobile. Contrast is enforced by src/theme/contrast.test.ts, not by this file.',
  tokenSource: 'apps/mobile/src/theme/tokens.ts',
  color: colorSchemes,
  gradients,
  shadows,
  type,
  fontFamily,
  spacing,
  radius,
  motion,
  springs,
  easing,
  sizing,
  layout,
  brandAsset,
};

const serialised = `${JSON.stringify(document, null, 2)}\n`;
const check = process.argv.includes('--check');

if (!check) {
  writeFileSync(target, serialised);
  console.log(`design/tokens.json written (${serialised.length} bytes).`);
  process.exit(0);
}

let existing = '';
try {
  existing = readFileSync(target, 'utf8');
} catch {
  console.error('design/tokens.json is missing. Run `npm run tokens:write`.');
  process.exit(1);
}

if (existing !== serialised) {
  console.error(
    'design/tokens.json does not match src/theme/tokens.ts.\n' +
      'It is generated: run `npm run tokens:write` in apps/mobile and commit the result.',
  );
  process.exit(1);
}

console.log('design/tokens.json matches src/theme/tokens.ts.');
