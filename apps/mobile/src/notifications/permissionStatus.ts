/**
 * Permission mapping, in one place and without a native import.
 *
 * Two bugs lived in the three lines this replaces:
 *
 *  1. **Provisional was treated as nothing.** On iOS a user can grant
 *     "provisional" authorisation — Apple's quiet-delivery option, which the
 *     prompt offers by default — and notifications *are* delivered, straight to
 *     the Notification Center. The old mapping only understood `granted`, so a
 *     provisional user saw a permanently "not granted" state, the app refused to
 *     schedule anything, and the reminders they had switched on never arrived.
 *     Ephemeral (App Clips) has the same shape and the same fix.
 *  2. **`undetermined` and `denied` were conflated** in the UI copy, which sent
 *     people to system settings to fix a block that had never been applied.
 *
 * The iOS values are `IosAuthorizationStatus` from expo-notifications, pinned
 * here as constants and asserted against the SDK enum by `permissionStatus.test.ts`
 * — the same pattern as `androidChannels.ts`, and for the same reason: a number
 * in a comment is a number nobody checks.
 */
import type { PermissionState } from './scheduler';

/** `IosAuthorizationStatus.NOT_DETERMINED`. */
export const IOS_STATUS_NOT_DETERMINED = 0;
/** `IosAuthorizationStatus.DENIED`. */
export const IOS_STATUS_DENIED = 1;
/** `IosAuthorizationStatus.AUTHORIZED`. */
export const IOS_STATUS_AUTHORIZED = 2;
/** `IosAuthorizationStatus.PROVISIONAL` — quiet delivery is still delivery. */
export const IOS_STATUS_PROVISIONAL = 3;
/** `IosAuthorizationStatus.EPHEMERAL` — App Clips; also delivers. */
export const IOS_STATUS_EPHEMERAL = 4;

/**
 * The one mapping. `status` is the platform-neutral answer, `iosStatus` the
 * finer-grained iOS one when the platform has it.
 */
export function mapPermissionStatus(status: string, iosStatus?: number | null): PermissionState {
  if (status === 'granted') return 'granted';
  if (iosStatus === IOS_STATUS_AUTHORIZED) return 'granted';
  if (iosStatus === IOS_STATUS_PROVISIONAL || iosStatus === IOS_STATUS_EPHEMERAL) return 'granted';
  if (status === 'denied') return 'denied';
  return 'undetermined';
}

/**
 * True when the OS will show a prompt on request. `canAskAgain` is false once
 * the user has answered twice; asking then is a no-op that looks like a crash.
 */
export function promptIsAvailable(granted: boolean, canAskAgain: boolean): boolean {
  return !granted && canAskAgain;
}
