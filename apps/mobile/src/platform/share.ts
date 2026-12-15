/**
 * Sharing a link, on the web.
 *
 * `navigator.share` on a phone browser and on desktop Safari; the clipboard
 * everywhere else. Both are better than a URL the person has to select, and
 * both fail quietly into "unavailable" rather than throwing at the user.
 */
export type ShareOutcome = 'shared' | 'copied' | 'unavailable';

export async function shareLink({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch {
      /* cancelled, or refused: fall through to the clipboard */
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'unavailable';
  }
}
