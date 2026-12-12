/**
 * Native counterpart to `urlState.ts`: a phone has no address bar, and a deep
 * link already carries its own parameters through the router.
 */

export function readUrlParam(_name: string): string | null {
  return null;
}

export function writeUrlParams(_params: Record<string, string | null>): void {
  /* nothing to write to */
}
