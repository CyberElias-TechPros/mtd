/**
 * The address bar, as state.
 *
 * A search in a browser should be a URL: paste it to someone, bookmark it,
 * reload it, and get the same results. `replaceState` rather than `pushState`
 * on purpose — every keystroke must not become a history entry the back button
 * has to walk back through. Navigation history stays the app's own.
 */

export function readUrlParam(name: string): string | null {
  try {
    const value = new URL(window.location.href).searchParams.get(name);
    return value && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeUrlParams(params: Record<string, string | null>): void {
  try {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    /* a browser that refuses is a browser where the URL is just a URL */
  }
}
