# Privacy policy

**Version 1.1 · Effective 19 December 2026**

The published version of this policy is <https://mtd.name.ng/privacy>. It is also
inside the app, offline, at **Settings → Privacy policy**, and it is the same
document in all three places — `site/scripts/check.mjs` fails the build if the
headings here and the headings in the app diverge.

The Android package is `com.markthedate.app`. The iOS bundle identifier, when
that build ships, is the same.

---

**The short version.** The app stores what you type into the app, on the device,
and sends none of it anywhere. There is no sign-in, so we never learn who you
are. There is no analytics or crash-reporting SDK, so we never learn how you use
it. Delete the app and it is gone.

## What the app stores, and where

Everything is kept in a SQLite database inside the app's private storage on your
device. Your phone keeps other apps out of it. None of it is transmitted.

| What | Why it exists |
| --- | --- |
| The dates you add — a name, an optional relationship, the kind of day, the date, how it repeats, the reminder lead time, an optional note, and a link to the observance it came from | That is the product |
| Your settings — appearance, and whether reminders are on | So the app opens as you left it |
| A cached copy of the public observance catalogue, with the time it was last read | So the calendar opens instantly and offline, and can say how old its public dates are |
| The calendar dates on which you opened the app — a date, no time, no device identifier, kept 90 days | To show you one number in Settings: whether recent reminders led to the app being opened |

Android's automatic backup is switched off for this app, so these records are not
copied into your Google account by the operating system. On iOS, when that build
ships, the system may include app data in an encrypted device backup unless you
turn iCloud Backup off — that is the operating system's behaviour, not ours, and
it is worth saying out loud.

## What is never collected

- No name, email address, phone number or postal address.
- No account, profile, password or identifier of any kind.
- No advertising identifier, device identifier, or fingerprinting.
- No location, at any precision.
- No contacts, calendar, photos, files, microphone or camera.
- No analytics, event logging or A/B testing.
- No crash reporting: if the app fails, it fails on your phone and stays there.
- No IP address reaches us from the app, because the app makes no network requests.
- The app shows no advertising, and app data is not sold or shared with anyone.

## Reminders and notifications

Reminders are scheduled by your phone, not by a server, and they are off until
you switch them on. The notification permission is requested at the moment you
turn reminders on — never at launch — and if you refuse it, the app keeps working
and says so plainly.

A reminder shows the date's name and how far away it is. Android may show that on
the lock screen. If that is too much, Android's own settings can hide sensitive
notification content for this app: *Settings → Apps → Mark The Date →
Notifications → Lock screen*.

## The one way anything leaves the device

Observance pages list their sources — the United Nations, WHO, UNESCO and others.
Tapping one opens your browser on that organisation's website, under their
privacy policy. The app does not tell us that you tapped it, or that you exist.

The links to <https://mtd.name.ng> inside the app open your browser too, and this
website receives an ordinary web request (§ *This website*).

And if you export your dates and send the file to someone, that is you choosing
to share your own data. The app does not do it, and cannot.

## Two things you can switch on, and what they send

Everything above describes the default, and the default is nothing. There is also
an optional server at `api.mtd.name.ng`, and until you switch one of the
following on yourself, the app has never made a request to it.

- **Reminders by email or notification.** You sign in with a link sent to your
  address — there is no password. The server stores the address, the time a
  reminder is due, and the label you typed for it, if you typed one. It stores
  nothing else about the date: not its kind, its relationship, its note or
  whether it repeats.
- **A backup that stays encrypted.** The app encrypts the whole of your dates
  with a passphrase you choose, on your device, before sending anything. The
  server holds the result and cannot open it: the key is derived from your
  passphrase and never leaves the device, so a copy of the database is useless to
  anyone who takes it — including us.
- Neither service carries analytics, advertising, a device fingerprint or a
  third-party script. There is no code for any of it in the app or on the server.

Both are off by default, both are turned off and deleted from Settings, and
deleting your account deletes the encrypted file and every reminder at once — not
on a schedule, immediately.

## Your controls

- **Export my dates** writes a readable JSON copy of everything the app holds.
- **Restore from a backup** reads it back on a new phone. It only adds dates; it
  never overwrites or deletes one.
- **Delete all personal dates** empties the database and cancels every scheduled
  reminder, immediately.
- **Uninstalling** removes the database. There is no copy anywhere else, so there
  is nothing else to delete.

Because we hold no data about you, there is no access request to make and no
erasure request to wait for. That is the point of the design, not a loophole in
it.

## Children

The app is not directed at children under 13, and it collects no personal data
from anyone, of any age.

## If you email us

Writing to <support@mtd.name.ng> is the only way we receive personal data, and it
is voluntary. We get your address, your message, and whatever you include. We use
it to answer you and nothing else: no mailing list, no marketing, no sharing. It
is kept in our email provider (Gmail) until the conversation is resolved, then
deleted. Ask us to delete it sooner and we will.

## This website

<https://mtd.name.ng> includes the app at `/` and these information pages. The
app itself (including the Android app) has no advertising. The six public
information pages (About, Dates, Delete account, Privacy, Support and Terms) load
Google AdSense; the app shell and the 404 page do not. When one of those pages
loads, Google receives the usual request data such as the IP address, browser
and device information, the page URL and ad interactions. Depending on your
choices and Google's configuration, Google may use cookies or similar storage
to show personalised or non-personalised ads, measure them and prevent fraud.
Google's handling is described in its own privacy and advertising policies.
We do not receive your advertising profile, and app data is not sent to Google
for advertising. The pages do not run analytics.

A `Content-Security-Policy` header limits the advertising pages to the Google
origins needed by AdSense, while the app keeps its stricter policy and can only
contact `api.mtd.name.ng` for the two optional features above. Google may not
serve personalised advertising until the required consent settings and a
Google-certified consent management platform are configured for relevant
regions. You can also control cookies and site data in your browser; blocking
them may affect advertising.

Our hosting providers — Cloudflare in front of Vercel for the pages, Vercel for
the API — record standard web-server logs: IP address, user agent, path,
timestamp. They serve the pages, keep the service running and stop abuse. They
are not used to build a profile and are not combined with anything.

## Changes to this policy

If a feature ever changes any of the above — an account, a sync, a crash reporter
— this page changes before that feature ships, with a new version number and
date, and the change is described in the release notes. A policy that says
"nothing" will not be quietly widened.

## Contact

<support@mtd.name.ng> — for privacy questions, data requests, corrections to an
observance, or anything else. If you are unhappy with the answer you are entitled
to complain to your local data-protection authority; in Nigeria that is the
Nigeria Data Protection Commission.
