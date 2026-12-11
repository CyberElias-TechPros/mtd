/**
 * expo-notifications implementation — iOS and Android.
 *
 * Three things this file is careful about:
 *
 *  1. **Only our notifications.** Cancelling "everything scheduled" would wipe
 *     another feature's notifications later. Every plan id carries the `mtd:`
 *     prefix, and only prefixed notifications are cancelled.
 *  2. **Wall-clock delivery.** The trigger is built as a local `Date` from the
 *     plan's calendar day and hour, so 09:00 stays 09:00 across a daylight
 *     saving change instead of drifting to 08:00 or 10:00.
 *  3. **A channel on Android.** Without one, Android 8+ drops the notification
 *     silently — the classic "reminders don't work on Android" bug.
 */
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { isReminderId, type ReminderPlan } from '../domain/reminders';
import type { PermissionState, ReminderScheduler, SyncOutcome } from './scheduler';

/**
 * `AndroidImportance.DEFAULT`, by value.
 *
 * The enum is declared in `NotificationChannelManager.types` and is not
 * re-exported from the package root, so namespace access fails type resolution
 * and deep-importing `build/` internals breaks on SDK upgrades. The numeric
 * value is stable (0 UNKNOWN, 1 MIN, 2 LOW, 3 DEFAULT, 4 HIGH, 5 MAX).
 */
const ANDROID_IMPORTANCE_DEFAULT = 3;

const CHANNEL_ID = 'personal-dates';

/**
 * Foreground behaviour: show the banner anyway. A reminder the user asked for
 * should be visible while they are in the app — otherwise it appears to fail.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function mapStatus(status: Notifications.PermissionStatus): PermissionState {
  if (status === 'granted') return 'granted';
  if (status === 'denied') return 'denied';
  return 'undetermined';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Personal dates',
    description: 'Reminders for birthdays, anniversaries, and other dates you saved',
    importance: ANDROID_IMPORTANCE_DEFAULT,
    sound: null,
    vibrationPattern: [0, 180],
    lightColor: '#43241A',
  });
}

/** The plan's calendar day and hour as a local instant, DST-correct. */
export function planToLocalDate(plan: Pick<ReminderPlan, 'fireDate' | 'fireHour' | 'fireMinute'>): Date {
  const [year, month, day] = plan.fireDate.split('-').map(Number);
  if (!year || !month || !day) throw new Error(`Reminder plan has no valid date: ${plan.fireDate}`);
  return new Date(year, month - 1, day, plan.fireHour, plan.fireMinute, 0, 0);
}

async function scheduledOurs(): Promise<{ id: string; identifier: string }[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all
    .filter((request) => isReminderId(request.content?.data?.mtdId as string | undefined))
    .map((request) => ({ id: request.content?.data?.mtdId as string, identifier: request.identifier }));
}

async function sync(plans: ReminderPlan[]): Promise<SyncOutcome> {
  const permission = await scheduler.getPermission();
  if (permission !== 'granted') {
    return { permission, scheduled: 0, cancelled: 0 };
  }

  await ensureChannel();

  const existing = await scheduledOurs();
  const wanted = new Map(plans.map((plan) => [plan.id, plan]));

  // Cancel anything of ours that is no longer wanted — a deleted date, a changed
  // lead time, or an occurrence that has now passed.
  let cancelled = 0;
  for (const notification of existing) {
    if (!wanted.has(notification.id)) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      cancelled += 1;
    }
  }

  // Schedule what is missing; leave what already exists alone.
  const already = new Set(existing.map((n) => n.id));
  let scheduled = 0;
  for (const plan of plans) {
    if (already.has(plan.id)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: plan.id,
      content: {
        title: plan.name,
        body: describePlan(plan),
        data: { mtdId: plan.id, recordId: plan.recordId, occurrenceDate: plan.occurrenceDate },
        sound: false,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: planToLocalDate(plan),
        channelId: CHANNEL_ID,
      },
    });
    scheduled += 1;
  }

  return { permission, scheduled, cancelled };
}

function describePlan(plan: ReminderPlan): string {
  if (plan.leadDays === 0) return 'Today';
  if (plan.leadDays === 1) return 'Tomorrow';
  return `In ${plan.leadDays} days`;
}

const scheduler: ReminderScheduler = {
  async getPermission() {
    const { status } = await Notifications.getPermissionsAsync();
    return mapStatus(status);
  },

  async requestPermission() {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return 'granted';
    // `canAskAgain` false means the OS will no longer show a prompt; asking is a
    // no-op that leaves the user staring at nothing, so report the truth instead.
    if (!current.canAskAgain) return mapStatus(current.status);
    const next = await Notifications.requestPermissionsAsync();
    return mapStatus(next.status);
  },

  sync,

  async cancelAll() {
    const existing = await scheduledOurs();
    for (const notification of existing) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
    return existing.length;
  },

  async openSettings() {
    await Linking.openSettings();
  },
};

export function getScheduler(): ReminderScheduler {
  return scheduler;
}
