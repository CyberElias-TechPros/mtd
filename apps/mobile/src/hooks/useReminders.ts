import { useEffect, useSyncExternalStore } from 'react';
import {
  getSnapshot,
  initReminders,
  openNotificationSettings,
  resyncReminders,
  setReminderHour,
  setRemindersEnabled,
  subscribe,
  type ReminderSnapshot,
} from '../notifications/reminderService';

/**
 * Reminder state for a screen. Initialises the service on first mount, so no
 * screen has to remember to; the scheduling itself happens once per app session
 * and then on foreground (see `reminderService`).
 */
export function useReminders(): ReminderSnapshot & {
  setEnabled: (next: boolean) => Promise<void>;
  setHour: (hour: number) => Promise<void>;
  resync: () => Promise<void>;
  openSettings: () => Promise<void>;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void initReminders();
  }, []);

  return {
    ...snapshot,
    setEnabled: setRemindersEnabled,
    setHour: setReminderHour,
    resync: resyncReminders,
    openSettings: openNotificationSettings,
  };
}
