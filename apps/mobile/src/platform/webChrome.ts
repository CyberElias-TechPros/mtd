/**
 * The browser's own chrome, kept in step with the app's.
 *
 * A single-page app that never changes its tab title is a page you cannot tell
 * apart from the eleven other tabs you left open, and a route change that says
 * nothing is a route change a screen reader misses entirely. Both are one line
 * each on the web and meaningless on a phone, so the work lives behind a
 * platform file: Metro resolves this on web and `webChrome.native.ts` on a
 * device, and no screen branches on platform.
 */

export type RouteLabel = { title: string; description: string };

/** `Mark The Date — Calendar`. The suffix is what makes a strip of tabs legible. */
export function setDocumentTitle(title: string): void {
  document.title = `${title} — Mark The Date`;
}

/**
 * What a screen reader hears when the page changes. react-native-web routes
 * this through a polite live region, so it is read after the current
 * announcement finishes rather than cutting it off.
 */
export function announceRoute(description: string): void {
  const region = document.getElementById('mtd-live');
  if (!region) return;
  // Two frames: the region must be empty for the same text to be announced
  // twice in a row, which is exactly what going back and forward does.
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = description;
  });
}

/**
 * Adds the live region the announcements go into, and the canonical URL of the
 * page as the app currently has it. Called once, from the root.
 */
export function installWebChrome(): void {
  if (!document.getElementById('mtd-live')) {
    const region = document.createElement('div');
    region.id = 'mtd-live';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    region.setAttribute('role', 'status');
    // Visually hidden, still in the accessibility tree.
    region.style.cssText =
      'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
    document.body.appendChild(region);
  }
}
