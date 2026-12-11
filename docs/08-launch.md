# Launch

What stands between this repository and a published app, in the order it has to
happen. Two kinds of item appear here, and they are labelled, because the
difference matters:

- **`[you]`** — needs an account, a payment, a legal decision, or a device. It
  cannot be done from a repository, and no amount of code removes it.
- **`[repo]`** — code, assets, or configuration that can be committed here.

Anything already done is ticked and dated, so this file does not become another
document that describes an older product.

---

## 0. Where the app actually is

| Fact | Value |
| --- | --- |
| App name | Mark The Date |
| Android package | `com.markthedate.app` |
| iOS bundle id | `com.markthedate.app`, `usesNonExemptEncryption: false` (the app encrypts nothing itself) |
| Version | `0.1.0`, `versionCode 1` |
| Network code in the app | none |
| Accounts, sync, analytics SDK, crash reporting | none |
| Local storage | SQLite (`personal_dates`, `app_meta`), schema v2 |
| Notifications | `expo-notifications`, one Android channel (`personal-dates`, HIGH) |
| Gate | typecheck, lint, format, 154 tests, schema, design tokens, both bundles, Android manifest |

The honest summary: **the app is functionally releasable, and administrat­ively
it is nowhere.** Every remaining blocker below is either paperwork, money, or a
five-minute setting nobody has set yet.

---

## 1. Decisions only the owner can make

These block real work further down, so they come first.

- [ ] `[you]` **Licence.** `LICENSE` is present but the *choice* — source-available
      vs MIT vs AGPL — is undecided. It affects whether the repository can be
      shown publicly, and it is the first thing a curious user clicks.
- [ ] `[you]` **Publisher identity.** A developer name for the stores ("Mark The
      Date" as a brand, or a personal/company name). Both stores verify it.
- [ ] `[you]` **Support email and privacy-policy URL.** Google Play requires a
      reachable privacy policy URL for *every* app, including one that collects
      nothing. Apple requires the same in App Store Connect.
- [ ] `[you]` **Analytics and crash reporting: yes or no.** Saying yes changes
      the Play Data safety form, the Apple privacy label, and this document's
      "nothing leaves the device" claim. Saying no means bugs are only reported
      by users. There is no third option where you get both.
- [ ] `[you]` **iOS at launch, or Android first.** Android-only halves the cost
      and the review time ($25 once, versus $99/year plus a Mac-only review cycle
      for some flows) and matches the catalogue's audience less well than the app
      deserves. The code is cross-platform either way.

---

## 2. Accounts and money

- [ ] `[you]` **Expo account + EAS project.** `eas.json` exists and is complete;
      EAS has never been initialised, so there is no `projectId`. One command:
      `npx eas init` in `apps/mobile`.
- [ ] `[you]` **Google Play Console** — one-off $25, identity verification
      (can take days), and a payments profile only if the app ever charges.
- [ ] `[you]` **Apple Developer Program** — $99/year, if iOS is in scope.
- [ ] `[you]` **A signing keystore you keep.** Let EAS manage it
      (`eas credentials`), but export and store a copy: losing it without Play
      App Signing enrolment is losing the ability to update the app.
- [ ] `[repo]` **`projectId` and `owner`** in `app.json` once `eas init` runs,
      plus `ios.bundleIdentifier` (`com.markthedate.app`).

---

## 3. Store listing: the part people skip and then fail review on

Google Play, minimum viable listing:

- [ ] `[repo]` App name (≤30 chars), short description (≤80), full description (≤4000).
- [ ] `[repo]` **App icon** 512×512 PNG, no alpha. The adaptive icon and
      monochrome layer already exist in `assets/`.
- [ ] `[repo]` **Feature graphic** 1024×500 PNG.
- [ ] `[repo]` **At least 2 phone screenshots** (up to 8), 16:9 or 9:16,
      ≥1080 px on the long edge. These must show the current build: the Home
      cover, the calendar, a date being added, a reminder.
- [ ] `[you]` **Data safety form.** For this app the answers are unusually
      good: no data collected, no data shared, data encrypted in transit (n/a),
      users can request deletion (the app has *Delete all personal dates*, and
      the data never leaves the device — say so in the free-text field).
- [ ] `[you]` **Content rating questionnaire** (IARC). A calendar with
      observances rates "Everyone"; the questionnaire still has to be answered.
- [ ] `[you]` **Target audience** — 13+ or 18+, and *not* "children" (COPPA and
      Play's Families policy are a different, heavier track).
- [ ] `[you]` **Ads: none**, **In-app purchases: none** — both are one-liners
      that are wrong to guess at.

Apple, if iOS is in scope:

- [ ] `[repo]` Screenshots for the 6.9″ and 6.5″ iPhone sizes (the simulator
      produces these; the app is one column and needs no iPad set).
- [ ] `[you]` **App Privacy** label: "Data Not Collected".
- [ ] `[you]` **Export compliance**: the app uses no encryption beyond the OS
      (`ITSAppUsesNonExemptEncryption` can be `false` in `app.json` —
      `[repo]`, one line, once iOS is in scope).
- [ ] `[you]` **Review notes**: the reviewer needs to be told that reminders are
      off by default and that the permission prompt appears only when the switch
      is turned on. Otherwise a reviewer sees a calendar with no notifications
      and assumes they are broken.

---

## 4. Privacy and legal

- [ ] `[repo]` A `PRIVACY.md` in the repository that says, in plain sentences:
      no account, no server, no analytics, no third-party SDK; dates and settings
      stored on the device; notification delivery by the OS; the four source
      links on observance pages are the only way off the device; deleting all
      dates in Settings erases them.
- [ ] `[you]` Host that text at a URL both stores accept.
- [ ] `[repo]` The same text inside the app (Settings → About → Privacy), so the
      claim is checkable without a browser.
- [ ] `[you]` **Trademark sanity check** on "Mark The Date" in the store listing
      — a five-minute search is cheaper than a rejection.
- [ ] `[you]` **Content provenance note.** The catalogue cites a source and a
      review date per observance (docs/06). If any record is still `provisional`,
      either review it or keep the badge: the app is designed to be honest about
      this, and a store listing should not claim more than the app does.

---

## 5. Verification that needs a device (not a simulator)

These are listed in `docs/07-android.md` §7 and none of them can be proved in
this repository. They are the difference between "the tests pass" and "it works".

- [ ] `[you]` Notification channel exists and its importance is HIGH (Android
      Settings → Apps → Mark The Date → Notifications).
- [ ] `[you]` Permission prompt appears **only** when reminders are switched on,
      never at launch.
- [ ] `[you]` A reminder fires at 09:00 local, survives a reboot, and survives
      Doze on a phone left alone overnight.
- [ ] `[you]` Tapping a reminder opens the app on the right date — cold start and
      warm start.
- [ ] `[you]` Predictive back gesture, navigation-bar glyph contrast in both
      schemes, and the keyboard not covering the sheet's Save button on iOS.
- [ ] `[you]` 200% font scale on a 320 pt-wide device: nothing clipped, nothing
      overlapping.
- [ ] `[you]` A TalkBack/VoiceOver pass over Home → add a date → save → reminder
      fired, with the screen reader on for the whole flow.
- [ ] `[you]` Airplane mode: the app is fully usable, and no error appears (there
      is no network call to fail).
- [ ] `[you]` Upgrade in place: install v1, add dates, install v2 over it — the
      dates must still be there. This is the migration test SQLite cannot run.

---

## 6. Release mechanics

- [ ] `[repo]` `eas build --profile production --platform android` must produce
      an **AAB**, not an APK. Preview and development stay APKs.
- [ ] `[you]` Internal testing track → 10–20 real people, one week → closed
      testing → open testing → **staged production rollout at 10%**, then 100%.
      Anything that only appears on a mid-range Android from 2019 appears here.
- [ ] `[you]` Watch the first 72 hours: crash rate in the Play Console, review
      text, and uninstall rate. With no analytics SDK, the Play Console is the
      only remote signal there is — another reason §1's decision matters.
- [ ] `[repo]` A `CHANGELOG.md` entry per release, and a git tag matching
      `version` in `app.json`. `autoIncrement` handles `versionCode`; nothing
      handles remembering what changed.

---

## 7. Deliberately not in the first release

Listed so that "not built" is a decision rather than an omission:

- accounts, sync, shared calendars — the product's whole promise is that there
  is no account;
- the web shell (docs/02 §5) — the browser build is a preview of the phone app;
- remote catalogue, editorial console, source diffing;
- OTA updates: `expo-updates` is **not installed**, and `eas.json` no longer
  declares update channels that nothing reads. Enabling it is a real decision
  (runtime version policy, a rollback story, and the fact that a bad update
  reaches everyone at once) and it is not required to ship;
- home-screen widget, quick actions, localisation of the UI (the catalogue spans
  20 countries and the interface is `en-GB`);
- share-sheet export and file-picker import — the paste-based pair ships because
  it works on every platform, has no permission, and cannot silently fail.

---

## 8. The shortest path, as a checklist

If the goal is "live on Play, this month":

1. `eas init` → `projectId` in `app.json` → `eas build --profile production --platform android`.
2. Write `PRIVACY.md`, host it, put the same text in Settings.
3. Answer the Data safety and content-rating forms; upload icon, feature
   graphic, and four screenshots.
4. Run §5 on one real phone. Fix only what breaks.
5. Internal testing for a week with five people who actually use birthdays.
6. Staged rollout at 10%.

Steps 1–3 are a day of work. Step 4 is the only one that can surprise you, and
it is the only one where a bug is still cheap to fix.
