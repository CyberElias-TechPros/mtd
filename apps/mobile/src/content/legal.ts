/**
 * The privacy policy, as data.
 *
 * Two copies of this document exist and both are read by people deciding whether
 * to install the app: the page at https://mtd.name.ng/privacy, which a store
 * reviewer opens, and this one, which is rendered inside the app.
 *
 * The in-app copy is the one that matters most, and it is here rather than behind
 * a link for a reason: a privacy policy that requires a network connection is a
 * policy you cannot read on a plane, in a shop, or on the phone you are about to
 * trust with your family's birthdays. It is also, quietly, a demonstration —
 * nothing else in the app fetches a page, so opening this one proves the claim.
 *
 * `site/scripts/check.mjs` asserts that every heading here appears in
 * `site/privacy.html`, so the two cannot drift apart in the dark.
 */

export type LegalBlock =
  { kind: 'paragraph'; text: string } | { kind: 'bullets'; items: string[] } | { kind: 'note'; text: string };

export type LegalSection = {
  id: string;
  /** Must match the corresponding heading on https://mtd.name.ng/privacy. */
  title: string;
  blocks: LegalBlock[];
};

export const PRIVACY_VERSION = '1.1';
export const PRIVACY_EFFECTIVE = '19 December 2026';

export const PRIVACY_SUMMARY =
  'The app stores what you type into the app, on the device, and by default sends none of it ' +
  'anywhere. You can turn on a server for two things only — reminders that arrive with the app ' +
  'closed, and a backup encrypted before it leaves — and both stay off until you do. There is no ' +
  'analytics or crash-reporting SDK, so we never learn how you use it. Delete the app and it is gone.';

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'stored',
    title: 'What the app stores, and where',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Everything is kept in a database inside the app’s private storage on your device. Your phone keeps other apps out of it. By default none of it is transmitted; the two optional services that change that are described in section 6.',
      },
      {
        kind: 'bullets',
        items: [
          'The dates you add: a name, an optional relationship, the kind of day, the date, how it repeats, the reminder lead time, an optional note, and a link to the observance it came from, if any.',
          'Your settings: appearance, and whether reminders are on.',
          'A cached copy of the public observance catalogue, with the time it was last read, so the calendar opens instantly and offline.',
          'The calendar dates on which you opened the app — stored as a date, with no time, no device identifier, and no history beyond 90 days. It exists to show you one number in Settings.',
        ],
      },
      {
        kind: 'note',
        text: 'Android’s automatic backup is switched off for this app, so these records are not copied into your Google account by the operating system.',
      },
    ],
  },
  {
    id: 'never',
    title: 'What is never collected',
    blocks: [
      {
        kind: 'bullets',
        items: [
          'No name, email address, phone number or postal address.',
          'No account, profile, password or identifier of any kind.',
          'No advertising identifier, device identifier, or fingerprinting.',
          'No location, at any precision.',
          'No contacts, calendar, photos, files, microphone or camera.',
          'No analytics, event logging or A/B testing.',
          'No crash reporting: if the app fails, it fails on your phone and stays there.',
          'No IP address reaches us by default, because the app makes no network requests until you turn on one of the two optional services described below.',
          'The app shows no advertising, and app data is not sold or shared with anyone.',
        ],
      },
    ],
  },
  {
    id: 'notifications',
    title: 'Reminders and notifications',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Reminders are scheduled by your phone, not by a server, and they are off until you switch them on. The notification permission is requested at the moment you turn reminders on — never at launch.',
      },
      {
        kind: 'paragraph',
        text: 'A reminder shows the date’s name and how far away it is. Android may show that on the lock screen. If that is too much for a shared desk, Android’s own settings can hide sensitive notification content for this app.',
      },
    ],
  },
  {
    id: 'leaving',
    title: 'The one way anything leaves the device',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Observance pages list their sources. Tapping one opens your browser on that organisation’s website, under their privacy policy. The app does not tell us that you tapped it.',
      },
      {
        kind: 'paragraph',
        text: 'The links to this website inside the app open your browser too. And if you export your dates and send the file to someone, that is you choosing to share your own data. The app does not do it, and cannot.',
      },
    ],
  },
  {
    id: 'optional',
    title: 'Two things you can switch on, and what they send',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Everything above describes the default, and the default is nothing. There is also an optional server at api.mtd.name.ng, and until you switch one of the following on yourself, the app has never made a request to it.',
      },
      {
        kind: 'bullets',
        items: [
          'Reminders by email or notification. You sign in with a link sent to your address — there is no password. The server stores the address, the time a reminder is due, and the label you typed for it, if you typed one. It stores nothing else about the date: not its kind, its relationship, its note or whether it repeats.',
          'A backup that stays encrypted. The app encrypts the whole of your dates with a passphrase you choose, on your device, before sending anything. The server holds the result and cannot open it: the key is derived from your passphrase and never leaves the device, so a copy of the database is useless to anyone who takes it — including us.',
          'Neither service carries analytics, advertising, a device fingerprint or a third-party script. There is no code for any of it in the app or on the server.',
        ],
      },
      {
        kind: 'note',
        text: 'Both are off by default, both are turned off and deleted from Settings, and deleting your account deletes the encrypted file and every reminder at once — not on a schedule, immediately.',
      },
    ],
  },
  {
    id: 'controls',
    title: 'Your controls',
    blocks: [
      {
        kind: 'bullets',
        items: [
          'Export my dates writes a readable JSON copy of everything the app holds.',
          'Restore from a backup reads it back on a new phone. It only adds dates; it never overwrites or deletes one.',
          'Delete all personal dates empties the database and cancels every scheduled reminder, immediately.',
          'Uninstalling removes the database. There is no copy anywhere else, so there is nothing else to delete.',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Because we hold no data about you, there is no access request to make and no erasure request to wait for. That is the point of the design, not a loophole in it.',
      },
    ],
  },
  {
    id: 'children',
    title: 'Children',
    blocks: [
      {
        kind: 'paragraph',
        text: 'The app is not directed at children under 13, and it collects no personal data from anyone, of any age.',
      },
    ],
  },
  {
    id: 'email',
    title: 'If you email us',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Writing to support is the only way we receive personal data, and it is voluntary. We get your address, your message, and whatever you include. We use it to answer you and nothing else: no mailing list, no marketing, no sharing. It is deleted once the conversation is resolved, or sooner if you ask.',
      },
    ],
  },
  {
    id: 'website',
    title: 'This website',
    blocks: [
      {
        kind: 'paragraph',
        text: 'mtd.name.ng includes the app at / and public information pages. The app itself (including the Android app) has no advertising. The About, Dates, Delete account, Privacy, Support and Terms pages load Google AdSense; the app shell and 404 page do not. When one of those pages loads, Google receives ordinary request data such as IP address, browser and device information, page URL and ad interactions. Depending on your choices and Google's configuration, it may use cookies or similar storage for personalised or non-personalised ads, measurement and fraud prevention. Google's own privacy and advertising policies explain its handling. We do not receive your advertising profile, and app data is not sent to Google for advertising. The pages do not run analytics. A Content-Security-Policy header limits those pages to the Google origins AdSense needs, while the app keeps a stricter policy and may contact api.mtd.name.ng only for the two optional features above. Personalised ads may not be served until required consent settings and a Google-certified consent management platform are configured for relevant regions. You can control cookies and site data in your browser; blocking them may affect advertising.',
      },
      {
        kind: 'paragraph',
        text: 'Our host records standard web-server logs — IP address, user agent, path, timestamp — to serve the pages and stop abuse. They are not used to build a profile and are not combined with anything.',
      },
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    blocks: [
      {
        kind: 'paragraph',
        text: 'If a feature ever changes any of the above — an account, a sync, a crash reporter — this page changes before that feature ships, with a new version and date, and the change is described in the release notes. A policy that says “nothing” will not be quietly widened.',
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Write to support@mtd.name.ng for privacy questions, data requests, corrections, or anything else. A person reads it. If you are unhappy with the answer you can complain to your local data-protection authority; in Nigeria, the Nigeria Data Protection Commission.',
      },
    ],
  },
];
