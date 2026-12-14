/**
 * Reminder state, shared by every screen that shows it.
 *
 * Reminders are the feature users judge the app by, so the rules live in one
 * place and the screens only render them:
 *
 *  - **Off until asked.** Nothing is scheduled and no permission prompt appears
 *    until the user turns reminders on. A launch-time prompt for a feature
 *    nobody asked for is the fastest way to a permanent "deny".
 *  - **Reconcile, never append.** Every sync cancels our stale notifications and
 *    schedules the missing ones, so restarts, edits, and deletions cannot leave
 *    duplicates behind.
 *  - **Denied is a supported state.** It is reported, not hidden, and the way
 *    out is the OS settings screen.
 */
import { AppState, type AppStateStatus } from 'react-native';
import {
  isReminderHour,
  planReminders,
  REMINDER_HOUR,
  summariseSkipped,
  type ReminderPlan,
  type SkipReason,
} from '../domain/reminders';
import { todayISO } from '../domain/occurrence';
import {
  getSnapshot as getDatesSnapshot,
  load as loadDates,
  subscribe as subscribeToDates,
} from '../data/personalDatesRepository';
import { getStore } from '../data/store';
import { getScheduler, type PermissionState } from './scheduler';

const FLAG_ENABLED = 'reminders_enabled';
const FLAG_HOUR = 'reminders_hour';
/** How far ahead to keep notifications scheduled. */
const HORIZON_DAYS = 180;
/** Foreground re-syncs are cheap but not free; ignore repeats within this window. */
const FOREGROUND_THROTTLE_MS = 30_000;

export type ReminderSnapshot = {
  status: 'idle' | 'working' | 'ready' | 'error';
  /** `null` until the stored setting has been read. */
  enabled: boolean | null;
  permission: PermissionState | 'unknown';
  /** The chosen delivery hour, 24-hour clock, local. */
  hour: number;
  scheduled: number;
  /**
   * What the planner refused, by reason. `cap` is the one that used to be
   * invisible: past 60 pending notifications the oldest dates were dropped in
   * silence, and the user had no way to learn that half their reminders would
   * never arrive.
   */
  skipped: Record<SkipReason, number>;
  nextFireDate: string | null;
  lastSyncAt: string | null;
  error: string | null;
};

const NO_SKIPS: Record<SkipReason, number> = {
  'no-reminder': 0,
  past: 0,
  'once-passed': 0,
  cap: 0,
};

const EMPTY: ReminderSnapshot = {
  status: 'idle',
  enabled: null,
  permission: 'unknown',
  hour: REMINDER_HOUR,
  scheduled: 0,
  skipped: NO_SKIPS,
  nextFireDate: null,
  lastSyncAt: null,
  error: null,
};

let snapshot: ReminderSnapshot = EMPTY;
const listeners = new Set<() => void>();

let initPromise: Promise<void> | null = null;
let reconcileInFlight: Promise<void> | null = null;
let lastReconcileAt = 0;
let appStateSubscription: { remove: () => void } | null = null;
let datesSubscription: (() => void) | null = null;
let datesDebounce: ReturnType<typeof setTimeout> | null = null;

function emit(next: Partial<ReminderSnapshot>): void {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): ReminderSnapshot {
  return snapshot;
}

function nowParts() {
  const now = new Date();
  return {
    date: todayISO(now),
    hour: now.getHours(),
    minute: now.getMinutes(),
    // Seconds matter: without them a plan can be made for an instant inside the
    // current minute that has already passed, and the OS never delivers it.
    second: now.getSeconds(),
  };
}

function readableError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Reminders could not be updated. Your dates were not touched.';
}

type PlanRun = { plans: ReminderPlan[]; skipped: Record<SkipReason, number> };

function plansForCurrentState(): PlanRun {
  if (!snapshot.enabled || snapshot.permission !== 'granted') {
    return { plans: [], skipped: NO_SKIPS };
  }
  const { records } = getDatesSnapshot();
  const { plans, skipped } = planReminders(records, {
    from: todayISO(),
    now: nowParts(),
    horizonDays: HORIZON_DAYS,
    hour: snapshot.hour,
  });
  return { plans, skipped: summariseSkipped(skipped) };
}

/**
 * Makes the OS match the store. Safe to call on launch, on foreground, and after
 * every write; concurrent calls share one run.
 */
export async function reconcileReminders(): Promise<void> {
  if (reconcileInFlight) return reconcileInFlight;

  reconcileInFlight = (async () => {
    try {
      if (getDatesSnapshot().status === 'idle') await loadDates();
      const scheduler = getScheduler();

      if (!snapshot.enabled || snapshot.permission !== 'granted') {
        const cancelled = await scheduler.cancelAll();
        emit({
          status: 'ready',
          scheduled: 0,
          skipped: NO_SKIPS,
          nextFireDate: null,
          lastSyncAt: new Date().toISOString(),
          error: null,
        });
        void cancelled;
        return;
      }

      const { plans, skipped } = plansForCurrentState();
      const outcome = await scheduler.sync(plans);
      emit({
        status: 'ready',
        permission: outcome.permission,
        scheduled: outcome.permission === 'granted' ? plans.length : 0,
        skipped,
        nextFireDate: outcome.permission === 'granted' && plans[0] ? plans[0].fireDate : null,
        lastSyncAt: new Date().toISOString(),
        error: null,
      });
    } catch (error) {
      emit({ status: 'error', error: readableError(error) });
    } finally {
      reconcileInFlight = null;
      lastReconcileAt = Date.now();
    }
  })();

  return reconcileInFlight;
}

function subscribeToForeground(): void {
  if (appStateSubscription) return;

  // Kept, not discarded. The subscription was created once and never removed,
  // which is invisible in the app (there is exactly one, for the life of the
  // process) and a leak in every test and every future remount. `dispose`
  // below makes the lifetime explicit.
  appStateSubscription = AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state !== 'active') return;
    if (!snapshot.enabled || snapshot.permission !== 'granted') return;
    if (Date.now() - lastReconcileAt < FOREGROUND_THROTTLE_MS) return;
    void reconcileReminders();
  });
}

/**
 * Re-plans whenever the dates change. Editing a lead time or deleting a date must
 * cancel its notification immediately, not at the next launch — a deleted
 * birthday that still fires is the worst version of this feature.
 */
function subscribeToDateChanges(): void {
  if (datesSubscription) return;

  datesSubscription = subscribeToDates(() => {
    if (!snapshot.enabled || snapshot.permission !== 'granted') return;
    if (datesDebounce) clearTimeout(datesDebounce);
    datesDebounce = setTimeout(() => {
      datesDebounce = null;
      void reconcileReminders();
    }, 400);
  });
}

/** Reads the stored setting and permission, then reconciles. Runs once. */
export async function initReminders(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const scheduler = getScheduler();
      const [flag, hourFlag, permission] = await Promise.all([
        getStore().getFlag(FLAG_ENABLED),
        getStore().getFlag(FLAG_HOUR),
        scheduler.getPermission(),
      ]);

      const enabled = flag === 'true';
      const stored = Number(hourFlag);
      const hour = Number.isInteger(stored) && isReminderHour(stored) ? stored : REMINDER_HOUR;
      emit({ enabled, permission, hour, status: 'ready' });

      subscribeToForeground();
      subscribeToDateChanges();
      await reconcileReminders();
    } catch (error) {
      emit({ status: 'error', error: readableError(error), enabled: false, permission: 'unknown' });
    }
  })();

  return initPromise;
}

/**
 * Turns reminders on or off. Turning on asks for permission if it has not been
 * granted yet; turning off cancels everything we scheduled.
 */
export async function setRemindersEnabled(next: boolean): Promise<void> {
  emit({ status: 'working', error: null });

  try {
    const scheduler = getScheduler();

    if (!next) {
      await getStore().setFlag(FLAG_ENABLED, 'false');
      await scheduler.cancelAll();
      emit({
        enabled: false,
        status: 'ready',
        scheduled: 0,
        skipped: NO_SKIPS,
        nextFireDate: null,
        lastSyncAt: new Date().toISOString(),
      });
      return;
    }

    const permission = await scheduler.requestPermission();

    if (permission !== 'granted') {
      await getStore().setFlag(FLAG_ENABLED, 'false');
      emit({
        enabled: false,
        permission,
        status: 'ready',
        scheduled: 0,
        skipped: NO_SKIPS,
        nextFireDate: null,
        error:
          permission === 'unsupported'
            ? 'Reminders are delivered by the mobile app. Nothing is scheduled in the browser.'
            : permission === 'denied'
              ? 'Notifications are blocked for Mark The Date. Allow them in system settings, then turn this on again.'
              : 'Notification permission was not granted, so nothing was scheduled.',
      });
      return;
    }

    await getStore().setFlag(FLAG_ENABLED, 'true');
    emit({ enabled: true, permission, status: 'ready' });
    await reconcileReminders();
  } catch (error) {
    emit({ status: 'error', error: readableError(error) });
  }
}

/**
 * The hour reminders arrive.
 *
 * Stored as a flag and applied by re-planning immediately, so a change is true on
 * the next screen rather than at the next launch. An hour that is not one of the
 * offered ones is ignored rather than clamped: silently turning 03:00 into 07:00
 * would be a notification the person did not ask for.
 */
export async function setReminderHour(hour: number): Promise<void> {
  if (!isReminderHour(hour)) return;
  emit({ hour, status: 'working', error: null });
  try {
    await getStore().setFlag(FLAG_HOUR, String(hour));
    emit({ status: 'ready' });
    await reconcileReminders();
  } catch (error) {
    emit({ status: 'error', error: readableError(error) });
  }
}

/** Re-plans and re-schedules. Used after edits and by the Settings action. */
export async function resyncReminders(): Promise<void> {
  emit({ status: 'working', error: null });
  await reconcileReminders();
}

export async function openNotificationSettings(): Promise<void> {
  await getScheduler().openSettings();
}

/**
 * Releases the app-lifetime subscriptions.
 *
 * Nothing in the shipping app calls this — the service is a singleton for the
 * life of the process, and that is the correct lifetime. It exists so the
 * subscriptions can be removed at all, which is what a test, a hot reload, or a
 * future multi-window build needs.
 */
export function disposeReminderService(): void {
  appStateSubscription?.remove();
  appStateSubscription = null;

  datesSubscription?.();
  datesSubscription = null;

  if (datesDebounce) clearTimeout(datesDebounce);
  datesDebounce = null;

  initPromise = null;
}

/** Test seam. */
export function resetReminderServiceForTests(): void {
  disposeReminderService();
  snapshot = EMPTY;
  reconcileInFlight = null;
  lastReconcileAt = 0;
}
