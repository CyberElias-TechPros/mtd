# Changelog

Written for a person, not for a diff. Newest first.

## 1.0.0 — unreleased

The first release that is finished rather than promising.

- **The dates are the world's, and say how sure they are.** 1,051 records across
  243 of 249 countries, merged from a published MIT-licensed source with the
  hand-written ones. Every entry carries the URL it came from; 45 were read by a
  person and the other 1,007 say `provisional` on the record itself.
- **Reminders arrive when you chose.** The hour is a setting, and the clock that
  sends them runs every minute rather than once a day.
- **Unsubscribe is a button, not a link fetch.** A mail scanner opening the link
  can no longer cancel a reminder before you read it.
- **Delete your account, and mean it.** Every row, from every table, in one
  request — from the app and from a page a stranger can read.
- **Keyboard users can see where they are.** Focus is visible on every control,
  Escape closes a sheet, and headings are headings to a screen reader.

### Fixed

- A sign-in link could be used twice when two requests arrived in the same
  millisecond.
- Two devices saving at the same moment could lose one of the writes.
- A reminder whose date had already passed reported "in 0 days".
- The weekday header had two Tuesdays and two Saturdays.

## 0.1.0 — internal

The local-first app: personal dates, reminders, the observance catalogue, the
browser build, and the optional server behind it.
