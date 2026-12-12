/**
 * The URL map.
 *
 * Kept out of `App.tsx` for one reason: it is the only part of the app that can
 * be tested without a browser, and it is the part most likely to be subtly
 * wrong. A router that sends `/privacy` to the in-app copy instead of the
 * static policy is a store reviewer reading a different document from the one
 * the console was given, and nothing on the screen would look broken.
 *
 * `linking.test.ts` resolves real URLs against this table. Change a path here
 * and the test changes with it or fails.
 */
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** The paths themselves, with no platform in them. */
export const pathConfig: LinkingOptions<RootStackParamList>['config'] = {
  screens: {
    Tabs: {
      screens: {
        Home: '',
        Calendar: 'calendar',
        Explore: 'explore',
        MyDates: 'dates',
        Ideas: 'ideas',
      },
    },
    Settings: 'settings',
    /**
     * Deliberately *not* `/privacy`: that path is the static policy page, which
     * is the URL both store consoles were given and the one a reviewer opens.
     * A reload of the in-app copy must not turn into a different document.
     */
    Privacy: 'settings/privacy',
    ObservanceDetail: 'observance/:id',
    // The deployment sends unmatched paths to this shell, so there has to be a
    // screen for them; otherwise a typo shows Home under the wrong address.
    NotFound: '*',
  },
};

/**
 * `mtd://` on a phone; the deployment's own origin in a browser. Without the
 * web origin, the app renders at `/` but never updates the URL when you change
 * tab, and a link to `/calendar` opens Home.
 */
export function linkingConfig(prefixes: string[]): LinkingOptions<RootStackParamList> {
  return { prefixes, config: pathConfig };
}
