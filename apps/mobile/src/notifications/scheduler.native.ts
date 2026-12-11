/**
 * expo-notifications implementation — Android and iOS.
 *
 * Four things this file is careful about:
 *
 *  1. **Only our notifications.** Cancelling "everything scheduled" would wipe
 *     another feature's notifications later. Every plan id carries the `mtd:`
 *     prefix, and only prefixed notifications are cancelled.
 *  2. **Wall-clock delivery.** The trigger is built as a local `Date` from the
 *     plan's calendar day and hour, so 09:00 stays 09:00 across a daylight
 *     saving change instead of drifting to 08:00 or 10:00.
 *  3. **A channel on Android.** Without one, Android 8+ drops the notification
 *     silently — the classic "reminders don't work on Android" bug.
 *  4. **An importance that is not MIN.** The channel used a hand-written `3`
 *     with a comment claiming `3 = DEFAULT`. In this SDK the enum is
 *     UNKNOWN 0, UNSPECIFIED 1, NONE 2, MIN 3, LOW 4, DEFAULT 5, HIGH 6, MAX 7,
 *     so `3` was MIN: delivered, silent, and never seen. The values now live in
 *     `androidChannels.ts` and are asserted against the SDK enum by
 *     `channels.test.ts`, so this cannot drift again.
 */
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { isReminderId, type ReminderPlan } from '../domain/reminders';
import { CHANNEL_ID, CHANNEL_IMPORTANCE_HIGH, CHANNEL_VISIBILITY_PUBLIC } from './androidChannels';
import type { PermissionState, ReminderScheduler, SyncOutcome } from './scheduler';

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

/**
 * The Android channel.
 *
 * HIGH, not DEFAULT: a date reminder the user switched on is a timed event, and
 * DEFAULT only earns a place in the shade. HIGH gives the heads-up and the
 * sound, which is what "remind me three days before" means on a phone.
 *
 * The channel is created lazily and is idempotent. Android ignores changes to
 * importance and sound after a channel exists, so the settings are only ever
 * meaningful at first creation — which is why they are stated explicitly here
 * rather than inherited.
 */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Date reminders',
    description: 'Birthdays, anniversaries and other dates you saved. Nothing else.',
    importance: CHANNEL_IMPORTANCE_HIGH,
    sound: 'default',
    vibrationPattern: [0, 220],
    enableVibrate: true,
    enableLights: true,
    lightColor: '#AF4326',
    showBadge: true,
    bypassDnd: false,
    lockscreenVisibility: CHANNEL_VISIBILITY_PUBLIC,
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
        // Android reads the sound from the channel; iOS reads it from here.
        sound: Platform.OS === 'android' ? undefined : false,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: planToLocalDate(plan),
        channelId: CHANNEL_ID,
        /**
         * `bestEffort` rather than `alarmClock`: an exact alarm needs
         * SCHEDULE_EXACT_ALARM, which Android 14 denies by default and which
         * Play reviews for calendar/alarm apps only. A birthday reminder that
         * lands a few minutes late out of Doze is acceptable; a reminder that
         * throws while scheduling is not.
         */
        delivery: 'bestEffort',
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
    // On Android 13+ this is the POST_NOTIFICATIONS runtime prompt, and it is
    // only ever shown from here — at the moment the user switches reminders on,
    // never at launch.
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
