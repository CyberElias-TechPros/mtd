# Mark The Date — Complete Screen Inventory

**Status:** Proposed. Every screen the product could reasonably need, with the release each belongs to.
**Companion documents:** [Refined master plan](01-refined-master-plan.md) §9 (navigation) · [Comprehensive plan](02-comprehensive-master-plan.md) §9 (screen inventory) and §8 (requirements)

---

## How to read this document

**Phase labels**

| Label | Meaning |
| --- | --- |
| **MVP** | Release 1. Required for a credible, usable first release. |
| **V1** | Release 2–3. Optional accounts and synchronization, richer planning, more content. |
| **V2** | Release 4. Shared calendars, verified partners, organization features. |

**ID scheme.** `AREA-nn`. IDs are stable and should be referenced from the backlog, designs, and test cases so that a screen is traceable from plan to release.

**What counts as a screen.** Distinct navigable destinations. Bottom sheets, dialogs, and confirmation states are listed where they carry real work (an editor, a consent step, a destructive confirmation), and are marked *(sheet)* or *(dialog)*.

**Every screen in this document must also define** its purpose, entry points, primary and secondary actions, data dependencies, validation rules, loading, empty, error, offline and permission-denied states, accessibility behaviour, analytics events, and acceptance criteria. That requirement is stated once here rather than repeated per row.

---

## 1. Summary

**127 in-app screens and states**, plus 7 internal editorial screens that do not ship in the app.

| Area | MVP | V1 | V2 | Total |
| --- | ---: | ---: | ---: | ---: |
| Launch and onboarding | 8 | 2 | 0 | 10 |
| Home | 2 | 2 | 0 | 4 |
| Observance discovery | 10 | 3 | 1 | 14 |
| Calendar | 4 | 3 | 1 | 8 |
| Personal dates | 7 | 6 | 2 | 15 |
| Ideas, gifts, and action | 7 | 2 | 3 | 12 |
| Saved items | 1 | 2 | 0 | 3 |
| Reminders and notifications | 4 | 3 | 0 | 7 |
| Accounts and synchronization | 0 | 12 | 0 | 12 |
| Settings and preferences | 10 | 1 | 0 | 11 |
| Privacy, data, and legal | 7 | 3 | 1 | 11 |
| Support and feedback | 6 | 2 | 0 | 8 |
| System and edge states | 7 | 5 | 0 | 12 |
| **Total** | **73** | **46** | **8** | **127** |

### Sizing warning

Seventy-three MVP entries is not a build plan; it is the complete surface a mature MVP eventually needs. Of that 73, six are bottom sheets or dialogs rather than destinations, seven are system states implemented as reusable components, and eight are steps within the single onboarding flow. Even so, a first release that ships all of it is larger than a lean team should attempt in one pass.

A defensible first build is roughly **30 routes**. The merges below take 73 to about 50 without losing any capability, and the second group takes it to the 30-route cut.

**Merge without losing capability (73 → ~50)**

| Merge | Effect |
| --- | --- |
| ONB-03, ONB-04, ONB-05 into one preferences step | −2 screens, one decision surface |
| OBS-02, OBS-03, OBS-04 into Explore with a segmented control | −2 |
| CAL-02 agenda as a toggle on CAL-01 month | −1 |
| PER-05 recurrence and PER-06 reminder as sections of the PER-03 form | −2 |
| IDEA-05 and IDEA-06 folded into the Ideas hub tab and IDEA-02 detail | −2 |
| SET-02 … SET-10 into three scrollable screens: preferences, notifications, privacy and display | −6 |
| PRV-04 and PRV-09 into PRV-01 and NOT-03 | −2 |
| SUP-04, SUP-05, SUP-06 into one report form with a reason selector | −2 |

**The 30-route first cut** — onboarding (3), Home (1), Explore and observance detail (5), Calendar (2), My Dates and the add/edit form (3), Ideas hub and detail (3), Saved (1), Settings (3), Privacy and legal (4), Support (2), plus the shared system states (0 routes, components). Everything else arrives in the release that can support it.

---

## 2. Navigation model

### Primary structure

Five bottom tabs, with Settings reached from the header rather than occupying a tab. Six permanent tabs crowds the bar on small Android devices, and Settings is not a daily destination.

| Tab | Stack contents |
| --- | --- |
| **Home** | Home dashboard → Today's observances → Observance detail |
| **Explore** | Explore hub → Category / Region / Country → Search results → Observance detail → Sources |
| **Calendar** | Month ⇄ Agenda → Day detail → Observance or personal date detail |
| **My Dates** | List → Date detail → Add/Edit form → Recurrence → Reminder |
| **Ideas** | Ideas hub → Idea detail → Occasion-scoped ideas → Report |

**Modals and full-screen flows** (outside the tab stacks): onboarding, add/edit personal date, search, filters, account and authentication, export, deletion, and all consent steps.

**Deep links**

| Link | Destination |
| --- | --- |
| `mtd://observance/{id}` | OBS-08 |
| `mtd://date/{id}` | PER-02 |
| `mtd://ideas/{occasionId}` | IDEA-04 |
| `mtd://settings/{section}` | SET-02 … SET-10 |
| `mtd://reports/{id}` | SUP-08 (V1) |

**Notification actions** — Snooze, Mark handled, and Open, resolving to PER-02 or OBS-08. These are behaviours, not screens, but they need their own designs and tests.

**Widgets and OS surfaces** (V1–V2) — today widget, lock-screen glance, quick-add shortcut. Listed in §13 because they consume the same data as Home and Calendar without being screens.

---

## 3. Launch and onboarding

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| ONB-01 | Launch / splash | Load local data, restore session, route to onboarding or Home. No user action. | MVP |
| ONB-02 | Welcome | Explain the dual proposition in one screen — know what today means for the world, and for the people you love; "Get started" or "I already have an account". | MVP |
| ONB-03 | Region and country | Pick the country whose observances lead the experience; "Show all regions" and skip both allowed. | MVP |
| ONB-04 | Language | Choose interface and content language; falls back to device locale. | MVP |
| ONB-05 | Interests | Choose which observance categories appear on Home; all selectable, none required. | MVP |
| ONB-06 | Notification primer | Explain reminder value in context, then request OS permission; graceful decline path. | MVP |
| ONB-07 | First personal date | Offered **after** real content is visible, never before; invite one birthday or anniversary, explain local-only storage at the point of entry, allow skip. Reuses PER-03. | MVP |
| ONB-08 | Guest or account | State that the app works without an account and what an account adds later. | V1 |
| ONB-09 | Handoff to Home | Short confirmation of choices with a way back into onboarding settings. | MVP |
| ONB-10 | What's new | Post-update release notes for returning users. | V1 |

## 4. Home

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| HOME-01 | Home dashboard | **The merge point for both halves.** Three bands in fixed order: today in the world, coming up for you, and where the two intersect. Plus one or two ideas and an offline/stale indicator. | MVP |
| HOME-02 | Today's observances | Full list for today, including minor observances collapsed on Home. | MVP |
| HOME-03 | Weekly briefing | "This week" summary of observances and personal dates with preparation prompts. | V1 |
| HOME-04 | Edit home | Choose which modules appear and in what order. | V1 |

## 5. Observance discovery

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| OBS-01 | Explore hub | Entry to categories, regions, and curated collections; search field. | MVP |
| OBS-02 | Category browse | Observances in one category, chronological; refine by region. | MVP |
| OBS-03 | Region browse | Countries and regions with supported coverage, honestly labelled. | MVP |
| OBS-04 | Country detail | Observances observed in that country plus a coverage-quality note. | MVP |
| OBS-05 | Search | Query entry with recent searches and suggested observances. | MVP |
| OBS-06 | Search results | Ranked results with result count, sort, and filter access. | MVP |
| OBS-07 | Filter panel *(sheet)* | Category, region, date range, and verification status; apply, reset, show count. | MVP |
| OBS-08 | Observance detail | Name, date and date rule, description, scope, sources, verification status, related ideas, save and share. | MVP |
| OBS-09 | Sources and verification *(sheet)* | Source list, source type, last reviewed, editorial notes, uncertainty. | MVP |
| OBS-10 | Coverage statement | What is reviewed, what is incomplete, what "verified" means, how to report an error. | MVP |
| OBS-11 | Related observances | Same week, same community, or same category. | V1 |
| OBS-12 | Collections | Curated sets such as "festivals of light" or "days of remembrance". | V1 |
| OBS-13 | Calendar system view | Alternative calendar rendering for an observance, where supported. | V1 |
| OBS-14 | Compare regions | See where an observance is and is not official. | V2 |

## 6. Calendar

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| CAL-01 | Month view | Observances and personal dates on a month grid; tap a day. | MVP |
| CAL-02 | Agenda / upcoming | Continuous upcoming list grouped by month. | MVP |
| CAL-03 | Day detail *(sheet)* | Everything on one day, observances and personal dates, with add action. | MVP |
| CAL-04 | Calendar filters *(sheet)* | Show observances, personal dates, or both; filter by category and region. | MVP |
| CAL-05 | Week view | Seven-day view with times where relevant. | V1 |
| CAL-06 | Calendar import / export | ICS import and export with scope and privacy warnings. | V1 |
| CAL-07 | Year overview | Year at a glance, density by month. | V1 |
| CAL-08 | Year in review | Personal retrospective of occasions marked. | V2 |

## 7. Personal dates

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| PER-01 | My Dates list | Upcoming first, grouped by month; filter by type and category; add action. | MVP |
| PER-02 | Personal date detail | Date, type, recurrence, reminder, notes, related ideas, edit and delete. | MVP |
| PER-03 | Add personal date | Type picker then form: label, date, type, optional notes; validation and save. | MVP |
| PER-04 | Edit personal date | Same form, prefilled, with an explicit save and discard path. | MVP |
| PER-05 | Recurrence editor | One-time, annual, custom; leap-day handling; end conditions. | MVP |
| PER-06 | Reminder editor | Advance notice choices, time of day, multiple reminders, quiet-hour interaction. | MVP |
| PER-07 | Delete confirmation *(dialog)* | Explain what is removed, including scheduled reminders; confirm or cancel. | MVP |
| PER-08 | Personal categories | Create, rename, reorder, delete user categories such as Family or Work. | V1 |
| PER-09 | Person detail | Optional recipient profile: relationship, interests, sizes, budget, gift notes. | V1 |
| PER-10 | Occasion plan | Preparation checklist and saved ideas for one upcoming occasion. | V1 |
| PER-11 | Memorial detail | Respectful variant of PER-02 for memorials and remembrance dates. | V1 |
| PER-12 | Import from contacts | Select contacts to add birthdays, with explicit consent and no bulk upload. | V1 |
| PER-13 | Bulk actions | Multi-select to recategorize, export, or delete. | V1 |
| PER-14 | Shared calendar | A personal calendar shared with named people. | V2 |
| PER-15 | Group detail | Members, roles, shared dates, invitations. | V2 |

## 8. Ideas, gifts, and action

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| IDEA-01 | Ideas hub | Tabs for gifts, celebration, messages, and kindness; budget filter visible. | MVP |
| IDEA-02 | Idea detail | What it is, why it suits the occasion, rough cost, effort, requirements, save, dismiss, report. | MVP |
| IDEA-03 | Ideas filters *(sheet)* | Budget, effort, setting, accessibility, group size, equipment needed. | MVP |
| IDEA-04 | Occasion-scoped ideas | Suggestions for one observance or personal date, mixing material and non-material. | MVP |
| IDEA-05 | Kindness and good deeds | Actions with time, cost, and access requirements stated plainly. | MVP |
| IDEA-06 | Service idea detail | Adds supervision, training, safeguarding, and permission requirements where relevant. | MVP |
| IDEA-07 | Gift by budget | Browse within a chosen budget band, including zero-cost. | V1 |
| IDEA-08 | Disclosure *(sheet)* | Sponsored, affiliate, or partner relationship explained where commercial links exist. | V1 |
| IDEA-09 | Report an idea *(sheet)* | Reasons, optional detail, confirmation; routes to SUP-06. | MVP |
| IDEA-10 | Verified partner detail | Organization information, verification basis, and reporting route. | V2 |
| IDEA-11 | Donation flow | Only if introduced, with compliance review; explicitly out of MVP scope. | V2 |
| IDEA-12 | Group campaign | Organize a collective action around an occasion. | V2 |

## 9. Saved items

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| SAV-01 | Saved hub | Saved observances, ideas, and dates in one place with counts. | MVP |
| SAV-02 | Collection | Named group of saved items, such as a plan for one occasion. | V1 |
| SAV-03 | Handled items | Archive of items marked done, kept for reflection and re-use. | V1 |

## 10. Reminders and notifications

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| NOT-01 | Notification settings | Master switch, per-category toggles, quiet hours, default lead time. | MVP |
| NOT-02 | Default reminder timing | Set the default advance notice applied to new personal dates. | MVP |
| NOT-03 | Permission denied | Explain what will not happen, how to enable it, and that the rest still works. | MVP |
| NOT-04 | System settings help | Step-by-step guidance per platform to reach OS notification settings. | MVP |
| NOT-05 | Notification history | What was scheduled and what was delivered, where the platform allows. | V1 |
| NOT-06 | Observance notifications | Opt in to seasonal or notable-observance nudges, off by default. | V1 |
| NOT-07 | Snooze picker *(sheet)* | Snooze an occasion reminder to later today, tomorrow, or a chosen date. | V1 |

## 11. Accounts and synchronization

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| ACC-01 | Account intro | What an account adds, what it will upload, and that it is optional. | V1 |
| ACC-02 | Sign up | Email and password or magic link; minimal fields; inline validation. | V1 |
| ACC-03 | Sign in | Credentials, magic link, error and lockout states. | V1 |
| ACC-04 | Verification sent | Confirm the email link was issued; resend with rate-limit handling. | V1 |
| ACC-05 | Password reset | Request and set a new password; expired-link handling. | V1 |
| ACC-06 | Sync consent | Exactly which records upload, what stays local, and a required confirmation. | V1 |
| ACC-07 | Sync status | Last synced, pending items, errors, and a retry action. | V1 |
| ACC-08 | Conflict resolution | When two devices changed the same record; choose or merge. | V1 |
| ACC-09 | Sync settings | Enable, disable, and what disabling does to cloud copies. | V1 |
| ACC-10 | Profile | Display name, email, and password change. | V1 |
| ACC-11 | Sessions and devices | Active sessions with revoke controls. | V1 |
| ACC-12 | Sign out | Confirm, and state whether local data is kept. | V1 |

## 12. Settings and preferences

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| SET-01 | Settings hub | Grouped entry points; version and account state at the bottom. | MVP |
| SET-02 | Region and country | Change lead country; explains the effect on Home and Explore. | MVP |
| SET-03 | Language | Interface language and content-language preference. | MVP |
| SET-04 | Time zone | Automatic or manual, with what depends on it. | MVP |
| SET-05 | Date and time format | Date order, 12/24-hour clock, first day of week. | MVP |
| SET-06 | Calendar system | Display preference for non-Gregorian systems where supported. | V1 |
| SET-07 | Observance visibility | Which categories and regions appear in feeds and the calendar. | MVP |
| SET-08 | Appearance | Light, dark, or system; text size. | MVP |
| SET-09 | Accessibility | Reduced motion, stronger contrast, larger touch targets, screen-reader hints. | MVP |
| SET-10 | Analytics and diagnostics | Opt-in or opt-out for product analytics and crash reporting. | MVP |
| SET-11 | About and licenses | Version, build, acknowledgements, open-source licences, contact. | MVP |

## 13. Privacy, data, and legal

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| PRV-01 | Privacy centre | Plain-language summary of what is stored where, with links to controls. | MVP |
| PRV-02 | Privacy policy | Full policy, versioned, with an effective date. | MVP |
| PRV-03 | Terms of service | Terms, acceptable use, and content-licence terms. | MVP |
| PRV-04 | Data and storage explained | What lives on the device, what is synced, what happens on uninstall. | MVP |
| PRV-05 | Export my data | Choose scope and format; produce a file the user can keep. | MVP |
| PRV-06 | Delete local data *(dialog)* | Destructive confirmation with a clear statement of consequences. | MVP |
| PRV-07 | Delete account | Consequence summary, confirmation, and any grace period. | V1 |
| PRV-08 | Deletion status | What was deleted, what is pending, and any retention still applying. | V1 |
| PRV-09 | Permissions explained | Why each OS permission is requested and what happens if refused. | MVP |
| PRV-10 | Content licensing | Sources, attributions, and how descriptions are licensed. | V1 |
| PRV-11 | Tracking notice | Web-surface cookie or analytics notice, only if a web surface exists. | V2 |

## 14. Support and feedback

| ID | Screen | Purpose and primary actions | Phase |
| --- | --- | --- | --- |
| SUP-01 | Help centre | Searchable FAQ covering dates, reminders, privacy, and sync. | MVP |
| SUP-02 | Contact support | Message form with optional diagnostic attachment, clearly disclosed. | MVP |
| SUP-03 | Report incorrect observance | Which record, what is wrong, what the correct information is, and a source. | MVP |
| SUP-04 | Report a bug | What happened, what was expected, optional screenshot and logs. | MVP |
| SUP-05 | Send feedback | Feature requests and general feedback. | MVP |
| SUP-06 | Report an idea | Route reached from IDEA-09 for inappropriate or unsafe suggestions. | MVP |
| SUP-07 | Security report | How to report a vulnerability responsibly. | V1 |
| SUP-08 | My reports | Status of reports the user submitted, if accounts exist. | V1 |

## 15. System and edge states

These are not optional polish. Each is a designed screen or state, and several are the difference between a trustworthy app and a confusing one.

| ID | State | Purpose and behaviour | Phase |
| --- | --- | --- | --- |
| SYS-01 | Offline | Persistent, non-blocking indication; cached content still usable. | MVP |
| SYS-02 | Stale content | Marks observance data that may have changed since it was cached. | MVP |
| SYS-03 | Load error | Explain what failed, offer retry, keep the rest of the screen usable. | MVP |
| SYS-04 | Maintenance | Planned unavailability with expectation setting. | MVP |
| SYS-05 | Force update | Required update with store link and no dismiss. | MVP |
| SYS-06 | Rate limited | Too many requests; when to try again. | V1 |
| SYS-07 | Empty states | Templates for no dates, no saved items, no results, no ideas for an occasion. | MVP |
| SYS-08 | Permission denied | Per-permission variant, always with a working fallback path. | MVP |
| SYS-09 | Session expired | Re-authenticate without losing unsaved work where possible. | V1 |
| SYS-10 | Storage or migration failure | Local database upgrade failed or device storage full; recovery path. | V1 |
| SYS-11 | Unsupported device | OS version below support floor, with an explanation. | V1 |
| SYS-12 | Restore in progress | Device restore or sync of a large calendar; progress and safe exit. | V1 |

## 16. Beyond the mobile app

**Editorial and administration (internal, not shipped in the app).** A separate web surface or, initially, direct database access with a documented procedure:

- ADM-01 Editorial queue
- ADM-02 Observance editor with date-rule builder
- ADM-03 Source records and licensing evidence
- ADM-04 Review and publish step
- ADM-05 Corrections inbox, fed by SUP-03
- ADM-06 Coverage dashboard by region and category
- ADM-07 Audit log of editorial actions

Shipping admin inside the mobile app would be a security liability. Start with database access plus process, and build ADM-01 to ADM-05 only when editorial volume justifies it.

**OS surfaces** (V1–V2): today widget, lock-screen glance, quick-add shortcut, share-sheet target for adding a date from elsewhere.

**No public web version is planned.** If one is added later it reuses OBS, PRV, and SUP screens and must be treated as a separate surface with its own accessibility and legal review.

**Shared occasions and events** (12 further screens — invitations, RSVP, host controls, verified publishing, private albums) are proposed but **not counted in the totals above**, because they are not approved scope. They are specified in the [events and social scope assessment](07-events-social-scope.md) §14 and should be folded into this inventory only if the scope is approved.

---

## 17. Deliberately not screens

To keep scope bounded, these are not designed or built:

- A social feed, likes, or comments on observances.
- A public profile or public calendar.
- In-app chat or messaging between users.
- Onboarding carousels longer than the steps listed.
- A separate "discover" and "search" tab; search lives in Explore.
- Per-observance discussion or user-submitted descriptions.
- Donation checkout inside the MVP.

---

## 18. Open questions this inventory exposes

1. ~~**Tab label conflict.**~~ **Resolved: My Dates.** The comprehensive plan has been aligned to it. The MVP stores events rather than contacts, and milestones, work anniversaries, and memorials are not people. Revisit "My People" at V1 only if recipient profiles (PER-09) become the organising unit.
2. **Six tabs is too many.** Both plans list Settings as a tab. Recommendation: five tabs plus Settings in the header, as in §2.
3. ~~**Home and Today's observances overlap.**~~ **Resolved.** Home is the merge point for both halves, showing a capped observance list and a capped personal list; HOME-02 carries the full observance list for the day. Home must stay scannable on small screens, which is the constraint that settles the composition.
4. **Where do ideas live for past occasions?** Recommendation: saved items (SAV-01) plus SAV-03 handled items, rather than a new surface.
5. **Account screens before accounts exist.** ACC and PRV-07/08 must not ship as dead ends; gate them behind the V1 account module.
6. **Export is MVP.** PRV-05 is listed in the MVP despite local-only data, because it is the user's only recourse if the app is removed. Confirm this is acceptable scope.

---

## 19. Definition of done for a screen

A screen is complete when it has: final copy, all states designed, accessibility labels and reading order, loading and error behaviour, analytics events, tests for its critical actions, and an owner. See [comprehensive plan §42](02-comprehensive-master-plan.md#42-definition-of-done).
