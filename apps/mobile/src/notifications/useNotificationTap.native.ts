import React from 'react';
import * as Notifications from 'expo-notifications';
import { canNavigate, navigationRef } from '../navigation/ref';

/**
 * A reminder tap opens the screen it is about.
 *
 * This is the Android behaviour that makes a notification feel native rather
 * than like a bulletin: tapping "Ada's birthday — in 3 days" should land on the
 * dates themselves, not on Home with the user left to find it.
 *
 * `useLastNotificationResponse` also covers the cold-start case, where the tap
 * is what launched the process — but only once the navigator is mounted, which
 * is why readiness is a parameter rather than a guess.
 */
export function useNotificationTap(ready: boolean): void {
  const response = Notifications.useLastNotificationResponse();

  React.useEffect(() => {
    if (!response || !ready || !canNavigate()) return;
    navigationRef.navigate('Tabs', { screen: 'MyDates' });
  }, [ready, response]);
}
