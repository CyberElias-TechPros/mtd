/** Gradient stop helper. */

/**
 * `expo-linear-gradient` wants a non-empty tuple of at least two colours, while
 * the tokens store plain readonly arrays. This narrows one to the other in a
 * single place instead of casting at twenty call sites.
 */
export type GradientStops = readonly [string, string, ...string[]];

export function stops(colours: readonly string[]): GradientStops {
  const first = colours[0] ?? 'transparent';
  const second = colours[1] ?? first;
  return [first, second, ...colours.slice(2)] as GradientStops;
}
