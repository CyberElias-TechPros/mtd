import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorSchemes, type ThemeColors } from './tokens.ts';

/**
 * Contrast, enforced.
 *
 * `docs/04` §3 states the rule; this file is the machine check behind it. Two
 * pairs in the previous palette failed — a 1.7:1 card outline and a 2.66:1
 * disabled label — and both shipped because nothing measured them.
 *
 * Thresholds are WCAG 2.1 AA: 4.5:1 for body text, 3:1 for large text and for
 * the boundary of an interactive control (1.4.11). Disabled text is formally
 * exempt from 1.4.3, which is why it is held to 3:1 rather than 4.5:1 — it still
 * has to be readable, just not competing with enabled content.
 */

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Each row: [label, foreground, background, minimum ratio]. */
function textPairs(): [string, keyof ThemeColors, keyof ThemeColors, number][] {
  return [
    ['primary on canvas', 'textPrimary', 'canvas', 4.5],
    ['primary on surface', 'textPrimary', 'surface', 4.5],
    ['secondary on canvas', 'textSecondary', 'canvas', 4.5],
    ['secondary on sunken', 'textSecondary', 'surfaceSunken', 4.5],
    ['muted on canvas', 'textMuted', 'canvas', 4.5],
    ['muted on surface', 'textMuted', 'surface', 4.5],
    ['disabled on surface', 'textDisabled', 'surface', 4.5],
    ['disabled on canvas', 'textDisabled', 'canvas', 4.5],
    ['disabled on sunken', 'textDisabled', 'surfaceSunken', 4.5],
    ['brand on canvas', 'brand', 'canvas', 3],
    ['brandStrong on canvas', 'brandStrong', 'canvas', 4.5],
    ['brandStrong on tint', 'brandStrong', 'emberTint', 4.5],
    ['onBrand on brand', 'onBrand', 'brand', 4.5],
    ['teal on tint', 'teal', 'tealTint', 4.5],
    ['gold on tint', 'gold', 'goldTint', 4.5],
    ['personal on tint', 'personalLabel', 'personalTint', 4.5],
    ['public on tint', 'publicLabel', 'publicTint', 4.5],
    ['reviewed', 'reviewedFg', 'reviewedBg', 4.5],
    ['provisional', 'provisionalFg', 'provisionalBg', 4.5],
    ['danger on canvas', 'danger', 'canvas', 4.5],
    ['danger on its surface', 'dangerFg', 'dangerBg', 4.5],
    ['success on canvas', 'success', 'canvas', 4.5],
    ['warning on canvas', 'warning', 'canvas', 4.5],
  ];
}

for (const scheme of ['light', 'dark'] as const) {
  const colors = colorSchemes[scheme];

  test(`${scheme}: every text pair meets AA`, () => {
    for (const [label, fg, bg, minimum] of textPairs()) {
      const measured = ratio(colors[fg], colors[bg]);
      assert.ok(
        measured >= minimum,
        `${scheme} ${label}: ${colors[fg]} on ${colors[bg]} is ${measured.toFixed(2)}:1, needs ${minimum}:1`,
      );
    }
  });

  test(`${scheme}: control boundaries clear 3:1`, () => {
    const boundaries: [string, keyof ThemeColors, keyof ThemeColors][] = [
      ['strong border on surface', 'borderStrong', 'surface'],
      ['strong border on canvas', 'borderStrong', 'canvas'],
      ['focus ring on surface', 'borderFocus', 'surface'],
      ['brand on surface (switch on)', 'brand', 'surface'],
    ];
    for (const [label, fg, bg] of boundaries) {
      const measured = ratio(colors[fg], colors[bg]);
      assert.ok(measured >= 3, `${scheme} ${label}: ${measured.toFixed(2)}:1, needs 3:1`);
    }
  });

  test(`${scheme}: hero copy is legible on the darkest hero stop`, () => {
    // The hero ramp starts dark and gets warmer; the first stop is the worst
    // case for light ink, so if it passes there it passes across the gradient.
    const stops = scheme === 'light' ? ['#2A1915', '#48211A', '#73331F'] : ['#241719', '#3C1C15', '#5B2A1B'];
    for (const stop of stops) {
      const measured = ratio(colors.heroInk, stop);
      assert.ok(measured >= 4.5, `${scheme} hero ink on ${stop}: ${measured.toFixed(2)}:1`);
    }
  });
}
