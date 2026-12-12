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
| Version | `0.1.0` locally; the first published build should be **1.0.0** (docs/09) |
| Website | **`https://mtd.name.ng`** — owned, built, not yet deployed (`site/`) |
| Privacy policy | `https://mtd.name.ng/privacy`, and the same text inside the app |
| Support | `https://mtd.name.ng/support` · `support@mtd.name.ng` |
| Network code in the app | none |
| Accounts, sync, analytics SDK, crash reporting | none |
| Local storage | SQLite (`personal_dates`, `app_meta`), schema v2 |
| Notifications | `expo-notifications`, one Android channel (`personal-dates`, HIGH) |
| Gate | typecheck, lint, format, 154 tests, schema, design tokens, both bundles, Android manifest |

The honest summary: **the app is functionally releasable, and administrat­ively
it is nowhere.** Every remaining blocker below is either paperwork, money, or a
five-minute setting nobody has set yet.

---

## 0b. Two things, two homes

"Hosting" means something different for each of the two artefacts here, and only
one of them belongs on Vercel.

| What | Runs on | Hosted by | Notes |
| --- | --- | --- | --- |
| **The product** — the app, and the website that is the app | the user's phone, and `https://mtd.name.ng` | **Google Play**, and **Vercel** for the web build | One Expo codebase, two targets. The web build ships from the same project |
| **The pages** — privacy, terms, support, about | `https://mtd.name.ng/{privacy,terms,support,about}` | The same Vercel project | Static files, no build step, copied into the deployment by the build |

### One Vercel project: `mtd.name.ng`

| Vercel field | Value |
| --- | --- |
| Project name | `mtd` |
| **Root Directory** | **`apps/mobile`** |
| **Framework Preset** | **Other** — *not* "Expo" |
| **Build Command** | `node scripts/build-web.mjs` |
| **Output Directory** | `dist` |
| **Install Command** | `npm ci` |
| Node.js Version | 22.x (`engines` requires ≥ 22.5) |

What deploys out of that build:

```text
/            the app (the web export — one shell, client-side routing)
/about       what Mark The Date is, and what the browser build can and cannot do
/privacy     the policy, the same text the app carries offline
/terms       the terms
/support     what to write to, and what happens next
/404         the page for a URL that is neither
```

`apps/mobile/vercel.json` holds the build, the output directory, the rewrite, the
security headers and the CSP, so the dashboard needs only the root directory and
the preset. The three things in that file that are not optional:

- **The rewrite** to `/index.html`, with the pages excluded from it. The export is
  a single page with a client-side router, so `/calendar` exists only in the
  browser's history. Without the rewrite, a shared link to any screen is a 404;
  with a careless rewrite, `/privacy` would serve the app instead of the policy a
  store reviewer is trying to read.
- **`style-src 'self' 'unsafe-inline'`.** React Native Web draws with inline
  style attributes, so the app cannot run under the stricter policy the pages
  alone shipped with. Scripts stay `'self'` — nothing is inlined as code, and the
  pages still load no script at all.
- **`cleanUrls`.** `/privacy`, never `/privacy.html`, because that is the URL in
  the policy, in the app, and in both store consoles.

The "Expo" preset is wrong here: it assumes a dev server and a framework adapter,
and it overrides the export. "Other" plus the explicit build command is the
honest configuration, and it is the one `npm run check` and `node
site/scripts/check.mjs` already prove builds.

There is no second project and no site-level `vercel.json`: the pages ship inside
the app's deployment, and a header edited in one place cannot drift from the
other. Before the app came to `/`, `site/` was its own project with its own
configuration and a stricter CSP — that configuration now lives in
`apps/mobile/vercel.json`, where the deployment actually reads it.

The web build is **not the phone app**, and the site says so on `/about` rather
than hiding it: it swaps SQLite for the browser's `localStorage`, reminders are
`unsupported` because browsers cannot deliver a notification after the tab
closes, and export/restore is the only way data crosses between the two. That is
a rendering of the same product, not a second one — which is why it can be the
front door without being a false promise.

### Hosting the app itself

Not Vercel, and not any web host:

```bash
cd apps/mobile
npx eas init                              # once: links the project, writes projectId
npx eas build --profile production --platform android
npx eas submit --profile production --platform android
```

EAS builds the `.aab` on Expo's machines (no Android SDK needed locally), Play
carries it, and Play is where "hosting" ends. `docs/07-android.md` covers the
build profiles; `docs/09-store-listing.md` covers what Play asks for on the way
in.

---

## 1. Decisions only the owner can make

These block real work further down, so they come first.

- [ ] `[you]` **Licence.** `LICENSE` is present but the *choice* — source-available
      vs MIT vs AGPL — is undecided. It affects whether the repository can be
      shown publicly, and it is the first thing a curious user clicks.
- [ ] `[you]` **Publisher identity.** A developer name for the stores ("Mark The
      Date" as a brand, or a personal/company name). Both stores verify it.
- [x] `[repo]` **Privacy-policy and support URLs.** Written, generated and
      checked: `https://mtd.name.ng/privacy` and `/support`.
- [ ] `[you]` **A mailbox at `support@mtd.name.ng`.** Every page, the policy, the
      support copy and the app's Settings screen point at it. It has to exist, or
      the one promise the product makes ("a person reads it") is false.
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

- [ ] `[you]` **DNS for `mtd.name.ng`.** Add the domain to Vercel, then the `A` /
      `CNAME` records at `name.ng` — exact values in `site/README.md`.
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

## 2b. Making `mtd.name.ng` an app-link domain (after the first build)

Not configured yet, deliberately. Today `https://mtd.name.ng/privacy` opens the
browser, which is the correct behaviour for a policy page. App links are what a
future "share a date" link needs, and they require two files that cannot be
written before a build exists.

**Android** (`site/.well-known/assetlinks.json`) — the certificate fingerprint
comes from EAS credentials after the first production build:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.markthedate.app",
      "sha256_cert_fingerprints": ["<SHA-256 from `eas credentials`>"]
    }
  }
]
```

Then in `app.json`, inside `expo.android`:

```json
"intentFilters": [
  {
    "action": "VIEW",
    "autoVerify": true,
    "data": [{ "scheme": "https", "host": "mtd.name.ng", "pathPrefix": "/date" }],
    "category": ["BROWSABLE", "DEFAULT"]
  }
]
```

The `pathPrefix` matters: verifying the whole domain would intercept `/privacy`
and `/support` too, and a policy page that opens an app instead of showing text
is a support ticket from every user who taps it in a store listing.

**iOS** (`site/.well-known/apple-app-site-association`) — needs the Apple Team ID:

```json
{ "applinks": { "apps": [], "details": [{ "appID": "<TEAMID>.com.markthedate.app", "paths": ["/date/*"] }] } }
```

and in `app.json`, inside `expo.ios`: `"associatedDomains": ["applinks:mtd.name.ng"]`.

Both files must be served as `application/json` with no redirect — Vercel does
this for `.well-known` paths, but check with `curl -sI` after deploying. Verify
Android with `adb shell pm get-app-links com.markthedate.app` (expect `verified`).

---

## 3. Store listing: the part people skip and then fail review on

Google Play, minimum viable listing — **the copy is written and measured in
[`docs/09-store-listing.md`](09-store-listing.md)**, ready to paste:

- [x] `[repo]` App name, short description (78/80), full description, release
      notes, keywords, and the alt short description.
- [ ] `[repo]` **App icon** 512×512 PNG, no alpha. The 1024² master exists; a 512²
      export is a one-liner.
- [ ] `[repo]` **Feature graphic** 1024×500 PNG.
- [ ] `[repo]` **Two to eight phone screenshots** ≥1080 px on the long edge, taken
      on a real device. `docs/09` §1 lists the five shots and their captions.
- [ ] `[you]` **Data safety form.** The exact answers are in `docs/09` §1: no data
      collected, no data shared, deletion explained in the free-text field.
- [ ] `[you]` **Content rating questionnaire** (IARC) — answers and the expected
      "Everyone / 3+" result are in `docs/09` §1.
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

- [x] `[repo]` **`PRIVACY.md`**, written in plain sentences, in the repository.
- [x] `[repo]` **The same policy inside the app**, offline, at Settings → Privacy
      policy — rendered from `src/content/legal.ts`, not a web view.
- [x] `[repo]` **The published URL**, `https://mtd.name.ng/privacy`, generated
      from the same text (`site/privacy.html`). `site/scripts/check.mjs` fails CI
      if any of the three drifts from the others.
- [ ] `[you]` **Deploy `site/`** and point the domain at it (`site/README.md`).
      Until DNS resolves, the URL that both stores require returns nothing.
- [x] `[repo]` **Terms of use**, `https://mtd.name.ng/terms`, and a support page
      with the four causes of a missing reminder.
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

1. **Point the domain at the site.** Add `mtd.name.ng` to Vercel, deploy `site/`
   (no build command), add the `A`/`CNAME` records. `curl -sI
   https://mtd.name.ng/privacy` must return 200 before anything else happens —
   the store form will ask for that URL first.
2. **Create `support@mtd.name.ng`.** Every page and the app itself point at it.
3. `eas init` → `projectId` in `app.json` → `eas build --profile production
   --platform android` → `eas submit`.
4. Copy `docs/09-store-listing.md` into Play Console. Make the feature graphic and
   five screenshots (the shot list and captions are in that document).
5. Answer Data safety and content rating with the answers in `docs/09` §1.
6. Run §5 on one real phone. Fix only what breaks.
7. Internal testing for a week with five people who actually use birthdays, then
   staged rollout at 10%.

Steps 1–5 are a day of work, and the words are already written. Step 6 is the
only one that can surprise you, and the only one where a bug is still cheap.
