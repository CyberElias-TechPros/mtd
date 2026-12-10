# Mark The Date — Refined Master Product Plan

**Version:** 2.0 — Strategic refinement
**Status:** Proposed execution baseline
**Product:** Mark The Date
**Working tagline:** Remember what matters. Celebrate with purpose.
**Initial market:** Broad international audience
**Delivery approach:** Lean, mobile-first, phased, and evidence-led
**Data strategy:** Local-first where practical, with optional account synchronization
**Content strategy:** Phased, verified coverage with transparent limitations
**Recommendation strategy:** Curated suggestions first
**Budget strategy:** Free-tier-first validation, with spending triggered by evidence and operational need

---

## 1. Executive summary

Mark The Date is a personal and global observance platform that helps people discover meaningful dates, remember important occasions, plan celebrations, find thoughtful gifts, and take meaningful charitable or community actions.

The product combines four capabilities:

1. **Global observance discovery:** Find public holidays, cultural and religious occasions, awareness days, historical commemorations, and other documented observances.
2. **Personal remembrance:** Keep track of birthdays, anniversaries, milestones, memorials, and other personal dates.
3. **Practical inspiration:** Discover curated gift, celebration, message, and experience ideas appropriate to an occasion.
4. **Meaningful action:** Find accessible ways to demonstrate kindness, support communities, or participate in relevant charitable activities.

The product should be international in its architecture, accessible to users across regions, and honest about the limits of its content coverage.

It should not attempt to maintain an exhaustive database of every possible observance before launch. Instead, it should build a repeatable process for identifying, verifying, publishing, correcting, and expanding event information.

### Strategic decisions

| Decision | Agreed direction |
| --- | --- |
| Audience | Broad international audience |
| Personal data | Local-first where practical |
| Accounts | Optional, primarily for synchronization and recovery |
| Content coverage | Phased, verified, and transparent |
| Recommendations | Curated suggestions first |
| Development | Lean and free-tier-first |
| Technology direction | React Native, Expo, TypeScript, and a managed backend are the working proposal |
| Initial platform | Android-first validation, with architecture that supports iOS |
| Monetization | Deferred until demand and retention are validated |
| AI | Optional future capability, not an MVP dependency |

### The central product promise

Mark The Date should help a person answer three questions:

- What meaningful occasions are happening today or soon?
- What important personal occasion should I prepare for?
- What thoughtful thing could I do about it?

Success depends on trust, relevance, and reliable reminders — not merely on the number of dates listed.

---

## 2. Vision, mission, and positioning

### Vision

A world in which people can more easily remember important occasions, appreciate different cultures, strengthen relationships, and turn meaningful dates into positive actions.

### Mission

Make global observances and personal occasions easier to discover, understand, remember, and act upon through a useful, accessible, and trustworthy digital companion.

### Positioning

Mark The Date has two equal cores: **global discovery** (what today means in the world) and **personal remembrance** (what today means to you). Both feed one action layer of gifts, messages, and meaningful acts.

It occupies a position between a conventional calendar, a holiday-reference resource, and a celebration-planning assistant — and it is the only one of the three that knows what you did about the occasion last year.

Neither half is a funnel to the other. They share one occasion model, one calendar, and one action layer; see the [dual-core decision](06-dual-core-decision.md).

### Product principles

1. **Trust before breadth:** A smaller verified collection is preferable to a larger unreliable one.
2. **Useful before complex:** The first release must solve real problems without unnecessary features.
3. **Private by default:** Personal dates remain private unless users explicitly choose to share them.
4. **International by design:** Dates, language, geography, cultural differences, and time zones must be treated as core requirements.
5. **Optional participation:** Accounts, personalization, notifications, and sharing should be opt-in where practical.
6. **Inclusive recommendations:** Thoughtfulness should not require expensive purchases.
7. **Transparent limitations:** Mark The Date must never imply that its coverage is exhaustive if it is not.
8. **Evidence-led growth:** Expand based on user needs, product performance, and sustainable operating capacity.

---

## 3. Target users and initial market strategy

Although the intended audience is international, the initial product should not attempt to serve every possible user scenario equally.

### Primary user groups

**A. People managing personal relationships.** Users who want to remember birthdays, anniversaries, milestones, and meaningful dates without relying entirely on memory.

**B. People interested in global cultures and observances.** Users who want to learn what is observed in different countries, cultures, communities, and traditions.

**C. People who plan celebrations.** Users looking for timely gift suggestions, messages, activities, and experience ideas.

**D. People seeking meaningful actions.** Users who want to turn an occasion into kindness, volunteering, charitable support, or community involvement.

**E. Families and groups.** Users who may eventually benefit from shared calendars, collaborative planning, and group reminders.

### Initial market approach

Use a **global product with phased content coverage**, rather than a product limited to one country or a product that claims complete worldwide coverage.

Both halves of the product are in scope from Release 1. They play different roles: discovery is the **acquisition surface** — shareable, searchable, and cheap to explain in a store listing — while remembrance is the **retention surface** — private, annual, and increasingly hard to replace. Deferring either half is not an option under the [dual-core decision](06-dual-core-decision.md); if scope must be cut, cut breadth within each half instead.

This means:

- The interface should support international settings.
- Users should be able to browse supported countries and regions.
- The database should accommodate additional countries and calendar systems.
- The initial content collection should focus on sources that can be verified and maintained.
- Supported coverage should be documented and visible.
- Expansion should occur as content operations and user demand justify it.

The first content regions should be selected using evidence such as source availability, content reliability, language needs, user interest, and the cost of maintaining accuracy. No country should be represented as fully covered until it meets defined quality criteria.

### Discovery research

Before committing to a full build, interview a varied sample of prospective users. Explore:

- How they currently remember birthdays and other occasions.
- Which dates they most frequently forget.
- Whether they use a calendar, reminders app, holiday website, or another tool.
- Whether discovering international observances is a recurring need.
- What kinds of gift and good-deed suggestions are useful.
- Whether they prefer local-only data or account-based synchronization.
- How much control they expect over reminders.
- What would persuade them to return to the app.
- Whether they would pay for any advanced functionality in the future.

Do not assume that broad international appeal automatically means a single uniform user need. Research should identify which use cases overlap and which require separate experiences.

---

## 4. Product scope and release boundaries

### Release 0 — Concept validation

Use the existing prototype and lightweight user research to validate the core experience.

Include:

- Home screen and today's observances.
- A sample global event catalogue with clearly identified sample or verified records.
- Search and event details.
- Basic personal-date entry.
- Curated gift and kindness ideas.
- Feedback collection and usability testing.

Do not represent prototype data as a complete, verified global calendar.

**Exit condition:** Evidence that users understand the proposition, find the experience useful, and can complete the primary journeys.

### Release 1 — Minimum viable product

The MVP should deliver one coherent experience that works reliably without requiring registration.

**Global observances**

- Browse today's and upcoming supported observances.
- Search by name and filter by available category or region.
- Open event details.
- See the date, description, scope, and available source information.
- Distinguish verified, provisional, and incompletely covered information.
- Understand which regions and categories are supported.

**Personal dates**

- Add, edit, view, and delete birthdays, anniversaries, milestones, and custom dates.
- Support annual recurrence and one-time events.
- Configure advance reminders.
- Store personal records locally by default where practical.
- Provide a clear explanation of how data is stored and what happens if the app is removed.

**Curated suggestions**

- Show gift, celebration, message, and good-deed ideas linked to supported occasions.
- Include budget-conscious and no-cost options.
- Allow users to save and dismiss suggestions.
- Avoid requiring AI, shopping integrations, or charity partnerships.

**Core platform**

- International date, locale, and time-zone handling.
- Accessible interface and responsive layouts.
- Useful offline or low-connectivity behavior where feasible.
- Clear error, empty, and permission-denied states.
- Privacy information, feedback, and basic support channels.
- Crash reporting and privacy-conscious operational monitoring.

**MVP exclusions**

- Required accounts.
- Family or group sharing.
- A claim of exhaustive global coverage.
- Automated publication of unreviewed event data.
- AI-generated recommendations as a core dependency.
- Payments, subscriptions, donation processing, and affiliate commerce.
- Large-scale merchant or charity integrations.
- Complex social features.

### Release 2 — Optional accounts and synchronization

Introduce accounts only after the local-first product demonstrates value.

Potential features:

- Optional account registration.
- Secure sign-in and session management.
- Explicitly initiated synchronization.
- Personal-event recovery across devices.
- Conflict resolution and synchronization status.
- Export, account deletion, and synchronization controls.
- Cloud backup for selected personal data.

Account creation must not silently upload existing local data. The user should understand what will be synchronized and should confirm the operation.

### Release 3 — Personalization and richer planning

Consider:

- More advanced recurrence and calendar support.
- More languages and regional content.
- Recipient preferences and budget-based recommendations.
- More detailed preparation plans.
- Optional calendar import and export.
- Improved notification controls.
- Additional curated content collections.

### Release 4 — Shared experiences and community ecosystem

Only after validation and operational preparation, consider:

- Family and group calendars.
- Collaborative celebration planning.
- Verified local volunteering opportunities.
- Charity partnerships and transparent donation links.
- Organization-focused features.
- Premium services if evidence supports them.

---

## 5. Product architecture

### Recommended initial architecture

Use a modular mobile application with a local data layer and a managed backend for public content and optional synchronization.

**Mobile client**

- React Native
- Expo
- TypeScript
- Local database or persistent storage appropriate to the data and security requirements
- Local notification scheduling where supported
- Secure device storage for sensitive credentials

**Backend**

- Supabase is the working candidate.
- PostgreSQL for structured records.
- Authentication for optional accounts.
- Server-side authorization and row-level security.
- Server functions or scheduled jobs when needed.
- Managed backups and monitoring, subject to the selected service tier.

**Content pipeline**

- Source inventory.
- Editorial verification.
- Structured event records.
- Automated validation.
- Publication and revision history.
- Correction and review workflow.

**Recommendation system**

- Curated records with explicit tags.
- Rules-based retrieval when helpful.
- No dependency on generative AI for basic operation.

### Architectural principle

The app must separate public observance content from private personal information.

Global observances can be distributed through a shared backend and cached locally. Personal dates should remain on the device unless the user explicitly enables synchronization or chooses another clearly disclosed storage model.

### Local-first data model

Local storage should contain the information required for useful offline operation, such as:

- User preferences.
- Personal events.
- Recurrence rules.
- Reminder settings.
- Saved ideas.
- Cached observances.
- Optional synchronization metadata.

The implementation should choose storage technology based on query needs, migration support, device compatibility, and security. A lightweight key-value store is appropriate for simple settings, but a structured local database may be preferable for calendar events and recurrence.

### Synchronization design

Synchronization should be an independent module, not a feature that permeates the entire codebase.

It should define:

- A stable identifier for each record.
- A clear local-versus-server ownership model.
- Creation and modification timestamps.
- Deletion tombstones where needed.
- Conflict detection and resolution.
- Retry behavior for intermittent connections.
- Explicit synchronization status.
- Account deletion and remote-data deletion rules.
- Safe recovery when a device is replaced.

For the first synchronization release, avoid multi-user editing of the same personal event. A simple single-owner model is easier to secure and test.

### Authentication policy

Guest usage should be the default. Accounts should unlock clear benefits such as synchronization and recovery.

Avoid implementing sign-in solely to collect user data or increase registration numbers. If optional accounts are introduced, keep account data minimal and allow users to continue using public observance features without signing in where practical.

---

## 6. Global content strategy

Mark The Date's global ambitions require a reliable process for content acquisition and maintenance.

### Content taxonomy

Support clearly distinguished categories such as:

- Official public holidays.
- Religious observances.
- Cultural and community celebrations.
- International and national awareness days.
- Historical commemorations.
- Professional and educational observances.
- Seasonal and regional events.
- Informal and novelty observances.

A category must not imply a level of official recognition that the source does not support.

### Verification standard

Each published record should include as much of the following as applicable:

- Stable event identifier.
- Canonical name and alternate names.
- Description and category.
- Country, region, or community scope.
- Date rule and calendar system.
- Recurrence details.
- Source reference and source type.
- Verification status.
- Last-reviewed date.
- Editorial notes for uncertainty or local variation.
- Translation status where applicable.
- Revision history.

### Content status definitions

**Verified:** Adequate credible evidence supports the published details and the record has passed the applicable review process.

**Provisional:** Evidence is incomplete, a date is subject to a future announcement, or an interpretation requires confirmation. The limitation must be visible where relevant.

**Under review:** A correction, dispute, or significant change requires editorial attention.

**Retired:** The record is no longer maintained or its previous classification is no longer appropriate. It should not continue appearing as a current verified event.

### Source policy

Prefer primary or authoritative sources for official holidays and institutional observances. For cultural and religious practices, consult appropriate community or specialist sources where possible.

Do not rely on a single general holiday website to establish the accuracy of every category of event.

Maintain licensing and reuse records for descriptions, translations, images, and data providers. Public availability does not automatically grant permission to republish a database or written description.

### Phased coverage

**Phase A:** Build a small, high-confidence seed catalogue and verify all records before publishing them as verified.

**Phase B:** Expand supported event categories and regions using a documented source-selection process.

**Phase C:** Add additional languages, alternative calendar systems, local variations, and specialist content.

**Phase D:** Introduce more advanced coverage reporting, community corrections, and carefully governed contributions if needed.

The team should publish a transparent coverage statement describing what has been reviewed, what is incomplete, and how users can report errors.

---

## 7. Date and reminder correctness

Date handling is a critical quality requirement.

The app must distinguish between:

- A date-only event, such as a birthday.
- An event that begins at a specific local time.
- An event spanning multiple days.
- An observance whose date changes each year.
- An event dependent on local authority announcements or religious observation.
- A personal event with exceptions or custom recurrence.

Use explicit date semantics rather than treating every date as a timestamp. Store exact instants consistently and render them in the appropriate time zone. Use well-maintained date and calendar libraries rather than implementing complex calendar calculations from scratch.

### Reminder requirements

- Advance notice configured by the user.
- Clear permission explanations.
- Correct handling of time zones and daylight-saving transitions.
- Duplicate prevention.
- Updates when an event or reminder rule changes.
- Graceful behavior when permission is denied.
- Appropriate scheduling limits and platform-specific behavior.
- Clear distinction between a scheduled reminder and a confirmed delivery, where delivery confirmation is available.

The first release should favor reliable local reminders for personal dates. Server-driven push notifications for globally updated content can be considered later when their value and operational costs are understood.

---

## 8. Curated recommendation strategy

The MVP should use an editorially maintained recommendation library.

### Suggestion types

- Gift ideas across budget levels.
- Experiences and shared activities.
- Messages and gestures.
- Celebration and preparation ideas.
- Acts of kindness.
- Community service ideas.
- Educational or reflective activities appropriate to an observance.

### Recommendation metadata

Each suggestion may be tagged by:

- Occasion category.
- Budget range.
- Recipient relationship, where relevant.
- Indoor or outdoor setting.
- Accessibility considerations.
- Geographic relevance.
- Time and effort required.
- Whether the activity requires equipment, training, supervision, or permission.

### Quality safeguards

- Provide low-cost and no-cost options.
- Avoid stereotypes and assumptions about relationships or cultures.
- Keep optional preferences editable.
- Identify when an opportunity requires external verification.
- Do not claim that a charity or volunteer opportunity has been vetted unless it has.
- Disclose sponsored recommendations if commercial links are introduced.
- Provide a route for reporting inappropriate suggestions.

### Expansion path

Begin with curated suggestions. Introduce simple rules-based matching after the catalogue is sufficiently structured. Consider AI only when there is a demonstrable user need, an affordable implementation path, adequate grounding, and clear safeguards.

---

## 9. User experience and navigation

### Proposed navigation

1. **Home:** Today's relevant observances and upcoming personal dates.
2. **Explore:** Global events, search, categories, and regional browsing.
3. **Calendar:** Upcoming observances and personal dates.
4. **My Dates:** Personal occasions and reminder settings.
5. **Ideas:** Curated gifts, celebration ideas, and good deeds.
6. **Settings:** Region, language, privacy, notifications, optional account, and support.

The navigation can be simplified during usability testing. The full screen-by-screen catalogue, including every state and its release, is in the [screen inventory](04-screen-inventory.md). Avoid forcing every feature into a permanent navigation item if that makes the interface crowded.

### Required journeys

**First launch:** The user understands the product, chooses or skips optional preferences, and sees useful content without mandatory registration.

**Discover an observance:** The user finds an event, understands its scope and date, sees source information where available, and can save it or explore an idea.

**Add a personal date:** The user creates an event, configures a reminder, and understands where the data is stored.

**Use Mark The Date offline:** The user can view available cached content and personal events while receiving a clear indication that some public content may be stale.

**Enable synchronization:** The user receives an explanation of what will be uploaded, reviews the choice, confirms it, and can see synchronization status.

### Accessibility

Target current recognized accessibility standards, including WCAG 2.2 AA where applicable to the product's interface and distribution context. Test native mobile accessibility behavior as well as any web surfaces.

Requirements include screen-reader support, readable contrast, text scaling, touch targets, reduced motion, clear error messages, and avoiding color-only communication.

---

## 10. Privacy, security, and legal readiness

### Privacy model

Mark The Date should minimize personal data collection and separate personal information from public content.

Controls should include:

- Local-first storage where practical.
- Optional accounts and explicit synchronization.
- Private-by-default personal events.
- Data export and deletion.
- Clear retention policies.
- Restricted administrative access.
- Privacy-conscious analytics.
- Documented third-party processors.
- Secure account and session lifecycle handling.
- Transparent permission requests.

Names, birthdays, relationship labels, and private notes should not be included unnecessarily in analytics or error logs.

### Security model

- Server-side authorization for all sensitive operations.
- Row-level security and access-control tests for private records.
- Secure credential storage.
- Secrets stored outside client code.
- Encryption in transit and provider-supported encryption at rest.
- Dependency updates and vulnerability scanning.
- Rate limits for exposed endpoints.
- Backup and restoration testing.
- Incident-response procedures.
- Least-privilege administrative access.

### Legal work

Before public launch, assess the actual obligations for the markets served, including applicable privacy, child-safety, consumer protection, accessibility, copyright, licensing, app-store, advertising, and cross-border data requirements.

If the product later handles donations or verified volunteering opportunities, add partner due diligence and any applicable fundraising or payment compliance requirements.

Do not make global legal compliance claims without jurisdiction-specific review.

---

## 11. Lean budget and infrastructure strategy

Free-tier-first means **validate cheaply, monitor usage, and spend when justified**. It does not mean choosing a free service regardless of reliability or security.

### Recommended cost controls

- Use existing development hardware and free development tools where practical.
- Use version control and automated testing from the beginning.
- Prototype with a small verified content set.
- Use a managed backend rather than building custom infrastructure prematurely.
- Start with curated recommendations rather than paid AI calls.
- Avoid paid marketing before the core value proposition is tested.
- Defer paid merchant, charity, and calendar integrations until needed.
- Avoid unnecessary microservices, search infrastructure, and complex analytics.
- Set usage alerts and review service limits regularly.
- Keep an export and migration path for important data.

### Budget categories

Plan for the following categories even if early expenditure is zero:

1. Development and design.
2. Test devices and compatibility.
3. Hosting and database.
4. Domain and web presence, if required.
5. App-store accounts and release requirements.
6. Content acquisition, verification, and licensing.
7. Monitoring and support.
8. Legal and privacy review.
9. Translation and localization.
10. External integrations.
11. Contingency and recovery.

Current provider pricing, free-tier limits, and platform fees must be checked at the point of selection. Do not assume that free-tier availability, capacity, or terms will remain unchanged.

### Spending gates

**Gate 1 — Validation:** Spend only what is necessary to test the concept and gather useful feedback.

**Gate 2 — MVP:** Approve infrastructure and release-related costs after architecture and delivery feasibility are established.

**Gate 3 — Pilot:** Increase spending only when the product is being used and quality requirements are met.

**Gate 4 — Growth:** Approve paid integrations, marketing, or additional services based on retention, cost forecasts, and demonstrated value.

**Gate 5 — Monetization:** Introduce paid features only after testing user demand and assessing the effect on trust and accessibility.

---

## 12. Delivery roadmap

The roadmap is milestone-based rather than tied to invented calendar dates. Estimate effort after discovery.

### Phase 0 — Validate the concept

**Work**

- Review the existing prototype.
- Interview potential users.
- Test the primary journeys.
- Identify high-confidence content sources.
- Establish initial product metrics.
- Record assumptions, risks, and unresolved decisions.

**Deliverables**

- Research summary.
- Product brief.
- Prioritized MVP scope.
- Content-source inventory.
- Initial budget and architecture assumptions.

**Exit gate:** The team can explain which core problems the MVP solves and how it will validate them.

### Phase 1 — Specify and prototype

**Work**

- Finalize user stories and acceptance criteria.
- Design navigation and primary screens.
- Validate local storage and date-handling libraries.
- Test the proposed backend.
- Define the data model and content workflow.
- Document privacy and security requirements.

**Deliverables**

- PRD.
- UX/UI prototype.
- Architecture decision records.
- Data dictionary.
- Test plan.
- Risk register.

**Exit gate:** Major design and technical uncertainties have a documented resolution or a time-boxed investigation plan.

### Phase 2 — Build the MVP

**Work**

- Implement the mobile application shell.
- Build observance browsing and search.
- Implement personal events and recurrence.
- Add local reminders.
- Add curated recommendations.
- Establish the content publication workflow.
- Add accessibility, analytics, and crash monitoring.
- Implement privacy and support screens.

**Deliverables**

- Testable application.
- Initial verified event catalogue.
- Curated idea library.
- Automated tests.
- Operational documentation.

**Exit gate:** Critical journeys work end to end and security, date correctness, and quality checks pass.

### Phase 3 — Controlled pilot

**Work**

- Test with a varied group of users.
- Validate reminders and recurrence on supported devices.
- Test offline behavior and recovery.
- Measure task completion and usefulness.
- Audit published content.
- Fix critical and high-priority defects.

**Deliverables**

- Pilot findings.
- Defect and remediation report.
- Updated product backlog.
- Release recommendation.

**Exit gate:** The product is reliable enough for the scope it claims, and material residual risks have owners and explicit decisions.

### Phase 4 — Initial public release

**Work**

- Complete app-store and legal readiness.
- Publish the coverage statement.
- Prepare support and incident-response procedures.
- Monitor performance, usage, and costs.
- Collect and triage feedback.

**Deliverables**

- Public release.
- Release notes.
- Monitoring dashboards.
- Support procedures.
- First post-launch review.

**Exit gate:** Operational ownership, monitoring, and support are functioning.

### Phase 5 — Evidence-led expansion

**Work**

- Expand verified content.
- Improve localization.
- Add optional account synchronization if justified.
- Improve recommendations.
- Evaluate integrations and monetization.

**Exit gate:** Each major expansion has evidence of user value, an operational owner, and an acceptable cost and risk profile.

---

## 13. Quality and launch criteria

A launch decision should consider more than feature completion.

**Product**

- Users can complete the primary journeys without unnecessary friction.
- The app communicates limitations accurately.
- Personal data behavior is understandable.
- Suggestions are relevant and safe.

**Content**

- Published records meet the defined verification standard.
- Date rules are tested.
- Source and licensing records exist where required.
- Coverage limitations are visible.
- A correction process is available.

**Engineering**

- Critical automated tests pass.
- Supported devices have been tested.
- Date, recurrence, and time-zone edge cases are covered.
- Offline and error states are handled.
- Crash and performance monitoring work.

**Privacy and security**

- Private data access boundaries are tested.
- No secrets are embedded in the client.
- Data deletion and retention behaviors are documented.
- Backups and restoration have been tested.
- Applicable legal and store requirements have been reviewed.

**Operations**

- Support contact and issue triage are ready.
- Incidents have assigned owners.
- Costs and service limits are monitored.
- Release and recovery procedures are documented.

No release should depend on an unsupported claim that every possible global observance has been covered.

---

## 14. Metrics and success criteria

### North Star metric

**Meaningful Days Acted On:** distinct occasions where a user takes a deliberate action through Mark The Date, such as saving an idea, preparing for an occasion, or acting on a suggestion.

Interpret this alongside retention and user feedback; do not encourage unnecessary activity merely to increase the metric.

### Initial measurement framework

**Activation**

- Users who discover a relevant observance.
- Users who successfully add a personal date.
- Users who configure a reminder.

**Engagement**

- Searches and event-detail views.
- Saved ideas.
- Personal events created.
- Return visits to upcoming dates.

**Retention**

- Day 1, Day 7, and Day 30 cohort retention.
- Repeat use around relevant occasions.
- Notification opt-out and uninstall signals.

**Trust and quality**

- Content correction rate.
- Date error rate.
- Stale or unsupported records.
- Recommendation reports.
- Reminder scheduling failures.
- Privacy and support complaints.

**Economics**

- Cost per active user.
- Backend usage and storage.
- Content maintenance effort.
- Cost of any external services.
- Revenue and acquisition economics if monetization is introduced.

Establish numerical targets after baseline measurements. Avoid treating arbitrary targets as proof of product-market fit.

---

## 15. Initial risk register

| Risk | Priority | Mitigation |
| --- | --- | --- |
| Scope expands beyond available resources | High | Enforce MVP boundaries and explicit release gates |
| International content is inaccurate or incomplete | High | Source provenance, editorial review, transparent coverage |
| Personal data is lost or exposed | High | Local-first design, secure storage, access controls, export, recovery |
| Optional synchronization creates data conflicts | High at synchronization launch | Separate module, stable IDs, conflict rules, explicit user consent |
| Date and recurrence bugs cause missed occasions | High | Date-domain tests and device-level regression |
| Reminder delivery is unreliable | High | Permission handling, local scheduling, retry and diagnostic design |
| Free-tier capacity is exceeded | Medium–high | Usage alerts, cost forecasts, service limits, migration plan |
| Users do not return after initial use | High | Validate repeat utility before adding complexity |
| Content cannot legally be reused | High | Licensing inventory and source policy |
| Recommendations are culturally inappropriate | Medium–high | Curated content, review, user reporting |
| Optional accounts add disproportionate complexity | Medium | Defer until value is demonstrated |
| Third-party dependency fails | Medium | Graceful fallback and provider abstraction |
| Unverified charitable opportunities harm trust | High if introduced | Defer listings until partner verification exists |

Each material risk should have an owner, likelihood, impact, mitigation, contingency, and review date.

---

## 16. Governance and project documentation

Maintain these living documents:

1. Product vision and strategy.
2. Product requirements document.
3. User research repository.
4. Feature backlog and acceptance criteria.
5. UX/UI specification.
6. Content verification and licensing handbook.
7. Data dictionary and schema.
8. Architecture decision records.
9. Security and privacy plan.
10. Risk and issue register.
11. Test strategy and results.
12. Delivery roadmap.
13. Budget and cost assumptions.
14. Launch and marketing plan.
15. Operations and incident handbook.
16. Analytics specification.
17. Data export, recovery, and service-retirement plan.

Link requirements to tests, risks to mitigations, and roadmap items to measurable outcomes. The plan should evolve as evidence is collected, without losing the reasoning behind previous decisions.

---

## 17. Immediate priorities

The recommended next actions are:

1. **Audit the current prototype:** Identify reusable screens, sample data, technical limitations, and functionality that must be rebuilt.
2. **Validate the product proposition:** Conduct interviews and usability tests before committing to the full MVP.
3. **Establish the content standard:** Define verification, source, licensing, and coverage rules before expanding the catalogue.
4. **Prove local-first behavior:** Test event persistence, recurrence, reminders, and data recovery on target devices.
5. **Validate the technical stack:** Build a small technical proof of concept for React Native, Expo, TypeScript, local storage, and the proposed backend.
6. **Finalize the MVP backlog:** Convert requirements into small work items with acceptance criteria and dependencies.
7. **Implement quality controls early:** Add tests, access-control checks, monitoring, and cost tracking during development rather than after launch.
8. **Run a controlled pilot:** Use real user behavior and feedback to decide whether to expand, revise, or narrow the product.

### Final strategic recommendation

Mark The Date should be built as an internationally ready product with deliberately phased content coverage — not as an allegedly complete global calendar on day one.

The most sensible initial combination is:

- A useful guest experience.
- Reliable personal dates and reminders.
- A small, verifiable global observance collection.
- Curated gift and kindness suggestions.
- Local-first personal data.
- Optional synchronization introduced as a separate capability.
- Managed infrastructure and free-tier-first validation.
- Clear privacy, accessibility, content, and operational standards.

The competitive advantage should come from combining trustworthy dates, private personal remembrance, and practical inspiration in one coherent experience.

**Build the reliable core first. Validate that people return. Expand the content and capabilities only as quickly as the product can maintain quality, trust, and affordability.**
