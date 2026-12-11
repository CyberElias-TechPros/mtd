# Android

One React Native / Expo codebase, four targets: Android, iOS, web, and the
internal state catalogue. This document is only about the Android half — what is
configured, why each permission exists, how a build is made, and what still has
to be verified on a real handset.

Written after the first real Android pass, so it records the two things that
were wrong before it: a notification channel that was filed at `MIN`, and a
manifest with no runtime permission for notifications at all.

---

## 1. How it builds

The repo stays in the **managed workflow**: `android/` is generated, never
committed. Two paths produce an installable binary.

| Goal | Command | Output |
| --- | --- | --- |
| Share with a tester | `npx eas-cli build -p android --profile preview` | `.apk`, internal distribution |
| Play Store | `npx eas-cli build -p android --profile production` | `.aab`, `versionCode` auto-increments |
| Debug on a device with a USB cable | `npx expo run:android` | debug APK, needs the Android SDK locally |
| Inspect the native project | `npm run verify:android` | generates `android/` and asserts the manifest |

`eas.json` holds the three profiles. `cli.appVersionSource` is `local`, so
`versionCode` in `app.json` is the truth and the `production` profile increments
it — a store upload must never reuse a code.

Signing: EAS generates and holds the keystore unless `credentials.json` is
supplied. Do not commit a keystore; the app has no server, so a lost key means a
new listing, not lost data.

---

## 2. Manifest guarantees

`npm run verify:android` (also a CI step) generates the project and asserts nine
properties of the merged manifest. Each one is there for a reason:

| Guarantee | Why |
| --- | --- |
| `POST_NOTIFICATIONS` | Android 13+ runtime permission. Without it in the manifest the prompt cannot be shown, so reminders could never be enabled. |
| `RECEIVE_BOOT_COMPLETED` | Scheduled notifications do not survive a reboot on their own; expo-notifications re-registers them when this is declared. |
| `VIBRATE` | The channel vibrates. Declared, or the pattern is ignored. |
| `allowBackup="false"` | The dates are personal. Android's auto-backup would upload them to the user's Google Drive without the user ever choosing to. Local-first means off. |
| `enableOnBackInvokedCallback="true"` | Predictive back (Android 13+). Also required for the back animation to look right on Android 16. |
| `mtd://` scheme | Deep links and the notification tap route. Declared once from `scheme` in `app.json`; no duplicate intent filter. |
| `default_notification_channel_id = personal-dates` | A notification with no channel is dropped silently on Android 8+. This is the plugin's `defaultChannel`. |
| `default_notification_icon = @drawable/notification_icon` | Without a monochrome icon Android draws a white square. `assets/notification-icon.png` is a 96 pt white glyph. |
| storage permissions **removed** | `expo-notifications` pulls in `READ/WRITE_EXTERNAL_STORAGE`. A date app that asks for storage access is a review flag and a lie; `blockedPermissions` strips them. |

Not declared, deliberately:

- **`SCHEDULE_EXACT_ALARM`** — Android 14 denies it by default and Play reviews
  it for calendar/alarm apps. Reminders are scheduled `bestEffort`; a birthday
  reminder arriving a few minutes late out of Doze is fine, a scheduler that
  throws is not. If exact delivery is ever needed, it is a product decision with
  a Play declaration, not a silent manifest change.
- **`AD_ID`**, location, contacts, camera — none are used.

---

## 3. Notifications

The channel is `personal-dates` (`src/notifications/androidChannels.ts`):

| Property | Value | Note |
| --- | --- | --- |
| importance | `HIGH` (6) | heads-up + sound. `DEFAULT` only earns a place in the shade. |
| sound | `default` | Android reads the sound from the channel, iOS from the content. |
| vibration | `[0, 220]` | |
| lights | `#AF4326` | ember, the app's accent |
| lock screen | `PUBLIC` | the date's name is the point; nothing else is on the notification |
| badge | on | |

**The bug this file exists to prevent:** the first implementation passed
`importance: 3` with a comment reading `3 = DEFAULT`. The enum is
`UNKNOWN 0, UNSPECIFIED 1, NONE 2, MIN 3, LOW 4, DEFAULT 5, HIGH 6, MAX 7`, so
every reminder was on a `MIN` channel: delivered, silent, never seen, and
unfixable after the fact because Android ignores channel changes once created.
`channels.test.ts` now asserts the constants against the SDK's own enum.

**Permission timing** (unchanged, and the reason it is written down): reminders
are off until the user turns them on, and `POST_NOTIFICATIONS` is requested at
that moment — never on launch. `canAskAgain === false` is reported honestly
rather than calling a prompt that will not appear.

**Tap routing:** `useNotificationTap` sends a tap to the dates screen. It waits
for the navigator to be ready, so a cold start (where the tap launched the
process) lands correctly instead of being dropped.

**Four smaller bugs fixed in the same area, all invisible on a device until they
bite:**

1. `scheduledOurs()` matched only `content.data.mtdId`. A notification scheduled
   by an earlier build — which set its identifier to `mtd:…` but no data field —
   was invisible to the reconciler, so it was never cancelled and could fire for
   a date that had since been edited or deleted. It now matches either.
2. The past-check compared hour and minute only, so between 09:00:00 and
   09:00:59 a plan was still created for an instant already gone. Android accepts
   it and never delivers it: a reminder lost, with no error anywhere. Seconds are
   now part of the comparison.
3. iOS `provisional` authorisation (the quiet-delivery option the prompt offers
   by default) was reported as "not granted", so reminders were planned, refused,
   and never scheduled. `src/notifications/permissionStatus.ts` maps it, and
   `ephemeral` with it.
4. Plans dropped by the `MAX_SCHEDULED` cap were counted and thrown away. Settings
   now says how many reminders cannot be scheduled and why.

---

## 4. System chrome

- The app draws **edge to edge**; `android.edgeToEdgeEnabled` is gone from
  `app.json` because Android 16 makes it mandatory and the flag is deprecated.
- `useSystemBars` sets the window background to the canvas colour, so the frame
  between splash and first paint is paper, not black, and flips the navigation
  bar glyphs with the theme (`light` glyphs on a dark canvas and vice versa).
- The splash is held (`SplashScreen.preventAutoHideAsync`) until the fonts and
  the stored appearance preference are known, then released. No flash of the
  wrong font or theme.
- `softwareKeyboardLayoutMode: "resize"` — the composer's footer must stay
  visible above the keyboard. Combined with the sheet's `KeyboardAvoidingView`,
  Save is never buried.

---

## 5. Touch and back

- **Ripple on Android, spring on iOS.** `Tappable` swaps its feedback by
  platform: Android gets a Material foreground ripple clipped to the control's
  own outline (the visual style sits on the pressable View for exactly this), iOS
  gets the scale-and-settle spring. Scaling a card on Android reads as a web app.
- **Back closes the sheet first.** The sheet is a `Modal` with `onRequestClose`,
  so hardware back dismisses the editor rather than the app; `navigationBarTranslucent`
  keeps the panel from jumping when the bar appears.
- **Predictive back** is enabled at the manifest level; the native stack uses the
  platform animation, so the gesture previews the previous screen instead of
  showing a blank frame.

---

## 6. Deep links

```bash
adb shell am start -a android.intent.action.VIEW -d "mtd://dates"
adb shell am start -a android.intent.action.VIEW -d "mtd://observance/christmas"
```

Routes are declared once, in `linking` in `App.tsx`: `dates`, `calendar`,
`explore`, `ideas`, `settings`, `observance/:id`. The scheme is in `app.json`.
There is no web fallback — the web shell has no server to serve a universal link.

---

## 7. What still has to be checked on a device

Nothing here has been run on hardware. The list, in the order it should be
tested:

1. **Channel creation** — Settings → Reminders on; then `adb shell dumpsys notification` should show `personal-dates` at importance `high`.
2. **Permission prompt** — first toggle shows the Android 13 dialog exactly once; denying then reopening Settings shows the "blocked" copy and the system-settings deep link.
3. **Delivery** — a date with `On the day` or `1 day before` fires at 09:00 local; check after a reboot (`RECEIVE_BOOT_COMPLETED`) and after a Doze period.
4. **Tap** — from a cold start and from background; both land on Dates.
5. **Theme** — language/element inversion at night; nav bar glyphs stay visible.
6. **Keyboard** — the sheet's Save stays above the keyboard on a 5-inch device.
7. **Back** — hardware back closes the sheet, then the stack, then exits.
8. **Ripple** — cards ripple within their rounded corners, not as a square.
9. **Predictive back** — the gesture previews the previous screen (Android 13+).
10. **Font scale** — 200% system font; the dock and the sheet must not clip.

---

## 8. Not built

- **Home-screen widget** — needs a native module (`react-native-android-widget` or
  a config plugin) and a design for which date it shows. Deliberately later.
- **Quick Settings tile / assistant intents** — same category.
- **OTA updates** — `updates.enabled` is false in the generated manifest. There is
  no update server, and a local-first app should not phone one.
- **App shortcuts** (long-press the icon → "Add a date") — cheap and worth doing
  next; it needs `expo-quick-actions` and a route.
