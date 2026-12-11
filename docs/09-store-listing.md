# Store listing

Copy that can be pasted into Google Play Console (and, later, App Store
Connect), written to the same rules as the product: say what is true, do not use
a word you would not say out loud, and put the limitation next to the benefit
rather than in a footnote.

Character counts are measured, not estimated. Play's limits are the tightest, so
they set the shape.

---

## 1. Google Play

| Field | Limit | Text | Count |
| --- | --- | --- | --- |
| App name | 30 | Mark The Date | 13 |
| Short description | 80 | Birthdays, anniversaries and observances. No account, no cloud, on your phone. | 78 |
| Full description | 4000 | below | see file |
| Privacy policy | URL | https://mtd.name.ng/privacy | — |
| Support | URL | https://mtd.name.ng/support | — |
| Contact email | — | support@mtd.name.ng | — |
| Website | URL | https://mtd.name.ng | — |

**Category:** Lifestyle (secondary: Productivity). **Tags:** calendar, birthday
reminder, holidays. **Contains ads:** no. **In-app purchases:** no.

### Short description

```
Birthdays, anniversaries and observances. No account, no cloud, on your phone.
```

Alt, if the first reads too clipped in the rail:

```
The dates that matter, kept on your phone. No account, no sync, no tracking.
```

### Full description

```
Mark The Date is a calendar for the two kinds of date people actually keep: the ones that are yours, and the ones the world marks.

YOUR DATES
Birthdays, anniversaries, memorials, a rent that falls on the 5th. Add a name, the date, how it repeats — yearly, monthly, weekly, or once — and a note you will be glad of later ("Allergic to lilies"). Every date can carry its own reminder lead time, from on the day to a month ahead.

PUBLIC OBSERVANCES
Forty-eight observances across twenty countries, from World Water Day to the days a country marks. Every record carries its source and the date it was last reviewed, so you can check it rather than trust it. Some dates move each year — Easter and everything calculated from it — and the app says so where it happens.

ONE CALENDAR, BOTH HALVES
A month grid with marks for what falls on each day. A home page that tells you what today is, and what is next. Where one of your dates lands on a public observance, the app tells you that too — because it is computed, not curated.

NO ACCOUNT
There is nothing to sign in to. No email address, no password, no profile, no verification code. The app works the first time you open it, and it works on a plane.

NOTHING LEAVES YOUR PHONE
Your dates live in a database on your device. There is no server, no sync, no analytics, no crash reporting, no advertising identifier, and no network code in the app at all. There is no copy of your data anywhere else — which also means there is nothing to breach, sell, or hand over.

EXPORT AND RESTORE
An export you cannot restore is a screenshot, not a backup. Settings writes a complete, readable copy of everything the app holds; Restore reads it back on a new phone. It only ever adds dates, never overwrites them, and running it twice is safe.

REMINDERS ON YOUR TERMS
Reminders are off until you ask, and the permission prompt appears at that moment — never at launch. They are delivered by your phone's operating system, which means an aggressive battery saver can delay them. The app is a memory aid, not an alarm: do not rely on it for medication or a court date.

DELETE EVERYTHING, PROPERLY
One row in Settings empties the database and cancels every reminder. Uninstalling does the same. There is no copy to request and no account to close.

ACCESSIBLE BY DEFAULT
Text contrast is measured against WCAG AA by a test rather than an eye, the app follows your system's reduced-motion setting, it works at 200% text size, and every control has a screen-reader label.

FREE, WITH NO CATCH
No advertising, no in-app purchases, no upsell, no "pro" tier holding the useful part hostage.

The whole privacy policy is inside the app, offline, at Settings → Privacy policy. It is short.
```

### What's new (release notes for 1.0.0)

```
First release.
```

(0.1.0 → 1.0.0 is deliberate: the first build people see should not be called
0.1. Anything below 1.0 signals a beta, and Play will not let you fix that
impression except by shipping again.)

### Graphics

| Asset | Spec | State |
| --- | --- | --- |
| App icon | 512×512 PNG, no alpha | `apps/mobile/assets/icon.png` is 1024²; export a 512² copy |
| Feature graphic | 1024×500 PNG/JPEG, no transparency | **to make** |
| Phone screenshots | 2–8, min 1080 px on the long edge | **to capture** — list below |
| Tablet screenshots | optional | not needed: `supportsTablet` is false |

**Screenshot shot list**, in the order that tells the story:

1. **Home** — the cover, today's date, the timeline. Caption: *"Today, and what's next."*
2. **My Dates** — four or five real dates, one with a note. Caption: *"Birthdays, anniversaries, the things you'd rather not forget."*
3. **Calendar** — a month with both halves marked. Caption: *"Your dates and the world's, on one grid."*
4. **Add a date** — the sheet, partly filled. Caption: *"A reminder lead time of your choosing."*
5. **Settings → Privacy policy** — the top of the policy. Caption: *"Nothing is collected. The policy is in the app."*

Use a real phone at 1080×2400 or larger, light scheme for 1–4 and light for 5
too (consistency beats variety on a store page), and **no device frame or
marketing banner** — Play shows the raw image, and a fake phone bezel reads as an
advert rather than a screenshot.

### Data safety form

The answers, exactly:

- Does your app collect or share any of the required user data types? **No.**
- Is all of the user data encrypted in transit? **N/A** — no data leaves the device.
- Do you provide a way for users to request that their data be deleted? **Yes** — the app deletes everything locally (Settings → Delete all personal dates). No request is needed because no data is held; say that in the free-text field.
- Is data collection optional? **N/A.**
- Play's "Data deletion" URL: `https://mtd.name.ng/support` (it explains, in §3, exactly how to delete everything).

### Content rating (IARC questionnaire)

- Category: **Utility / Productivity**.
- Violence, sexuality, language, controlled substances, gambling: **no** to all.
- User-generated content or social features shared with other users: **no**.
- Shares location: **no**. Purchases: **no**. Ads: **no**.
- Expected result: **Everyone / 3+**.

### Target audience

**13+**, and *not* enrolled in the Families programme. The app collects nothing,
so it would technically be safe for children — but the catalogue includes
religious and commemorative content, and the Families policy is a substantially
heavier review track with no upside here.

---

## 2. App Store Connect (when iOS ships)

| Field | Limit | Text | Count |
| --- | --- | --- | --- |
| Name | 30 | Mark The Date | 13 |
| Subtitle | 30 | Dates worth remembering | 23 |
| Promotional text | 170 | below | 152 |
| Keywords | 100 | below | 77 |

**Promotional text**

```
Birthdays, anniversaries and public observances in one calendar. No account, no sync, nothing uploaded — your dates live on your phone and nowhere else.
```

**Keywords**

```
birthday,anniversary,reminder,calendar,observances,no account,offline,private
```

- **Privacy:** Data Not Collected. (`app.json` already declares
  `NSPrivacyTracking: false` and no collected data types; `site/scripts/check.mjs`
  fails if that ever changes without the policy changing too.)
- **Support URL:** https://mtd.name.ng/support
- **Marketing URL:** https://mtd.name.ng
- **Privacy policy URL:** https://mtd.name.ng/privacy
- **Review notes:** "Reminders are off by default and the notification
  permission is requested only when the switch is turned on (Settings → Personal
  reminders). No account is required and there is no network code; the app is
  fully usable in airplane mode."

---

## 3. The two things reviewers actually reject for

1. **A privacy policy URL that does not load.** `https://mtd.name.ng/privacy`
   must resolve over HTTPS with no redirect chain and no authentication. Check it
   from a phone on mobile data, not from the same network that deployed it.
2. **A permission the listing does not explain.** `POST_NOTIFICATIONS` is the only
   runtime permission. The description says what it is for (§ *Reminders on your
   terms*), and the app requests it at the moment of use.

Both are covered. What is left is the paperwork in `docs/08-launch.md`.
