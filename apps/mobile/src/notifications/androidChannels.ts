/**
 * Android notification channel constants.
 *
 * These live in their own module, with no React Native import, for one reason:
 * they are the values a bug hid in last time. The channel was created with a
 * hand-written `3` and a comment claiming `3 = DEFAULT`. The SDK's enum is
 * UNKNOWN 0, UNSPECIFIED 1, NONE 2, MIN 3, LOW 4, DEFAULT 5, HIGH 6, MAX 7 — so
 * the reminders were created on a MIN channel and delivered silently.
 *
 * `channels.test.ts` asserts these numbers against the SDK's own enum, so the
 * comment cannot drift from the value again.
 */

export const CHANNEL_ID = 'personal-dates';

/** `AndroidImportance.HIGH`. A timed reminder the user switched on earns a heads-up. */
export const CHANNEL_IMPORTANCE_HIGH = 6;

/** `AndroidNotificationVisibility.PUBLIC` — the date's name may show on the lock screen. */
export const CHANNEL_VISIBILITY_PUBLIC = 1;
