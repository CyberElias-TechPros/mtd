import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * The one navigation handle that code outside the tree may use.
 *
 * Two callers need it: a notification tap (which arrives at the app root, before
 * any screen exists) and a deep link. Everything inside a screen keeps using
 * `useAppNavigation`.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** True only when a navigator is mounted and ready to receive an action. */
export function canNavigate(): boolean {
  return navigationRef.isReady();
}
