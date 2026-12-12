/**
 * Native counterpart to `webChrome.ts`.
 *
 * There is no tab title and no document. The announcement is real, though: a
 * screen reader that has just been handed a new screen benefits from being told
 * which one, in the same words the browser build uses.
 */
import { AccessibilityInfo } from 'react-native';

export type RouteLabel = { title: string; description: string };

export function setDocumentTitle(_title: string): void {
  /* the OS names the app, not the screen */
}

export function announceRoute(description: string): void {
  AccessibilityInfo.announceForAccessibility(description);
}

export function installWebChrome(): void {
  /* nothing to install */
}
