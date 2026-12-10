/**
 * The scheduling contract, and the no-op used everywhere reminders cannot exist.
 *
 * Metro resolves `scheduler.native.ts` on iOS and Android; this file is what the
 * browser and any other environment gets. Web has no local-notification API a
 * product can rely on — the Notification API needs a service worker, dies when
 * the tab closes, and prompts in a way browsers increasingly block — so the web
 * preview reports `unsupported` and the UI says so plainly instead of pretending.
 *
 * Nothing in the app decides *what* to remind; that is `src/domain/reminders.ts`.
 * This layer only carries plans to the operating system.
 */
import type { ReminderPlan } from '../domain/reminders';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export type SyncOutcome = {
  permission: PermissionState;
  /** Notifications we own that are now scheduled. */
  scheduled: number;
  /** Previously scheduled notifications of ours that were cancelled. */
  cancelled: number;
};

export interface ReminderScheduler {
  getPermission(): Promise<PermissionState>;
  /** Shows the OS prompt when it can still be shown. Never throws. */
  requestPermission(): Promise<PermissionState>;
  /**
   * Makes the OS state match `plans`: cancels our stale notifications, schedules
   * the missing ones. Idempotent — calling it twice changes nothing.
   */
  sync(plans: ReminderPlan[]): Promise<SyncOutcome>;
  cancelAll(): Promise<number>;
  openSettings(): Promise<void>;
}

const unsupported: ReminderScheduler = {
  async getPermission() {
    return 'unsupported';
  },
  async requestPermission() {
    return 'unsupported';
  },
  async sync() {
    return { permission: 'unsupported', scheduled: 0, cancelled: 0 };
  },
  async cancelAll() {
    return 0;
  },
  async openSettings() {
    // No-op: there is no per-origin notification setting worth sending users to.
  },
};

export function getScheduler(): ReminderScheduler {
  return unsupported;
}
