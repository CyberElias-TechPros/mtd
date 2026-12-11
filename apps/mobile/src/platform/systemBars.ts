import React from 'react';
import { Platform } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import * as NavigationBar from 'expo-navigation-bar';

/**
 * Android system chrome, kept in step with the theme.
 *
 * The app draws edge to edge (`edgeToEdgeEnabled: true` in `app.json`), so the
 * system bars are transparent and the canvas shows through them. Two things
 * still have to be set by hand:
 *
 *  - the **root window colour**, which is what flashes between the splash and
 *    the first frame, and what shows behind the navigation bar;
 *  - the **navigation bar button appearance**, which must invert with the theme
 *    or the back/home/recents glyphs vanish into a matching background.
 *
 * Everything is wrapped: a device or a browser that does not implement these
 * must never take the app down over decoration.
 */
export function useSystemBars({ dark, canvas }: { dark: boolean; canvas: string }): void {
  React.useEffect(() => {
    void SystemUI.setBackgroundColorAsync(canvas).catch(() => undefined);

    if (Platform.OS !== 'android') return;
    // `light` = light glyphs, for a dark canvas. `dark` = dark glyphs.
    NavigationBar.setStyle(dark ? 'light' : 'dark');
  }, [canvas, dark]);
}

/** The same values, available before React mounts (used by the splash gate). */
export const initialCanvas = '#FDF8F4';
