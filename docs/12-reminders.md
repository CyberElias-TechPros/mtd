# Reminders

**Status:** reminders are scheduled. A date with a lead time produces a real local notification on device, re-planned whenever anything that could change it changes. What cannot be verified in this environment is *delivery* — there is no phone here — so §8 lists the device checks to run before believing it.

## 1. What a reminder is

A reminder is **derived state**, not a new record. Every personal date carries `reminderDaysBefore`; a notification is planned as:

```
fire date  = next occurrence − lead days
fire time  = 09:00 local
identity   = "mtd:<recordId>:<occurrenceDate>"
```

Nothing is stored about reminders except the on/off setting. That is deliberate: a stored reminder row could disagree with the date it belongs to, and every such disagreement is a notification the user did not ask for.

## 2. Planning and scheduling are separate

| Layer | File | What it decides | Tested by |
| --- | --- | --- | --- |
| Planning | `src/domain/reminders.ts` | Which notifications should exist, when, with what copy | 10 unit tests, no device |
| Scheduling | `src/notifications/scheduler.native.ts` | Carrying plans to the OS, cancelling ours, Android channels | Device only |
| Coordination | `src/notifications/reminderService.ts` | When to reconcile, stored setting, permission state | Store/UI behaviour |
| UI | Settings, `hooks/useReminders.ts` | Switch, status line, blocked state, manual reschedule | Preview |

Every reminder bug worth having lives in the first row: a duplicate after a restart, a notification for a moment already past, a monthly date that silently stops reminding in month thirteen. So the planning layer has no OS dependency and is exercised by tests.

## 3. Rules

| Situation | Behaviour | Why |
| --- | --- | --- |
| Lead time unset (`null`) | No notification; the date still appears in the app | "No reminder" is a valid choice, not a bug |
| Fire moment already passed today | Skipped, reported as `past` | Scheduling a moment in the past either fires immediately or not at all — both are worse than silence |
| Exactly 09:00 today | Still scheduled | The delivery instant has not passed |
| One-off date in the past | Skipped as `once-passed` | The date is history, not a reminder |
| Monthly date, 12 months out | One notification per occurrence in the horizon | A year of rent is twelve reminders, not one |
| More than 60 plans | Soonest 60 kept; the rest reported as `cap` | iOS caps pending local notifications at 64 per app; starving the newest for the oldest is the wrong trade |

Copies are written as sentences: *“Ada's birthday is tomorrow”*, *“Mum's birthday is in 14 days”*. No “Reminder:” prefix — the notification already is one.

## 4. Reconciliation

`reconcileReminders()` makes the OS match the store. It never appends: it cancels our notifications that are no longer wanted and schedules the missing ones. It runs:

| Trigger | Detail |
| --- | --- |
| App launch | Once per session, after the setting and permission are read |
| Return to foreground | Throttled to once per 30 s — a phone that sat in a pocket for a week must catch up, but not on every app switch |
| Any date write | Debounced 400 ms, so adding three dates schedules once, not three times |
| Settings toggle | Immediately, including cancelling everything when switched off |
| Manual “Reschedule now” | The escape hatch when a user suspects the OS dropped something |

Concurrency is guarded: overlapping calls share one run rather than racing.

## 5. Ownership

Every notification this app schedules carries the `mtd:` prefix in both its identifier and its payload. Cancellation only ever touches prefixed notifications. When a second kind of reminder arrives (observance nudges), it gets its own prefix and the two cannot delete each other — the alternative, “cancel everything scheduled”, is a bug waiting for its second caller.

## 6. Platform reality

| Platform | Behaviour |
| --- | --- |
| Android 8+ | A notification without a channel is **silently dropped**. The channel `personal-dates` is created before scheduling, with default importance and no sound |
| Android 13+ | Runtime notification permission is requested at the moment the user turns reminders on — not at launch |
| iOS | Pending local notifications cap at 64; we stay under with 60 |
| Both | The trigger is built as a local wall-clock `Date` from the plan's calendar day, so 09:00 stays 09:00 across a daylight-saving change |
| Foreground | The banner still shows. A reminder that hides while the app is open looks broken |
| Web | `unsupported`. Browsers cannot deliver dependable local notifications for a closed tab, so the preview says reminders need the mobile app instead of pretending |

## 7. Permission states

| State | What the user sees | Escape route |
| --- | --- | --- |
| Not asked yet | Switch off, “Turning this on asks for notification permission” | Turning it on prompts |
| Granted | “3 reminders scheduled · next 10 Dec at 09:00” | — |
| Denied (can ask again) | Toggle attempts the prompt again | The prompt |
| Denied (cannot ask again) | Banner: *“Notifications are blocked for Mark The Date…”* | **Open system settings** |
| Unsupported (web) | Switch disabled, “Delivered by the mobile app” | — |

Turning reminders **off** sets the stored flag to false and cancels everything. Turning them on with permission already granted schedules immediately without a prompt.

## 8. What could not be verified here, and how to check it

There is no device and no simulator in this environment, so delivery is unproven. On a device, in order:

1. Turn reminders on → the OS prompt appears; granting schedules the seeded dates.
2. Settings shows a count and a next date that matches the earliest lead time.
3. Add a date **8 days out with a 7-day lead** → its reminder is scheduled for tomorrow, not today.
4. Edit the lead time → the old notification is gone (check pending in the OS, or wait for the day), one new one exists.
5. Delete the date → no notification fires later.
6. Force-quit and reopen → the count is unchanged, with no duplicates.
7. Change the device clock forward a day and reopen → yesterday's reminder is gone, not fired late.
8. Deny permission, then turn reminders on → the banner and the settings link appear, nothing is scheduled.
9. On Android, confirm the channel exists under system settings for the app.
10. Cross a DST boundary (set the device forward a month into summer time) → the next reminder is still listed at 09:00.

## 9. Deliberately not built

| Not built | Why, and when |
| --- | --- |
| Time-of-day setting | Fixed at 09:00; a setting needs quiet hours and a per-date override to be worth its surface |
| Per-date reminder overrides | The lead time is already per date; two mechanisms would confuse |
| Snooze and notification actions | Needs native action handling and a place to put a snoozed reminder |
| Observance nudges | Waits for the content index; the Settings row says so |
| Missed-reminder catch-up in-app | The state exists (`past` skips are reported); a “you missed” surface needs its own design |
| Multi-device reminder sync | No accounts yet; reminders are per device by construction |

## 10. Next, in order

1. **Onboarding** — country → first content → first personal date → reminder permission, in that order, with the permission asked where it can be explained.
2. **Content read path** — the observance index, cached, with the stale banner that already exists.
3. **Observance nudges** — the second prefix, on the same reconciliation spine.
4. **Then** the remaining MVP screens from docs/04.
