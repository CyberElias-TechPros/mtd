# Mark The Date — Comprehensive App Master Plan

Product strategy · Requirements · UX/UI · Engineering · Data · Security · Business · Launch · Operations · Long-term growth

---

## 1. Executive summary

**Mark The Date is a global observance, personal occasion, and meaningful-action platform that helps people know what matters today, remember the people who matter to them, and find thoughtful ways to celebrate, give, and serve.**

Its purpose is broader than displaying a calendar. Mark The Date should connect three things that are often disconnected:

- **Awareness:** What is being observed today, tomorrow, this week, and throughout the year around the world?
- **Remembrance:** Which birthdays, anniversaries, milestones, and other personal dates matter to me and my communities?
- **Action:** What can I do to mark each occasion meaningfully, whether through a gift, a message, a celebration, charitable giving, or practical service?

The intended result is an app people can rely on daily, not merely open when they need to check a date.

> **Product North Star**
> Never miss a meaningful day. Always have a meaningful way to mark it.

**Global awareness** — Observances, public holidays, religious occasions, cultural celebrations, awareness days, and historical commemorations.

**Personal remembrance** — Birthdays, anniversaries, milestones, and dates important to individuals and groups.

**Thoughtful celebration** — Personalized gifts, messages, experiences, and celebration ideas.

**Meaningful action** — Volunteering, kindness, community service, charitable giving, and acts of remembrance.

### Planning assumptions

This plan treats Mark The Date as a new product with ambitions to serve users internationally. It assumes a mobile-first experience, an initial Android release, and a technical direction of React Native, Expo, TypeScript, and Supabase, with development and early testing kept within free tiers where practical.

These are working assumptions, not all final decisions. The product strategy and architecture should be validated before major investment.

---

# Layer 1 — Strategy and viability

## 2. Vision, mission, and positioning

**Vision:** A world in which meaningful days are easier to discover, remember, and act upon.

**Mission:** Help people and communities turn awareness of important dates into thoughtful personal connections and positive action.

**Positioning:** Mark The Date has two equal cores — a verified world calendar of meaningful occasions, and a private remembrance assistant for the dates that matter to you — both feeding one guide to celebration and service. Neither half is a funnel to the other; they share one occasion model, one calendar, and one action layer ([dual-core decision](06-dual-core-decision.md)).

### Product principles

1. **Comprehensive, not indiscriminate.** Aim for broad global coverage while clearly communicating what is verified, incomplete, regional, or disputed.
2. **Personal, not intrusive.** Personalization should be useful and under the user's control.
3. **Action-oriented.** Each relevant occasion should help the user decide what to do, not simply tell them a date.
4. **Culturally respectful.** Explain traditions in context rather than treating cultures and faiths as interchangeable.
5. **Trustworthy.** Accurate dates, transparent sources, useful reminders, and clear correction processes.
6. **Inclusive.** Support different countries, languages, beliefs, family structures, budgets, abilities, and ways of observing.
7. **Sustainable.** Build a product whose content, recommendations, infrastructure, and support can be maintained as it grows.

## 3. The problems Mark The Date solves

| User problem | Mark The Date's proposed solution |
| --- | --- |
| People do not know about many important observances | A searchable, filterable global observance calendar |
| International calendars omit relevant cultures and communities | Country, region, tradition, and community-aware discovery |
| Birthdays and anniversaries are forgotten | Personal dates, advance reminders, and preparation lists |
| People struggle to find thoughtful gifts | Occasion-aware suggestions tailored to the recipient and budget |
| Celebrations can feel repetitive or expensive | Experiences, messages, low-cost ideas, and non-material alternatives |
| People want to contribute but do not know how | Relevant volunteering, kindness, and charitable-action ideas |
| Users have dates spread across different calendars | A unified view of public, cultural, religious, and personal dates |

These are product hypotheses to validate through user research rather than assumed facts about every prospective user.

## 4. Target users and use cases

Mark The Date should begin with a defined primary audience while remaining architected for broader adoption.

**Primary: Personal organizers.** People who want to remember birthdays, anniversaries, celebrations, and important dates without managing several disconnected tools. *Key need: reliable reminders and minimal effort.*

**Relationship-focused users.** People who want to show care through thoughtful gifts, messages, experiences, and shared celebrations. *Key need: useful ideas matched to the recipient and relationship.*

**Community-minded users.** People interested in cultural awareness, faith or community events, charitable giving, and service opportunities. *Key need: relevant observances and practical, credible actions.*

**Secondary: Groups and organizers.** Families, workplaces, churches, schools, clubs, and community organizations that coordinate meaningful dates. *Key need: shared calendars, permissions, and coordinated reminders.*

### Jobs to be done

- When I open the app, I want to understand which days are important so I can plan ahead.
- When someone I care about has an occasion approaching, I want to remember it and choose an appropriate way to mark it.
- When I encounter an unfamiliar observance, I want to understand its meaning, origin, and relevance.
- When I want to help a cause or community, I want realistic actions I can take.
- When I manage dates for a group, I want to coordinate without exposing everyone's private information unnecessarily.

## 5. Market and competitive research

Before committing to the complete feature set, investigate adjacent product categories:

- Digital calendars and reminder apps.
- Public holiday and cultural observance calendars.
- Birthday and relationship-management apps.
- Gift discovery and shopping platforms.
- Volunteer and charity discovery services.
- Family and team scheduling tools.

The objective is not to reproduce all their features. It is to identify where users currently switch between products and determine whether Mark The Date can provide a more coherent experience.

Research should assess competitor features, pricing, geographic reach, data quality, user reviews, accessibility, retention, and unmet needs. Any market-size or revenue forecast should be based on cited research and explicit assumptions, not invented precision.

## 6. Business model and commercial viability

Mark The Date should be useful before asking users to pay. A reasonable starting hypothesis is a free core product with optional paid capabilities later.

| Potential model | Possible application | Key consideration |
| --- | --- | --- |
| Free core product | Calendar, basic personal dates, reminders | Broad accessibility and acquisition |
| Premium subscription | Advanced personalization, multiple shared calendars, enhanced planning | Must deliver recurring value |
| Affiliate revenue | Gift recommendations and purchases | Disclose commercial relationships; preserve recommendation trust |
| Organization plans | Shared calendars and event planning for groups | Requires permissions, administration, and support |
| Sponsored initiatives | Relevant charitable or community campaigns | Sponsorship must not distort observance coverage |
| Partnerships | Verified charities, cultural institutions, event providers | Requires quality control and clear accountability |

**Recommendation:** Do not commit to advertising, subscriptions, or affiliate sales until user research identifies a credible value proposition. Keep the data model flexible enough to support multiple options.

### Financial plan

Track costs by category:

- Engineering and design.
- Hosting, database, authentication, and storage.
- Notification delivery and third-party APIs.
- Content research, licensing, verification, and localization.
- AI inference, if introduced.
- Customer support, moderation, and administration.
- Marketing, payment processing, legal advice, and compliance.

Calculate contribution margin and cost per active user as actual usage data becomes available. Free-tier feasibility must be verified against current provider limits and terms; it should not be treated as a long-term cost guarantee.

---

# Layer 2 — Product definition and experience

## 7. Product scope and release strategy

The greatest risk is trying to launch the entire vision at once. Mark The Date has several distinct product systems: global content, personal calendar management, reminders, recommendations, and potentially shared group experiences. Each has different technical and operational requirements.

The product should therefore be released in deliberate stages.

| Stage | Positioning | Contents |
| --- | --- | --- |
| **MVP** (Release 1) | A reliable daily companion | Global observances for a clearly defined initial coverage set, search and filters, personal dates, reminder scheduling, basic gift and good-deed suggestions, onboarding, privacy controls, and essential analytics |
| **V1** (Expansion) | A personalized planning platform | More verified countries and traditions, improved recommendations, recurring and lunar-calendar dates, saved plans, richer notification preferences, calendar import/export, and optional accounts with synchronization |
| **V2** (Ecosystem) | A shared global platform | Family and group calendars, collaborative planning, deeper cultural and language coverage, verified charity and volunteering integrations, organization features, and carefully tested premium services |

The MVP should be defined by validated user needs and delivery capacity. It should not be marketed as covering every meaningful day in the world until that claim can be supported by a documented content standard.

## 8. Functional requirements

The following requirements are the proposed product specification. Priority labels indicate recommended sequencing, not a commitment that every item will be in the first release.

**P0** = essential for a credible MVP · **P1** = high-value follow-up · **P2** = later expansion

### 8.1 Global observance engine

| ID | Requirement | Priority |
| --- | --- | --- |
| OBS-01 | Display observances by date in the user's selected time zone | P0 |
| OBS-02 | Show today's observances and upcoming dates | P0 |
| OBS-03 | Search by name, date, country, region, category, and keywords | P0 |
| OBS-04 | Filter by public holiday, religious occasion, cultural event, awareness day, historical commemoration, and other supported categories | P0 |
| OBS-05 | Display a description, date rules, geographical scope, and available source references | P0 |
| OBS-06 | Distinguish fixed dates from movable dates and dates dependent on local announcements | P0 |
| OBS-07 | Show relevant confidence, verification status, and last-reviewed date | P0 |
| OBS-08 | Support country and regional browsing | P0 |
| OBS-09 | Support multiple calendars and non-Gregorian date systems where applicable | P1 |
| OBS-10 | Allow content corrections and editorial review | P0 |
| OBS-11 | Support localization and culturally appropriate descriptions | P1 |
| OBS-12 | Detect duplicate, conflicting, outdated, and geographically misclassified entries | P1 |

**Critical content rule:** An observance should not be treated as globally recognized simply because it appears on a website. Mark The Date must distinguish official public holidays, widely observed cultural or religious dates, community observances, awareness campaigns, and informal or commercially promoted days.

### 8.2 Personal dates and calendar

| ID | Requirement | Priority |
| --- | --- | --- |
| PER-01 | Add, edit, view, and delete personal dates | P0 |
| PER-02 | Support birthdays, anniversaries, milestones, memorials, and custom occasions | P0 |
| PER-03 | Set one-time, annual, and custom recurring events | P0 |
| PER-04 | Record a name or label, date, event type, and optional notes | P0 |
| PER-05 | Set advance reminders and repeat rules | P0 |
| PER-06 | Handle leap-day birthdays, time zones, and daylight-saving transitions appropriately | P0 |
| PER-07 | Allow users to organize events by personal categories or groups | P1 |
| PER-08 | Support optional contacts, relationships, interests, and gift preferences | P1 |
| PER-09 | Provide import and export options | P1 |
| PER-10 | Support account-based cross-device synchronization and recovery | P1 |
| PER-11 | Allow private or shared calendars with explicit permissions | P2 |

Personal dates should remain separate from the public observance database. A user's private birthday entry must not become a public event or be included in global search.

### 8.3 Gifts and celebration recommendations

| ID | Requirement | Priority |
| --- | --- | --- |
| GFT-01 | Provide gift suggestions relevant to an occasion | P0 |
| GFT-02 | Offer suggestions across different budgets | P0 |
| GFT-03 | Support non-material gifts, experiences, messages, and personal gestures | P0 |
| GFT-04 | Consider the recipient's relationship to the user | P1 |
| GFT-05 | Support optional interests, age range, preferences, and restrictions | P1 |
| GFT-06 | Save and dismiss ideas | P0 |
| GFT-07 | Explain why a suggestion is relevant | P1 |
| GFT-08 | Add region-specific availability, currency, and merchants where supported | P1 |
| GFT-09 | Clearly disclose sponsored or affiliate recommendations | P0 if commercial links exist |
| GFT-10 | Provide reporting for unsuitable, unsafe, or culturally insensitive suggestions | P1 |

Recommendations should never imply that an expensive purchase is required to demonstrate care. The system should include thoughtful low-cost and no-cost alternatives by default.

### 8.4 Kindness, charity, and community service

| ID | Requirement | Priority |
| --- | --- | --- |
| ACT-01 | Suggest relevant good deeds for an occasion | P0 |
| ACT-02 | Include practical, accessible, low-cost actions | P0 |
| ACT-03 | Provide actions suitable for individuals, families, groups, and organizations | P1 |
| ACT-04 | Match suggestions to the user's location when voluntarily supplied | P1 |
| ACT-05 | Identify opportunities that require professional training, supervision, or special permissions | P1 |
| ACT-06 | Provide credible sources or partners for specific charity and volunteering listings | P1 |
| ACT-07 | Support saved actions and personal intentions | P1 |
| ACT-08 | Add group campaigns, donation flows, or verified volunteer booking only after governance and partner requirements are met | P2 |

Mark The Date should distinguish between **an idea for an act of kindness** and **a verified opportunity to donate, volunteer, or support an organization**. It must not imply that a charity has been vetted when it has not.

### 8.5 Reminders and notifications

| ID | Requirement | Priority |
| --- | --- | --- |
| NOT-01 | Schedule reminders for personal dates | P0 |
| NOT-02 | Allow configurable advance notice | P0 |
| NOT-03 | Allow users to select which event categories trigger notifications | P0 |
| NOT-04 | Avoid duplicate notifications for the same event and reminder rule | P0 |
| NOT-05 | Respect quiet hours and operating-system notification permissions | P0 |
| NOT-06 | Provide notification history or a useful explanation when possible | P1 |
| NOT-07 | Update reminders when an event changes or is deleted | P0 |
| NOT-08 | Support timezone changes and device restoration | P1 |
| NOT-09 | Allow a user to snooze, dismiss, or mark an event as handled | P1 |

Push delivery is not guaranteed by mobile operating systems. The app must distinguish between successfully scheduled reminders and notifications that have actually been delivered.

### 8.6 Accounts, settings, and accessibility

**MVP requirements**

- Clear onboarding and guest-use options where technically feasible.
- Country or region, language, time zone, and date-format preferences.
- Notification permission explained in context.
- Accessible text sizing, readable contrast, screen-reader labels, and touch targets.
- Loading, empty, error, offline, and recovery states.
- Privacy policy, terms, support contact, and data deletion instructions.
- Account creation only where it provides sufficient value; secure authentication if accounts are introduced.

**Follow-up requirements**

- Cross-device synchronization.
- Shared calendars with role-based permissions.
- Calendar integrations.
- Additional language packs and accessibility refinements.
- Personalization controls and recommendation explanations.

## 9. Information architecture and navigation

The app should make its main functions discoverable without overwhelming first-time users.

| Tab | Purpose |
| --- | --- |
| **Home** | Today's meaningful days — the merge point for both halves: today in the world, coming up for you, and where they intersect |
| **Calendar** | Dates and upcoming events |
| **Explore** | World observances |
| **My Dates** | Personal dates and groups, private by default (earlier drafts called this "My People") |
| **Ideas** | Gifts, celebrations, service |

Proposed navigation. Labels and structure should be tested with users.

### Core screen inventory

1. Splash screen and first launch.
2. Onboarding and location/region preferences.
3. Home dashboard.
4. Today's observances.
5. Global calendar.
6. Search and filter results.
7. Observance detail page.
8. Add/edit personal event.
9. Personal date detail page.
10. Gift and celebration ideas.
11. Good deeds and service ideas.
12. Saved ideas and saved observances.
13. Notification settings.
14. Country, language, and calendar settings.
15. Account, privacy, export, and deletion settings.
16. Help, feedback, and report-a-problem screens.

Each screen needs a documented purpose, user entry points, actions, data dependencies, validation rules, loading and error states, accessibility requirements, and acceptance criteria. The expanded catalogue — 127 screens and states with phase assignments — is maintained in the [screen inventory](04-screen-inventory.md).

## 10. Key user journeys

### Journey A: First-time user

1. Opens Mark The Date.
2. Receives a concise explanation of its value.
3. Selects a country or region and preferred language, or skips optional setup.
4. Chooses which observances they want to see.
5. Is invited to enable reminders with a clear explanation.
6. Arrives at a useful home screen without needing to populate every preference.

**Success condition:** The user discovers something relevant and understands how to use the app without unnecessary registration or permission prompts.

### Journey B: Remembering a birthday

1. Opens My Dates or Calendar.
2. Adds a birthday with the date and a label.
3. Chooses when to be reminded.
4. Optionally adds interests and a budget for suggestions.
5. Receives a reminder at the configured time.
6. Opens the event and explores gifts, messages, or experience ideas.
7. Saves an idea or marks the occasion as handled.

**Success condition:** The date is stored accurately, the reminder is configured correctly, and the user can act on it easily.

### Journey C: Discovering a world observance

1. Opens today's observances or Explore.
2. Filters by region, category, or tradition.
3. Opens an event detail page.
4. Reads what the event means, when it occurs, where it is observed, and its sources.
5. Saves the event or explores related actions.

**Success condition:** The user learns something trustworthy and can decide whether the observance is relevant to them.

### Journey D: Taking a charitable action

1. Opens an observance or relevant action page.
2. Reviews suggested actions and their requirements.
3. Chooses an appropriate activity.
4. Follows a source or verified partner when a real-world opportunity is listed.
5. Optionally saves the intention or records completion privately.

**Success condition:** The app makes action easier without overstating the legitimacy, impact, or safety of an opportunity.

## 11. UX/UI and design system

Mark The Date should feel calm, useful, welcoming, and culturally inclusive. The experience must balance a potentially dense calendar with a clear daily summary.

### Design principles

- Prioritize today's relevant events and upcoming personal dates.
- Use color and icons consistently, with text labels as well as color cues.
- Provide both list and calendar views.
- Let users control how much information appears on the home screen.
- Keep gift and service ideas easy to scan, save, and revisit.
- Avoid stereotyped imagery or a single cultural default.
- Support dark mode, dynamic text, screen readers, and reduced motion.
- Avoid manipulative notification patterns or pressure-based gift messaging.

### Design deliverables

- Brand identity and design tokens.
- Typography, spacing, iconography, and color system.
- Reusable UI component library.
- Low-fidelity wireframes.
- High-fidelity screen designs.
- Clickable prototype for usability testing.
- Mobile layout and accessibility specifications.
- Empty, error, offline, and permission-denied states.
- Design handoff documentation.

Before implementation is considered complete, test the primary journeys with representative users and revise the designs based on observed friction, not only stakeholder preference.

## 12. Content strategy and editorial governance

Content quality is a central product feature, not a task to postpone until after launch.

### Content categories

- National and regional public holidays.
- Religious observances and festivals.
- Cultural and community celebrations.
- International and national awareness days.
- Historical commemorations and remembrance days.
- Professional, educational, and industry observances.
- Family and personal occasions.
- Seasonal and community events.
- Informal or novelty observances, clearly labeled as such.

### Content lifecycle

1. **Discover:** Identify a candidate observance from credible primary or authoritative secondary sources.
2. **Verify:** Confirm the name, meaning, date rule, scope, source quality, and whether the event is official, widely observed, or informal.
3. **Structure:** Store dates, recurrence rules, locations, languages, classifications, citations, and confidence status in a consistent format.
4. **Review:** Check for duplicate entries, disputed claims, cultural sensitivity, and inconsistencies.
5. **Publish:** Make the approved record available in the relevant app views and search results.
6. **Monitor:** Update movable dates, official announcements, corrections, and expired or discontinued events.

### Required content metadata

Each global observance should have, where applicable:

- Stable event ID.
- Canonical and alternative names.
- Short and long descriptions.
- Category and subcategory.
- Countries, regions, or communities in which it is relevant.
- Date rule and calendar system.
- Start and end dates when applicable.
- Source URLs, source type, and review timestamp.
- Verification status and confidence.
- Recurrence and next-date calculation rules.
- Language and localization status.
- Cultural notes and known limitations.
- Editorial owner and revision history.
- Links to relevant gift, celebration, and action suggestions.

**Editorial policy:** Do not invent dates, treat disputed dates as settled, or imply universal recognition. When reliable sources disagree, record the disagreement and explain it where relevant.

## 13. Personalization and recommendation strategy

Recommendations should initially be simple, explainable, and useful. Complex AI is not a prerequisite for delivering value.

### Recommendation inputs

- Occasion type.
- Relationship to the recipient.
- User-selected budget.
- Optional recipient interests.
- Geographic relevance and availability.
- Cultural and religious preferences, where voluntarily supplied.
- Accessibility and practical constraints.
- Previously saved, dismissed, or completed ideas.

### Recommendation methods by maturity

1. **MVP:** Editorially curated ideas tagged by occasion, budget, and action type.
2. **Next stage:** Rules-based matching and user-selected preferences.
3. **Later:** Personalized ranking based on voluntary feedback and privacy-conscious analytics.
4. **Optional AI:** Generate or adapt ideas using approved content, with safeguards and clear limits.

The system should not infer sensitive personal characteristics without a justified, transparent, lawful basis. Sensitive preferences should be optional, editable, and deletable.

### Recommendation quality metrics

- Relevance rating.
- Save rate.
- Dismissal and report rate.
- Diversity of recommendations.
- Cost distribution of gift ideas.
- Accuracy of regional availability.
- Percentage of suggestions with credible supporting information.
- User-reported usefulness.

---

# Layer 3 — Technical and data architecture

## 14. Recommended technology stack

The initial technical direction is a mobile-first application using React Native, Expo, TypeScript, and Supabase. This supports an Android-first launch while retaining a path to iOS.

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Mobile application | React Native · Expo · TypeScript | Navigation, UI, local preferences, offline-friendly views, notification handling |
| Secure backend and API | Supabase services · authorization policies · server-side functions as needed | Authentication, validation, controlled access, scheduled jobs, integrations |
| Database | PostgreSQL | Observances, user data, preferences, reminders, recommendations metadata |
| Notification services | Local scheduling and, where needed, server-triggered push | Reminder delivery |
| Search and content | Indexing, filters, editorial review, source records | Discovery and quality |
| Observability | Crashes, errors, performance, product analytics | Operational health |

This is a proposed architecture, not a requirement to use every Supabase service. Final selections should follow a technical spike, pricing review, security review, and verification of current free-tier limits.

### Technology decision criteria

Evaluate each service for:

- Total cost at low, moderate, and high usage.
- Vendor lock-in and data portability.
- Authentication and authorization support.
- Regional availability and data residency requirements.
- Backup and recovery options.
- Reliability, support, and service-level commitments.
- Performance under realistic workloads.
- Developer productivity and team familiarity.
- Long-term migration complexity.

Maintain a short architecture decision record for each consequential choice: context, alternatives, selected approach, rationale, risks, and conditions that would trigger reconsideration.

## 15. System components

The product should have clearly separated modules.

| Module | Responsibility |
| --- | --- |
| Mobile client | UI, navigation, user interactions, local cache, offline states |
| Observance service | Searchable and date-aware global event records |
| Personal calendar service | Private user events, recurring dates, group ownership later |
| Reminder service | Reminder rules, scheduling, deduplication, delivery state where available |
| Recommendation service | Gift, celebration, and action suggestion retrieval and ranking |
| Content administration | Create, verify, revise, publish, and retire observance records |
| Identity and access | Authentication, sessions, permissions, account lifecycle |
| Analytics and monitoring | Product events, crashes, performance, operational health |
| Integration layer | Optional calendar providers, merchant links, charity listings, and other approved services |

The system should avoid tightly coupling the mobile UI to any one external content provider. Provider adapters make it easier to replace a service or supplement it with another source.

## 16. Data architecture

The data model must distinguish public information from personal information and operational metadata.

### Proposed core entities

| Entity | Purpose |
| --- | --- |
| `users` | Account identity and lifecycle metadata |
| `user_preferences` | Language, region, time zone, categories, notification preferences |
| `observances` | Canonical records for global and regional events |
| `observance_occurrences` | Actual dates for specific years or date instances, where materialized |
| `observance_sources` | Evidence, source metadata, and verification records |
| `countries_regions` | Geographic classifications and supported locales |
| `categories` | Controlled classification vocabulary |
| `personal_events` | Private birthdays, anniversaries, milestones, and custom dates |
| `recurrence_rules` | Repeat patterns and exceptions |
| `reminder_rules` | When and how users request reminders |
| `notification_jobs` | Scheduled jobs and delivery state where available |
| `ideas` | Curated gift, celebration, and service suggestions |
| `idea_tags` | Budget, relationship, accessibility, category, and location tags |
| `saved_items` | User-saved events and suggestions |
| `feedback_reports` | User-submitted corrections, quality feedback, and reports |
| `editorial_revisions` | Change history, reviewers, and publication status |
| `audit_events` | Security-relevant and administrative actions, with appropriate retention |

These are logical entities. They do not all need to become separate database tables immediately.

### Data modeling rules

- Use stable identifiers, not event names, as primary keys.
- Store timestamps in a consistent standard and render them using the appropriate time zone.
- Represent date-only events separately from exact instants in time.
- Store recurrence rules explicitly; do not assume every annual event has the same date.
- Track source provenance and editorial status.
- Define uniqueness constraints and duplicate detection.
- Record deletion and retention behavior for personal data.
- Use migrations for schema changes.
- Design exports so users can recover their personal information.
- Avoid storing personal information that does not materially improve the product.

### Date and calendar correctness

Date handling is a high-risk area because Mark The Date combines national holidays, local observances, religious dates, personal birthdays, and events with different time semantics.

The implementation must account for:

- Fixed Gregorian dates.
- Movable dates calculated from defined rules.
- Lunar and lunisolar calendars.
- Dates announced by authorities each year.
- Country- and region-specific holiday rules.
- Leap days and recurrence edge cases.
- Time zones and daylight-saving changes.
- Events spanning multiple days.
- Events beginning at different local times.
- Historical changes to an observance's status or name.

For events whose dates depend on moon sighting or local authority decisions, the system should preserve uncertainty or local variation rather than falsely claiming a universally definitive date.

## 17. API and integration design

Use versioned, documented interfaces between the client and backend.

### Initial API capabilities

- Retrieve observances for a date range and selected filters.
- Search observances by keywords and geography.
- Retrieve an observance and its source information.
- Create, update, and delete a personal event.
- Manage recurrence and reminder settings.
- Retrieve suggestions for an occasion.
- Save or remove an idea.
- Submit a content correction or feedback report.
- Manage preferences and account data.

### Integration priorities

1. Device notification capabilities.
2. Optional calendar import/export.
3. Authoritative holiday and observance data sources.
4. Crash reporting and privacy-conscious product analytics.
5. Optional external charity or volunteering sources.
6. Optional gift providers and affiliate links.

For every integration, document credentials, permitted use, rate limits, cost, failure behavior, data retention, licensing, and the fallback when the provider becomes unavailable.

Do not depend on unlicensed scraping or assume that publicly accessible content is free to republish.

## 18. Offline use, performance, and scalability

Mark The Date should remain useful when connectivity is unreliable, especially for a calendar-based product.

### Offline capabilities

For the initial release, consider caching:

- The current and upcoming observances.
- Recently viewed event details.
- Personal events needed for calendar display.
- Saved ideas.
- User preferences.

The app must clearly indicate when information may be stale. Offline edits, if supported, require conflict-resolution rules before implementation.

### Performance targets to establish

The following are proposed initial targets to validate on representative devices, rather than measured guarantees:

- Cold start: aim for approximately 3 seconds or less on supported reference devices.
- Typical cached screen navigation: aim for a responsive interaction within a few hundred milliseconds.
- Standard search API: aim for a 95th-percentile response below 500 ms under the agreed test load.
- Crash-free sessions: target at least 99.5% during early controlled rollout, then raise the target as reliability improves.
- No duplicate reminder creation when the same scheduling request is retried.
- App size, memory, battery use, and data consumption measured on lower-end Android devices.

### Scalability strategy

Do not build a complex distributed architecture prematurely. Begin with a modular application and a well-indexed relational database.

Add caching, queues, read replicas, partitioning, or service separation only when measured workloads justify the complexity. Establish expected growth assumptions for users, observances, notifications, and content updates before selecting scaling thresholds.

## 19. Security engineering

Security should be designed into the application from the beginning.

Required controls include:

- Secure authentication and session handling if accounts are offered.
- Server-side authorization for every sensitive data operation.
- Row-level access policies for private records.
- Least-privilege access for administrators and service accounts.
- Secure storage of credentials and secrets.
- Encryption in transit and provider-supported encryption at rest.
- Input validation, output encoding, and safe error messages.
- Rate limits and abuse protection on sensitive endpoints.
- Dependency scanning and timely patching.
- Audit trails for sensitive administrative actions.
- Backup access controls and restoration testing.
- Secure account deletion and session revocation.
- A vulnerability-reporting and incident-response process.

A mobile client must never be trusted to enforce access control by itself. Private events must remain inaccessible to other users even if someone manipulates an API request or changes the client.

## 20. Engineering workflow and quality standards

Recommended development practices:

- Version control using Git.
- Separate development, test, and production configurations.
- Automated linting, formatting, type checking, and tests.
- Pull-request reviews for meaningful changes.
- Database migration discipline.
- CI/CD with controlled release promotion.
- Documented secrets management.
- Automated dependency and vulnerability checks.
- Release notes and rollback procedures.
- A maintained technical debt register.

### Testing strategy

| Test level | Examples |
| --- | --- |
| Unit tests | Recurrence rules, date calculations, filtering, validation |
| Integration tests | Database policies, APIs, reminder scheduling |
| End-to-end tests | Onboarding, creating events, setting reminders, saving ideas |
| Security tests | Authorization boundaries, injection risks, rate limits |
| Accessibility tests | Screen readers, text scaling, contrast, touch targets |
| Device tests | Android versions, screen sizes, memory constraints |
| Resilience tests | Offline use, failed requests, retries, provider outages |
| Data-quality tests | Duplicates, source presence, invalid dates, recurrence errors |
| Regression tests | Previously fixed bugs and critical journeys |
| Performance tests | Launch time, query latency, rendering, memory, battery use |

Automated tests should cover critical business logic. Date and recurrence logic deserves particularly strong testing because a subtle bug can cause missed birthdays or incorrect holiday dates.

---

# Layer 4 — Trust, risk, and governance

## 21. Privacy and personal data

Mark The Date may hold sensitive relationship information even if it does not collect medical, financial, or identity documents. Birthdays, family relationships, memorial dates, faith-related preferences, and location can reveal more than users expect.

### Privacy-by-design requirements

- Collect only information required for a defined purpose.
- Make optional fields genuinely optional.
- Explain why permissions and data are requested.
- Keep personal events private by default.
- Separate private event data from public observance content.
- Avoid collecting contacts from the device unless there is a clear feature need and explicit permission.
- Never upload a user's address book merely to make birthday entry easier without a transparent opt-in.
- Support access, correction, export, and deletion where applicable.
- Set retention periods for inactive accounts, logs, and backups.
- Document third-party processors and international transfers.
- Restrict production-data access for developers and support personnel.
- Ensure analytics do not unnecessarily contain names, birthdays, notes, or other personal details.

### Privacy settings

Users should be able to understand and control:

- Whether personal data is stored locally or synchronized.
- Which optional profile details they provide.
- Which categories trigger notifications.
- Whether personalized recommendations are enabled.
- Whether optional analytics or marketing permissions apply.
- Whether their information is shared with another person or group.
- How to export or delete their data.

## 22. Legal, regulatory, and intellectual property

The precise obligations depend on the markets served, the data collected, the business model, and the integrations used. A launch review should identify which jurisdictions and legal regimes apply rather than assume one country's rules cover every user.

Review at least:

- Privacy and data-protection laws, including applicable Nigerian requirements and laws in target markets.
- Age restrictions, parental consent, and child-safety requirements if minors can use the product.
- Consumer protection, subscription cancellation, pricing disclosure, and refund obligations.
- Copyright and licensing for descriptions, images, translations, databases, and third-party content.
- Trademark clearance for the Mark The Date name, logo, and domain.
- App-store policies and permission disclosures.
- Accessibility obligations applicable to the product and markets.
- Advertising, affiliate, and sponsored-content disclosures.
- Charity fundraising, donation processing, and partner verification if donations are introduced.
- Tax, payments, and financial reporting if commercial features require them.
- Cross-border data transfers and contractual obligations with service providers.

**Important distinction:** A date or factual event may be public information, but a third party's written description, artwork, database, or compilation may still be protected. Mark The Date should maintain source attribution and licensing records.

Before public launch, obtain appropriate legal review for the actual product and launch jurisdictions. This plan is not a substitute for jurisdiction-specific legal advice.

## 23. Cultural respect, inclusion, and content safety

Mark The Date's global nature creates a special obligation to represent observances accurately and respectfully.

Policies should address:

- Competing dates used by different communities.
- Disputed historical claims and political sensitivities.
- Religious observances that should not be treated as universally celebrated.
- Regional differences in language, names, or customs.
- Respectful handling of memorials, tragedies, and remembrance days.
- Appropriate images and descriptions for different cultures.
- Avoiding stereotypes in generated or curated gift ideas.
- Avoiding inappropriate or unsafe suggestions for children and vulnerable people.
- Clear reporting and correction pathways.
- A process for removing demonstrably inaccurate, harmful, or unlawfully published content.

### Editorial escalation

A proposed process:

1. Routine factual correction → content editor.
2. Disputed date or regional interpretation → specialist review.
3. Sensitive cultural, religious, or political issue → designated senior reviewer.
4. Legal, safety, or rights complaint → temporary restriction if warranted and expedited review.
5. Confirmed error → correction, revision history, and downstream update.

The app should not treat the most commercially popular observances as inherently more legitimate or important than smaller communities' meaningful occasions.

## 24. Child safety and vulnerable users

If the product is available to children or includes child-related features, assess age requirements, consent, data minimization, age-appropriate design, advertising restrictions, and the applicable app-store policies.

Gift and service suggestions should avoid unsafe activities, exploitative fundraising, inappropriate contact with strangers, or unsupervised interactions with vulnerable people. Volunteer suggestions involving children or vulnerable populations must state relevant supervision and safeguarding requirements.

## 25. AI governance

AI is optional, not foundational to the product's value. If used for generating ideas, translating descriptions, classifying content, or answering questions, implement a separate governance layer.

Requirements include:

- Define approved AI use cases and prohibited outputs.
- Prefer grounded generation from reviewed content.
- Keep source references where factual claims are presented.
- Prevent fabricated event dates, charity credentials, or merchant availability.
- Validate generated text for safety, cultural sensitivity, and relevance.
- Avoid sending private user data to external models without a lawful basis and clear disclosure.
- Establish cost and usage limits.
- Log quality signals without unnecessarily storing sensitive prompts.
- Provide a non-AI fallback for critical functionality.
- Measure accuracy, user reports, latency, and cost before expanding.

AI-generated suggestions should be presented as suggestions, not authoritative cultural guidance or verified professional advice.

## 26. Risk register

The following are initial risks to investigate. Ratings are provisional and should be revised after technical discovery and user research.

| Risk | Initial level | Mitigation |
| --- | --- | --- |
| Incorrect or missing observance dates | High | Source provenance, editorial review, automated date tests |
| Excessive scope delays launch | High | Explicit MVP boundaries and change control |
| Reminders fail or arrive late | High | Scheduling tests, retries, permission education, clear delivery limitations |
| Private events are exposed | High | Authorization tests, private-by-default design, security review |
| Content licensing violations | High | Rights inventory, source policy, licensed or original content |
| Poor retention after initial curiosity | High | Validate repeat use, useful reminders, and ongoing value |
| Free-tier limits are exceeded | Medium–high | Usage monitoring, cost forecasts, migration plan |
| Recommendations are irrelevant or culturally insensitive | Medium–high | Curated baseline, feedback, editorial safeguards |
| Calendar and time-zone bugs | High | Date-domain tests, boundary cases, regression coverage |
| Group features create access-control problems | Medium–high | Defer until ownership and sharing models are defined |
| Third-party provider outage | Medium | Caching, provider abstraction, graceful fallback |
| Unverified charities or misleading listings | High if introduced | Partner verification, evidence records, complaint process |
| Unauthorized or abusive content submissions | Medium | Rate limits, moderation queues, administrative audit trail |
| Vendor lock-in or data loss | Medium–high | Exports, backups, documented migration and recovery procedures |

### Risk management process

Every material risk should have an owner, likelihood, impact, mitigation, contingency, review date, and a status. High-impact risks need an explicit acceptance or mitigation decision before the relevant release gate.

## 27. Business continuity and incident response

Define how the team will respond to:

- Database or backend outages.
- Corrupted or deleted records.
- Leaked credentials or unauthorized access.
- Incorrectly published observance information.
- Notification failures.
- A compromised third-party integration.
- Unplanned service-cost spikes.
- Loss of access to an essential content provider.

Create a contact tree, severity levels, response playbooks, communication templates, and recovery objectives.

For an initial service, proposed objectives might be a recovery point objective of 24 hours and a recovery time objective of 24 hours. These are starting targets to assess — not promises — and may be tightened if the service begins storing valuable synchronized personal calendars.

Backups are only useful if they can be restored. Test restoration, document the procedure, and verify that restored data remains subject to appropriate access controls.

---

# Layer 5 — Delivery and market launch

## 28. Product roadmap and delivery phases

The roadmap below is a preliminary sequencing plan. Actual dates and staffing should be set after discovery, technical validation, and a realistic estimate of content preparation.

| Phase | Name | Focus | Exit gate |
| --- | --- | --- | --- |
| **0** | Discover | Interview potential users, test the value proposition, define the MVP, assess data sources and licensing, validate architecture, establish success metrics, create the first risk register | Validated core problem, prioritized requirements, feasible delivery scope |
| **1** | Specify | Finalize user journeys, wireframes, data schema, recurrence rules, notification design, privacy requirements, API contracts, testing strategy, delivery estimates | Critical design and architecture decisions documented; major risks have owners |
| **2** | Build | Mobile shell, observance experience, personal events, reminders, curated suggestions, editorial workflow, essential telemetry | Critical user journeys work end to end; tests and access controls pass |
| **3** | Validate | Test on representative Android devices, validate observance data, evaluate reminder behaviour, usability tests, measure reliability and comprehension | No unresolved critical defects, acceptable pilot outcomes, launch risks approved |
| **4** | Launch | Store listings, support documentation, privacy disclosures, crash monitoring, release notes, feedback channels, operational response plan | Operational ownership, rollback or mitigation procedures, monitoring active |
| **5** | Evolve | Improve content coverage, retention, recommendations, synchronization, integrations, localization, monetization according to measured demand | Each expansion has a user-value case, operational owner, and measurable outcome |

## 29. Team and responsibilities

One person can coordinate much of the early work, but all specialist responsibilities still need to be covered.

| Responsibility | What it owns |
| --- | --- |
| Product lead | Vision, requirements, priorities, trade-offs, outcomes |
| UX/UI designer | Research, interaction design, accessibility, usability |
| Mobile engineer | React Native app, device integration, performance |
| Backend engineer | Data model, APIs, authorization, reliability |
| Content lead/editor | Observance verification, sources, corrections, editorial standards |
| QA lead | Test strategy, regression, release confidence |
| Security/privacy owner | Threat assessment, privacy controls, incident readiness |
| Growth and marketing owner | Positioning, acquisition, onboarding, retention experiments |
| Operations/support owner | User support, monitoring, incident coordination |
| Legal/compliance adviser | Applicable legal requirements, licensing, contracts |

At an early stage, one person may hold several roles. Responsibilities should nevertheless be explicit, and high-risk security, legal, and content decisions should receive appropriate specialist review.

## 30. Project management and change control

Maintain a single source of truth for:

- Product requirements.
- User stories and acceptance criteria.
- Product and technical decisions.
- Milestones and dependencies.
- Risks, assumptions, issues, and decisions.
- Defects and test results.
- Content-quality issues.
- Release status and known limitations.
- Costs and external dependencies.

### Prioritization method

Use a consistent method such as a combination of user value, reach, confidence, effort, risk reduction, and strategic importance.

Every feature request should answer:

1. Which user problem does it solve?
2. How frequently does that problem occur?
3. What evidence supports the request?
4. What dependencies or risks does it introduce?
5. What is the smallest useful version?
6. What existing work would be delayed?
7. How will success be measured?

Avoid treating every desirable feature as a launch requirement.

## 31. Launch preparation

### Product readiness

- Critical journeys completed and tested.
- Onboarding and settings reviewed.
- No known critical or high-severity defects left without an approved disposition.
- Content coverage accurately described.
- Notification limitations explained.
- Accessibility checks completed.

### Technical readiness

- Production configuration verified.
- Database migrations reviewed.
- Backups and restoration procedure tested.
- Authorization and privacy checks passed.
- Crash and error monitoring operational.
- API quotas, usage, and costs monitored.
- Release and rollback procedures documented.

### Business and legal readiness

- App name and intellectual property checked.
- Store disclosures and privacy policy reviewed.
- Third-party licenses and contracts documented.
- Support and feedback channels available.
- Commercial links disclosed where applicable.
- Ownership of ongoing operations assigned.

### Marketing readiness

- Clear value proposition and product description.
- Accurate screenshots and store listing.
- Website or landing page where appropriate.
- Launch communication plan.
- Feedback collection process.
- A plan for handling user complaints and public errors.

## 32. Go/no-go criteria

Mark The Date should not be released solely because development is finished.

A release decision should consider:

- **Product:** Can representative users complete the core tasks?
- **Data:** Are the published dates and descriptions reliable for the advertised scope?
- **Reliability:** Do critical journeys work under normal and degraded conditions?
- **Security:** Have access boundaries and high-impact threats been tested?
- **Privacy:** Are collection, retention, sharing, and deletion behaviors documented?
- **Operations:** Can the team detect and respond to failures?
- **Support:** Can users report problems and receive a response?
- **Economics:** Are expected service costs understood and manageable?
- **Legal:** Have the requirements for the intended launch markets been reviewed?

A failed critical gate should result in fixing the issue, narrowing the release scope, or explicitly accepting a documented residual risk where that is appropriate — not silently ignoring it.

---

# Layer 6 — Operations, growth, and long-term evolution

## 33. Product analytics and measurement

Mark The Date needs a measurement system that tells the team whether the product is helping people, not simply whether people are opening the app.

### North Star metric

**Meaningful Days Acted On:** the number of distinct occasions for which a user takes a deliberate action through Mark The Date, such as saving a useful idea, planning a celebration, completing a reminder-related task, or engaging with a suggested community action.

This metric should be interpreted alongside retention and user feedback. A user should not be pressured into unnecessary activity just to increase the metric.

### Supporting metrics

| Area | Metrics |
| --- | --- |
| Acquisition | Installs, store-page conversion, acquisition source |
| Activation | Users who discover a relevant event or successfully add a personal date |
| Engagement | Active users, calendar views, searches, saved ideas |
| Retention | Day 1, Day 7, Day 30, and longer-term cohort retention |
| Personal utility | Events added, reminders configured, occasions marked as handled |
| Content quality | Verified coverage, correction rate, duplicate rate, stale-date rate |
| Recommendation quality | Save rate, usefulness ratings, dismissals, reports |
| Reliability | Crash-free sessions, API latency, failed operations, reminder scheduling errors |
| Trust | Privacy complaints, content complaints, unresolved reports, deletion completion |
| Economics | Cost per active user, infrastructure cost, revenue per paying user if applicable |

### Instrumentation rules

- Define an event taxonomy before adding analytics.
- Document the purpose of each event.
- Do not include unnecessary personal names or event descriptions in analytics payloads.
- Separate essential operational logging from optional product analytics.
- Apply retention limits and access controls.
- Make decisions using aggregated patterns where possible.
- Review metrics for unintended incentives.

For example, increasing the number of notifications sent is not success if notification opt-outs and uninstall rates rise.

## 34. Retention and habit formation

Ongoing value depends on relevance. The product should not rely on sending large volumes of generic notifications.

Potential retention mechanisms:

- A useful daily summary.
- A personalized upcoming-events view.
- Timely reminders based on the user's chosen settings.
- Weekly preparation summaries.
- Saved gift and celebration plans.
- Relevant observances based on selected interests and regions.
- Seasonal planning guides.
- Optional family or group coordination.
- Periodic prompts to review upcoming personal dates.

Every engagement feature should have a clear user benefit, a frequency limit, and an easy opt-out. Avoid guilt-based messaging, artificial urgency, or repeated prompts after a user dismisses them.

## 35. Customer support and community feedback

Even a small app needs a way to receive, classify, and resolve issues.

Create support categories for:

- Incorrect or missing observances.
- Personal date and recurrence errors.
- Notification problems.
- Account, privacy, and deletion requests.
- Accessibility issues.
- Gift or action recommendations.
- Billing issues if paid features are introduced.
- Security reports and abuse complaints.

Each report should receive a reference ID, priority, owner, status, and resolution record. High-impact privacy and security reports require an expedited escalation path.

Content corrections should feed into the editorial workflow, while product complaints should feed into the product backlog.

## 36. Content operations at scale

A global observance product needs a sustainable editorial system.

### Recommended operating model

- Maintain a controlled set of trusted source types.
- Use automated checks for date patterns, duplicates, and missing metadata.
- Assign review schedules according to event volatility and importance.
- Use specialist reviewers for culturally sensitive or disputed material.
- Track which records require annual reconfirmation.
- Record changes and the reasons behind them.
- Provide a public or in-app route for submitting corrections.
- Monitor stale or broken source links.
- Establish a process to remove content when publication rights or factual validity change.

Automation can help identify and organize candidate records, but important dates and sensitive descriptions should not be published automatically without appropriate validation.

## 37. Maintenance and technical evolution

Establish regular maintenance cycles for:

- Mobile operating-system compatibility.
- Expo and React Native upgrades.
- Dependency vulnerabilities.
- Database migrations.
- Third-party API changes.
- Performance regressions.
- Accessibility improvements.
- Backup and recovery testing.
- Technical debt.
- Provider cost and quota changes.

Use a deprecation policy for features and integrations. Users should be told when a feature changes materially, especially if their stored data, notification behavior, or privacy options are affected.

## 38. Monetization and financial controls

If the product demonstrates sustainable demand, assess monetization options using controlled experiments.

### Possible premium features

- Multiple shared calendars.
- Advanced planning and reminder customization.
- More extensive personalization.
- Premium curated planning collections.
- Organization administration.
- Optional advanced exports and synchronization features.

Core privacy, security, and basic access to meaningful dates should not depend on expensive upgrades.

### Financial controls

Track:

- Monthly recurring revenue, if subscriptions are offered.
- Conversion and cancellation rates.
- Refunds and chargebacks.
- Gross margin and payment processing costs.
- Cost of content acquisition and maintenance.
- AI and third-party service costs.
- Support cost per active user.
- Customer acquisition cost and payback period, if paid acquisition is used.

Do not forecast a profitable business without validating willingness to pay, acquisition costs, retention, and actual service costs.

## 39. International expansion

International ambitions should be supported by a repeatable expansion process rather than a simple country dropdown.

For each new market, evaluate:

- Content coverage and authoritative sources.
- Languages and translation quality.
- Local date and calendar conventions.
- Time zones and regional boundaries.
- Cultural and religious representation.
- Device and connectivity constraints.
- Data protection and consumer regulations.
- Local support needs.
- Availability of relevant gift and service partners.
- Currency and purchasing power if commercial features are introduced.

A market should be considered ready when it has adequate content quality, tested localization, operational support, and a documented compliance assessment.

## 40. Long-term roadmap opportunities

These are opportunities to evaluate, not automatic commitments.

**Global calendar intelligence.** Broader verified observance coverage, alternate calendars, local date variations, multilingual descriptions, and improved source transparency.

**Personal and shared planning.** Family calendars, shared event preparation, relationship preferences, collaborative gift planning, and controlled calendar sharing.

**Community action network.** Verified volunteering opportunities, reputable charity information, community campaigns, and transparent partner relationships.

**Intelligent personal assistant.** Natural-language event creation, personalized preparation plans, context-aware suggestions, and assisted scheduling with user approval.

Before introducing a major new product area, establish its user need, implementation cost, data and privacy implications, operational owner, success metric, and effect on the existing product.

---

## 41. Initial implementation backlog

The recommended starting backlog for translating the plan into development work.

### Mark The Date delivery checklist

13 work items, none yet complete.

| # | Work item | Area |
| --- | --- | --- |
| 1 | **Validate the core value proposition** — Interview target users and test whether global observances, personal reminders, or meaningful-action suggestions provide the strongest initial value | Discovery |
| 2 | **Audit content sources and licensing** — Identify authoritative sources, usage permissions, coverage gaps, and update frequency | Discovery |
| 3 | **Define MVP requirements** — Approve the first-release scope, user stories, acceptance criteria, and explicit exclusions | Discovery |
| 4 | **Create wireframes and test the journeys** — Prototype onboarding, home, Explore, event details, personal events, and reminders | Design |
| 5 | **Validate the technical stack** — Test React Native, Expo, TypeScript, Supabase, date handling, access policies, and cost limits | Architecture |
| 6 | **Design the data model** — Define observances, source records, personal events, recurrence, reminders, and content revisions | Architecture |
| 7 | **Implement the global calendar** — Deliver date-range retrieval, search, filters, detail pages, and source metadata | Build |
| 8 | **Implement personal dates** — Add create, edit, delete, recurrence, local storage or secure persistence, and calendar views | Build |
| 9 | **Implement reminders** — Add user-configured schedules, permission handling, time-zone cases, and duplicate prevention | Build |
| 10 | **Add curated recommendations** — Connect event categories to useful, affordable gift, celebration, and service ideas | Build |
| 11 | **Test critical paths and privacy** — Run device tests, recurrence tests, authorization checks, accessibility checks, and offline scenarios | Quality |
| 12 | **Run a controlled user pilot** — Observe task completion, relevance, data accuracy, reminder behavior, and early retention | Pilot |
| 13 | **Complete release readiness** — Finalize support, legal review, store materials, monitoring, recovery procedures, and release criteria | Launch |

## 42. Definition of done

Every feature should meet a consistent completion standard before being considered finished.

A feature is done when:

- Its user problem and intended outcome are documented.
- Requirements and acceptance criteria are satisfied.
- Design, accessibility, and error states are implemented.
- Data validation and authorization are tested.
- Automated tests and relevant regression tests pass.
- Privacy and security implications are reviewed.
- Performance and failure behavior are acceptable.
- Analytics and monitoring are configured where needed.
- Help content and user-facing explanations are updated.
- Technical documentation and operational ownership are established.
- Known limitations and residual risks are documented.
- Release and rollback procedures are understood.

Not every feature requires the same depth of review, but the criteria should be tailored explicitly rather than silently skipped.

## 43. Master planning documents to maintain

| Document | What it establishes |
| --- | --- |
| Product vision and strategy | Why Mark The Date exists and where it is going |
| Product requirements document (PRD) | What the app must do and what it must not do |
| User research repository | User evidence, interviews, usability findings, and assumptions |
| Feature backlog | Priorities, user stories, dependencies, and acceptance criteria |
| UX/UI specification | Navigation, screens, interaction behavior, and accessibility |
| Content governance handbook | Sources, verification standards, editorial roles, and correction rules |
| Data dictionary and schema | Entities, fields, relationships, retention, and access controls |
| Architecture decision records | Technical choices, alternatives, and rationale |
| API and integration specification | Interfaces, permissions, quotas, and failure handling |
| Security and privacy plan | Threats, controls, data rights, and incident response |
| Legal and licensing register | Applicable obligations, contracts, rights, and review status |
| Risk and issue register | Risks, owners, mitigations, and escalation |
| QA and test strategy | Test cases, device coverage, defect thresholds, and release confidence |
| Delivery roadmap | Milestones, dependencies, resources, and release gates |
| Budget and financial model | Costs, assumptions, funding needs, and monetization scenarios |
| Launch and marketing plan | Positioning, acquisition, distribution, and launch readiness |
| Operations handbook | Monitoring, support, backups, incident response, and maintenance |
| Analytics specification | Metrics, event definitions, privacy constraints, and reporting |
| Continuity and retirement plan | Export, migration, service transition, and eventual shutdown |

These documents should share a common source of truth. Requirements should link to their tests; risks should link to mitigations; data fields should link to privacy decisions; and roadmap items should link to measurable outcomes.

## 44. The most important strategic decisions still to make

The overall direction is defined, but a few decisions materially affect cost, complexity, and launch scope.

**1. Initial audience** — Broad international audience · start with a limited set of regions · start with a clearly defined community.

**2. Personal data and synchronization** — Local-first personal data · local-first where practical with optional account synchronization · account-based cloud synchronization from launch.

**3. Global content strategy** — Phased, verified coverage with transparent limitations · broad international coverage before launch · deep coverage for selected regions before expansion.

**4. Account model** — Guest-first, accounts later · optional accounts for synchronization · accounts required at launch.

**5. Recommendation approach** — Curated suggestions first · rules-based personalization at launch · AI-assisted recommendations at launch.

**6. Budget and delivery approach** — Lean, free-tier-first development and validation · moderate budget for faster delivery · funded build with specialist contributors.

### Final recommendation

Build Mark The Date as a **trustworthy global observance and personal remembrance platform first**, then grow it into a broader meaningful-action ecosystem.

The order matters:

1. Establish accurate content, useful discovery, personal dates, and reliable reminders.
2. Prove that users return because the app helps them remember and do something meaningful.
3. Improve personalization, synchronization, and shared planning based on demonstrated needs.
4. Expand into verified community opportunities, partnerships, and monetization only when the required governance and operating capabilities are ready.

The defining advantage of Mark The Date should not be the number of dates it lists or the number of features it contains. It should be the reliability with which it helps people discover what matters, remember it at the right time, and do something worthwhile about it.
