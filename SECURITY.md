# Security

## Reporting a vulnerability

Email the maintainer listed on the GitHub profile for this repository, or open a
private security advisory on GitHub ("Security" → "Report a vulnerability").
Please do not open a public issue for a vulnerability.

Include what you did, what happened, and what you expected — a reproduction is
worth more than a severity rating. Expect an acknowledgement within a few days.

## Supported versions

Only the latest released build of the mobile app is supported. There is no server
component to patch, and no long-term release branch.

## The threat model, such as it is

The product is local-first, which removes most of the usual surface and leaves a
few specific ones:

| Surface | What we do | What we do not do |
| --- | --- | --- |
| Personal dates | Stored in SQLite on the device; exported only when the user asks, as text they can copy | No server, no account, no telemetry, no third-party SDKs |
| Notifications | Scheduled locally with `mtd:`-prefixed identifiers | No push tokens, so a compromised server cannot notify users |
| Catalogue | Bundled in the binary; cached with a version and a fetch time | No remote code, no remote HTML, no `eval` |
| Source links | Opened with `Linking.openURL` to an allowlisted set of hosts | Never loaded inside the app; no in-app browser with injected JS |
| Permissions | Notifications only, requested when a reminder is created | No contacts, no location, no camera, no storage |
| Build | Dependencies pinned; `npm ci` in CI; no postinstall scripts added by hand | No self-updating mechanism |

## What a compromise would mean

If an attacker gets code execution on the device, the personal dates are readable —
they are not encrypted at rest, and the app does not pretend otherwise. Encrypting
the local database with a key that ships in the app would be theatre; a real
answer needs a user-held key or the OS keychain, and that is not built.

## Out of scope

Denial of service against your own device, issues that require a jailbroken
device or a modified build, and the content of third-party pages the app links to.
