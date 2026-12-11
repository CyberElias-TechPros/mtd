/**
 * Web has no scheduled notifications (see `scheduler.ts`), so there is nothing
 * to route. The hook exists with the same shape so `App.tsx` stays platform-free.
 */
export function useNotificationTap(_ready: boolean): void {
  // Intentionally empty: the web build never schedules a reminder to tap.
}
