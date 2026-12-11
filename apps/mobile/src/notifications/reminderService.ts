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
import { planReminders, type ReminderPlan } from '../domain/reminders';
import { todayISO } from '../domain/occurrence';
import {
  getSnapshot as getDatesSnapshot,
  load as loadDates,
  subscribe as subscribeToDates,
} from '../data/personalDatesRepository';
import { getStore } from '../data/store';
import { getScheduler, type PermissionState } from './scheduler';

const FLAG_ENABLED = 'reminders_enabled';
/** How far ahead to keep notifications scheduled. */
const HORIZON_DAYS = 180;
/** Foreground re-syncs are cheap but not free; ignore repeats within this window. */
const FOREGROUND_THROTTLE_MS = 30_000;

export type ReminderSnapshot = {
  status: 'idle' | 'working' | 'ready' | 'error';
  /** `null` until the stored setting has been read. */
  enabled: boolean | null;
  permission: PermissionState | 'unknown';
  scheduled: number;
  nextFireDate: string | null;
  lastSyncAt: string | null;
  error: string | null;
};

const EMPTY: ReminderSnapshot = {
  status: 'idle',
  enabled: null,
  permission: 'unknown',
  scheduled: 0,
  nextFireDate: null,
  lastSyncAt: null,
  error: null,
};

let snapshot: ReminderSnapshot = EMPTY;
const listeners = new Set<() => void>();

let initPromise: Promise<void> | null = null;
let reconcileInFlight: Promise<void> | null = null;
let lastReconcileAt = 0;
let appStateSubscribed = false;
let datesSubscribed = false;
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
  return { date: todayISO(now), hour: now.getHours(), minute: now.getMinutes() };
}

function readableError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Reminders could not be updated. Your dates were not touched.';
}

function plansForCurrentState(): ReminderPlan[] {
  if (!snapshot.enabled || snapshot.permission !== 'granted') return [];
  const { records } = getDatesSnapshot();
  return planReminders(records, { from: todayISO(), now: nowParts(), horizonDays: HORIZON_DAYS }).plans;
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
          nextFireDate: null,
          lastSyncAt: new Date().toISOString(),
          error: null,
        });
        void cancelled;
        return;
      }

      const plans = plansForCurrentState();
      const outcome = await scheduler.sync(plans);
      emit({
        status: 'ready',
        permission: outcome.permission,
        scheduled: outcome.permission === 'granted' ? plans.length : 0,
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
  if (appStateSubscribed) return;
  appStateSubscribed = true;

  AppState.addEventListener('change', (state: AppStateStatus) => {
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
  if (datesSubscribed) return;
  datesSubscribed = true;

  subscribeToDates(() => {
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
      const [flag, permission] = await Promise.all([
        getStore().getFlag(FLAG_ENABLED),
        scheduler.getPermission(),
      ]);

      const enabled = flag === 'true';
      emit({ enabled, permission, status: 'ready' });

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

/** Re-plans and re-schedules. Used after edits and by the Settings action. */
export async function resyncReminders(): Promise<void> {
  emit({ status: 'working', error: null });
  await reconcileReminders();
}

export async function openNotificationSettings(): Promise<void> {
  await getScheduler().openSettings();
}

/** Test seam. */
export function resetReminderServiceForTests(): void {
  snapshot = EMPTY;
  initPromise = null;
  reconcileInFlight = null;
  lastReconcileAt = 0;
  appStateSubscribed = false;
}
