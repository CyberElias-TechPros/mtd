/**
 * Sharing, on a phone: the system sheet, which is what a long-press already
 * offers and what "share" means on Android.
 */
import { Share } from 'react-native';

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
  try {
    await Share.share({ title, message: `${text}\n\n${url}` });
    return 'shared';
  } catch {
    return 'unavailable';
  }
}
