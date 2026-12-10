# Mark The Date — Capability Expansion: What Would Take It To The Top

**Status:** Proposal for discussion. Nothing here is committed scope.
**Relationship to existing plans:** Extends [refined master plan](01-refined-master-plan.md) §4 (release boundaries) and [comprehensive plan](02-comprehensive-master-plan.md) §7 (release strategy). It does not change the MVP.

---

## 1. The honest framing

The question was: what else could Mark The Date offer to beat the best multifunctional apps. The uncomfortable answer is that **multifunctional is the wrong goal, and the apps that win this category are not the ones with the most functions.**

A calendar-holiday-birthday-gift-charity-facebook hybrid loses to a focused product every time, because breadth costs quality on all four axes that actually decide winners:

| Axis | What it means | Why breadth breaks it |
| --- | --- | --- |
| **Trust** | The date is right, the source is real, the charity exists | Every new category multiplies verification work; unreviewed coverage destroys the premise |
| **Timeliness** | It tells you the right thing at the right moment, unprompted | More content means more noise; noise gets muted, and muted apps are uninstalled |
| **Reliability** | The reminder arrives, offline works, nothing is lost | Each feature adds failure modes to the one thing that must never fail |
| **Restraint** | It does not nag, upsell, or sell your data | Every monetization surface competes with the trust that acquired the user |

What actually wins the category is **depth in one job, with breadth hidden behind it.** The user should experience one promise — *never miss a meaningful day, always know what to do about it* — while the product quietly contains a relationship graph, a verified global calendar, a cultural reference, and a giving layer.

> **Scope note (updated).** The product now serves two equal cores, public discovery and private remembrance, per the [dual-core decision](06-dual-core-decision.md). That is not a contradiction of the sentence above: the *one job* is the day, and the two cores are two scopes of the same job — what this day means in the world, and what it means to you. The refusal of general-purpose breadth still stands.

So this document does not list everything possible. It names the capabilities that **add value on top of the existing promise**, scores them on whether they create defensibility, and rejects the ones that would make the product average at more things.

### The category Mark The Date can own

Not "multifunctional app". Not "holiday calendar". Not "birthday reminder". The space that nobody occupies well:

> **The occasion operating system: the only place that knows what day it is for everyone, what it means to the people you care about, and what you did about it last time.**

That framing is what makes the following capabilities cohere rather than sprawl. Anything that does not serve an occasion — before, during, or after — is out of category and should be refused.

---

## 2. The three defensible bets

Most features are copyable in a month. These three are not, and they compound.

### Bet 1 — The relationship memory graph

Every good calendar knows *when*. Almost none knows *what happened last time*: what you gave, what you said, what she is allergic to, that he moved to Toronto, that the family stopped doing gifts after 2023.

This is a private, high-value, hard-to-recreate dataset that only the user can supply and that gets more valuable annually. It is also the exact thing competitors cannot scrape, buy, or copy from a screenshot. If Mark The Date owns "what I did last time", it is not replaceable by Google Calendar, and it is not replaceable by a holiday website.

### Bet 2 — Verified observance data with jurisdiction-grade detail

Not just "it's a holiday in Nigeria" but: *is it a public holiday or a observance; is the bank open; do schools close; does it move this year; is it observed in Lagos and Kano the same way; what is the source; when was it last reviewed.* That is a data asset with real editorial cost, and it is licensable to other products later (§8).

### Bet 3 — The action layer

Everyone stops at the idea. The defensible position is **completion**: the gift actually chosen, the message actually sent, the shift actually volunteered, the occasion marked as handled. Completion data is what makes the next occasion better and what makes retention structural rather than notification-driven.

**Everything below is judged by whether it strengthens one of these three bets.**

---

## 3. How each idea was scored

| Symbol | Meaning |
| --- | --- |
| **Value** (1–5) | How much it increases usefulness and return visits |
| **Moat** (1–5) | How hard it is for a competitor to copy within a quarter |
| **Cost** (1–5) | 5 = cheap to build and operate, 1 = expensive |
| **Risk** (1–5) | 5 = low risk to trust, safety, legal, or operations |

Verdicts: **Now** (fits the current build), **Next** (Release 2–3), **Later** (Release 4+, gated), **Refuse** (deliberately not built).

Scores are judgements for discussion, not measurements.

---

## 4. The capability catalogue

### A. The occasion workspace — the unifying surface

Instead of dates that link to ideas, each occasion becomes a small workspace: who it is for, when, the plan, the gift, the message, the act of service, and afterwards what happened.

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Occasion workspace | One place per occasion: date, people, plan, budget, saved ideas, done state | V1 | Med | Med |
| Preparation timeline | "Three weeks out: book the table. One week: buy the gift. Day before: message" with adjustable lead times | V1 | Med | High |
| Completion tracking | Mark an occasion handled; record what was actually done | V1 | Low | High |
| Occasion templates | Reusable plans for recurring patterns ("family birthday", "work anniversary") | V2 | Med | Med |
| Retrospective | After the occasion: what worked, what to repeat next year | V2 | Low | High |
| Shared occasion | Invite others into one occasion's plan without exposing the whole calendar | V2 | High | Med |

**Why this matters:** it converts a passive calendar into something with state, and every other cluster attaches to it. It is also the natural home for Bet 3.

### B. Relationship memory — the core moat

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Gift history | What I gave, when, and to whom — with a nudge before repeating a gift | V1 | Low | High |
| Recipient profile | Sizes, colours, allergies, dislikes, "no gifts please", budget band | V1 | Low | High |
| Relationship graph | Who is connected to whom, so a family occasion surfaces the right people | V2 | Med | High |
| Conversation notes | Lightweight private notes: "ask about the new job" | V1 | Low | High |
| Name pronunciation | How to say and spell the name correctly — matters for messages and cards | V1 | Low | Med |
| Important-context flags | Life events that change the occasion: bereavement, divorce, new baby, move abroad | V1 | Med | High |
| Suggestion memory | Saved, dismissed, and rejected ideas are remembered so recommendations do not repeat | V1 | Low | Med |
| Sensitive-date handling | Memorials and grief anniversaries get restrained treatment, no celebratory prompts | V1 | Low | High |

**Why this matters:** this is Bet 1. It also produces the single most defensible sentence in the product: *"Last year you sent flowers on 4 May; she mentioned she prefers plants."*

### C. Cultural intelligence — respect as a feature

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Observance explainers | What it is, why it matters, how it is observed, who observes it | MVP+ | Low | High |
| Etiquette guidance | Do's and don'ts: greetings, gifts, food, dress, condolence vs congratulation | V1 | Med | High |
| Greeting phrases | "Happy Diwali" / "Eid Mubarak" in the right language, with script and transliteration | V1 | Med | High |
| Local variation notes | How the same observance differs by country and community | V1 | Med | High |
| "Ask before assuming" prompts | When to check rather than guess — protects the user from a faux pas | V1 | Low | High |
| Multi-faith and multi-calendar overlays | See a household's combined religious calendar | V2 | High | Med |
| Sensitivity flags | Dates that should not be commercialised (memorials, tragedies) suppress gift suggestions | V1 | Low | High |
| Awareness-month context | Beyond single days: months, weeks, and ongoing campaigns with credible framing | V2 | Med | Med |
| Name days and saint days | Region-specific traditions beyond public holidays | V2 | Med | Med |

**Why this matters:** it is the difference between a database and a companion. It is also cheap relative to its differentiation — editorial, not engineering. The risk is getting it wrong, which is why every entry needs a source, a reviewer, and a correction path.

### D. Calendar intelligence — the most under-served job in this category

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Working-day status | Is it a public holiday, a bank holiday, a school closure, or a observance | V1 | Med | High |
| Long-weekend planner | "You could get four days off using one leave day" | V1 | Med | High |
| Leave optimiser | Best days to book leave across the year for a chosen country | V2 | Med | High |
| Bridge-day suggestions | Adjacent days that would extend a break | V2 | Low | Med |
| School-term awareness | Where reliable term calendars exist, flag school holidays | V2 | High | Med |
| "Is it a holiday where my family is" | Track multiple countries at once — diaspora use case | V1 | Low | High |
| Business-hours awareness | "Their office is closed, send tomorrow" | V2 | Med | Med |
| Time-zone meeting helper | Find a time that works across cultures and weekends | V2 | Med | Low |
| On-this-day | Historical context for the date, sourced | V2 | Med | Low |

**Why this matters:** people do not need to know a holiday exists; they need to know whether the world is open. This is a genuinely unmet need, and it is the kind of detail that earns word of mouth ("it told me the embassy was shut").

### E. The action layer — from idea to completed act

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Verified local volunteering | Real opportunities with location, time, requirements, and safeguarding notes | V2 | High | High |
| Skill-based volunteering | Match skills ("you're an accountant; they need bookkeeping") | V2 | High | High |
| Donation-readiness data | Charity transparency facts, not endorsements, so the user can decide | V2 | Med | High |
| In-kind drives | "This shelter needs blankets in November" with a verified source | V2 | High | Med |
| Blood-donation eligibility and centres | Genuinely high-value, locally specific, needs careful sourcing | Later | High | Med |
| Recurring giving calendar | Giving Tuesday, Ramadan, harvest, tax-year deadlines | V2 | Med | Med |
| Kindness without money | Time, skills, presence, and local acts, always offered alongside purchases | MVP+ | Low | High |
| Proof of doing | A private record of what was done — for the user, not for a leaderboard | V1 | Low | Med |
| Group campaign | Organise a collective act for a workplace, church, school, or family | V2 | High | Med |

**Why this matters:** this is Bet 3, and it is also where the ethical risk concentrates. Do not list an opportunity until there is a verification basis, a named contact, and a complaint route. One fake shelter listing costs more trust than a hundred good ones earn.

### F. Gifting rails and commerce — the revenue path, carefully

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Shared wishlists | The recipient curates what they actually want; the giver sees it at the right moment | V1 | Med | Med |
| Group gifting / chip-in | Several people contribute to one meaningful gift, with transparent totals | V2 | High | Med |
| Price watch | "The saved gift dropped 20%" — a reason to return that is not a nag | V2 | Med | Low |
| Local availability | Where to buy nearby, in local currency, including small businesses | V2 | High | Low |
| Ethical and sustainable filters | Avoid exploitative production and support local artisans | V2 | Med | Med |
| Physical cards and flowers | Send a real card or flowers through a vetted local partner | V2 | High | Low |
| Experience marketplace | Classes, meals, tickets — the non-material gift, bookable | Later | High | Low |
| Returns-aware suggestions | "This seller takes returns" — practical, rarely offered | V2 | Med | Low |
| Zero-cost always present | Every commercial suggestion is paired with a free alternative | MVP+ | Low | High |

**Why this matters and the warning:** commerce is the most plausible revenue line, and the most likely to corrupt the product. Suggestion order must never be for sale. If affiliate revenue exists, it is disclosed, capped, and never reorders recommendations — because the moment it does, the trust that acquired the user is gone, and the app is just another shop.

### G. Memory, reflection, and legacy

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Occasion journal | A private note or photo attached to the date, kept year over year | V1 | Low | High |
| "This day last year" | Gentle recall of past occasions, opt-in, never on grief anniversaries by default | V2 | Med | High |
| Time capsule | A message scheduled to be delivered on a future date | V2 | Med | Med |
| Voice notes | Record a message now, be prompted to send it on the day | V2 | Med | Med |
| Memorial space | A private, durable place for a person's dates and memories | V2 | Med | High |
| Family archive | Shared, permissioned history of occasions across generations | Later | High | High |

**Why this matters:** it turns a reminder app into something people keep for a decade. It also deepens switching cost in a way that is genuinely in the user's interest, which is the only kind of lock-in worth having.

### H. Groups and organizations

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Shared family calendar | Dates visible to a household with per-item privacy | V2 | High | Med |
| Workplace pack | Team birthdays, work anniversaries, and company-wide observances, admin-controlled | V2 | High | Med |
| Faith-community pack | Congregation calendar, festivals, and service days | V2 | High | Med |
| School pack | Term dates, holidays, and cultural calendar for parents and staff | V2 | High | Med |
| Secret-santa organiser | Assign and notify without spreadsheets or group-chat chaos | V2 | Med | Low |
| Organization admin console | Roles, membership, audit trail, and bulk content management | V2 | High | Med |
| Invitation and RSVP pages | Lightweight occasion pages with no account required for guests | V2 | High | Low |

**Why this matters:** it is the clearest non-consumer revenue path, it lowers acquisition cost through organizational adoption, and it creates the group data that makes the consumer product smarter.

### I. Distribution and access — the emerging-market advantage

Most competitors in this category are built for iOS-first, high-bandwidth, card-paying users. That is a weakness worth attacking.

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| WhatsApp share cards | A beautiful, correct occasion card that spreads to people who do not have the app | V1 | Low | High |
| WhatsApp or SMS reminders | The reminder reaches people who do not keep app notifications on | V1 | Med | High |
| Low-data mode | Text-first, image-optional, small payloads, explicit data usage | V1 | Low | Med |
| Offline-first everywhere | Full utility with no connection, with honest staleness markers | MVP+ | Med | Med |
| Widgets and lock-screen glance | Today's occasion without opening the app | V1 | Med | Low |
| Voice-first add | "Remind me Ada's birthday is 3 May" | V1 | Med | Med |
| Quick-add from photo | Photograph an invitation or poster; extract the date | V2 | High | Med |
| SMS or USSD fallback | Core reminders for feature phones and low-connectivity users | Later | High | High |
| Multi-currency, cash-aware ideas | Gift suggestions that assume cash and local markets, not cards and shipping | V1 | Low | High |
| Shared-device mode | Two people, one phone, separated private data | Later | High | Med |

**Why this matters:** it is both a genuine access argument and a distribution strategy. A share card in a family WhatsApp group reaches ten people at the exact moment they care about an occasion — the cheapest acquisition this product will ever have.

### J. Trust as a visible product surface

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Coverage map | Exactly which countries and categories are verified, incomplete, or absent | MVP | Low | High |
| Public changelog | Corrections and additions, dated, with reasons | V1 | Low | High |
| "Why am I seeing this?" | Every recommendation can explain itself | V1 | Low | High |
| Correction credits | Public acknowledgement when a user's report fixes a record | V1 | Low | High |
| Source badges | Primary, authoritative, community, or provisional, shown plainly | MVP | Low | High |
| Editorial policy page | How dates are verified and disputed | V1 | Low | High |
| Data download | Everything the user has, in a usable format | MVP | Low | Med |

**Why this matters:** in a category defined by factual accuracy, transparency is not compliance overhead, it is the marketing. A visible changelog is the strongest possible answer to "can I trust this app?" — and it is nearly free to build.

### K. Integrations and platform reach

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Two-way calendar sync | Google, Apple, Outlook — with strict public/private separation | V1 | High | Low |
| Email digest | Weekly "what's coming" for people who will not open an app | V1 | Low | Low |
| Contacts import | With explicit, per-contact consent; never a bulk upload | V1 | Med | Low |
| Slack and Teams | Observances and team dates inside where work already happens | V2 | Med | Med |
| Public observance API | Developers build on the verified dataset | Later | High | High |
| Notion and Sheets export | For planners and small organizations | Later | Low | Low |
| Assistant actions | "What's on this week?" through a voice assistant | Later | Med | Low |
| Browser extension | Add a date from any page | Later | Med | Low |
| Web companion | Read-only calendar and account settings on the web | V2 | High | Low |

**Why this matters:** calendar sync is table stakes and cannot be skipped, but it creates no advantage. The API is different — if the dataset is genuinely good, other products pay for it, and that revenue does not touch the user's trust.

### L. Grounded assistance — AI, but only where it is honest

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Message drafting | A first draft in the user's chosen tone, grounded in the occasion's facts | V2 | Med | Low |
| Translation of greetings | Correct language and script, with the nuance checked | V2 | Med | Med |
| Gift ideation from catalogue | Ideas invented only from reviewed inventory, never invented products or prices | V2 | Med | Low |
| Plan generation | Turn an occasion into a preparation checklist the user can edit | V2 | Med | Low |
| Natural-language search | "Muslim holidays in the next three months" | V2 | Med | Low |
| Photo and invite parsing | Extract dates and people from an image | V2 | High | Med |

**Why this matters and the constraint:** drafting a warm message is real value. Inventing a holiday, a price, a charity, or a cultural rule is catastrophic. Every AI surface must be grounded in reviewed data, cite its source, degrade to a non-AI path, and never touch private data without explicit consent. This is the cluster most likely to be added too early and to damage the product if it is.

### M. Accessibility and localization depth

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Right-to-left and complex script support | Arabic, Hebrew, Urdu, Hindi, Amharic render correctly | V1 | Med | Med |
| Local African languages | Yoruba, Igbo, Hausa, Pidgin, Swahili, French, Portuguese | V2 | High | High |
| Screen-reader-first flows | Full parity, not a bolted-on mode | MVP+ | Med | Med |
| Large-text and high-contrast | Without broken layouts | MVP+ | Low | Low |
| Low-literacy support | Icon-led, audio-assisted paths | Later | High | High |
| Cognitive-load mode | One thing at a time, fewer choices | Later | Med | Med |
| Elder-friendly mode | Bigger targets, simpler wording, shared family setup | Later | Med | High |

**Why this matters:** accessibility here is not charity, it is coverage. A product about *everyone's* meaningful days cannot be usable by only the young, anglophone, well-sighted, and well-connected.

### N. Notification ethics and wellbeing

| Capability | What the user gets | Phase | Cost | Moat |
| --- | --- | --- | --- | --- |
| Frequency budget | A hard cap on interruptions, visible and adjustable | MVP | Low | High |
| Quiet hours and sacred time | No pings during worship, sleep, or grief | MVP | Low | High |
| Grief-sensitive suppression | No cheerful prompts near a bereavement date | V1 | Low | High |
| "No streak, no guilt" policy | Nothing that punishes absence | MVP | Low | High |
| Notification transparency | Exactly why each notification was sent | V1 | Low | Med |
| Season-aware pacing | Fewer prompts during observance-heavy periods | V2 | Low | Med |

**Why this matters:** the category is saturated with apps that manufacture urgency to sell gifts. A product that visibly refuses to do that becomes the one people recommend to their friends — and recommendation is the only acquisition channel this product can afford.

---

## 5. Priority matrix

| Cluster | Value | Moat | Cost | Risk | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| B. Relationship memory | 5 | 5 | 3 | 4 | **Now** (starts in V1, seed in MVP) |
| J. Trust surface | 4 | 4 | 5 | 5 | **Now** |
| N. Notification ethics | 4 | 4 | 5 | 5 | **Now** |
| I. Distribution and access | 5 | 4 | 3 | 4 | **Now** (share cards, low-data, widgets) |
| C. Cultural intelligence | 5 | 5 | 2 | 3 | **Next** (editorial capacity is the limit) |
| D. Calendar intelligence | 5 | 4 | 3 | 3 | **Next** |
| A. Occasion workspace | 5 | 3 | 2 | 4 | **Next** |
| K. Integrations | 4 | 1 | 2 | 3 | **Next** (sync is unavoidable) |
| E. Action layer | 4 | 5 | 1 | 2 | **Later** (verification-heavy) |
| F. Gifting and commerce | 4 | 2 | 2 | 2 | **Later** (partner-dependent, trust-capped) |
| H. Groups and organizations | 4 | 3 | 1 | 2 | **Later** (V2, revenue-relevant) |
| M. Accessibility and localization | 5 | 3 | 2 | 4 | **Continuous** (not a phase) |
| G. Memory and legacy | 3 | 3 | 3 | 3 | **Later** |
| L. Grounded assistance | 3 | 1 | 3 | 2 | **Later** (and only grounded) |

**The pattern worth noticing:** the highest-scoring clusters are the cheapest ones. Relationship memory, trust surfaces, restraint, and distribution are mostly editorial and design work, not infrastructure. The expensive clusters — verification-heavy service listings, commerce rails, group admin — are also the ones that can damage trust, which is why they come later and gated.

---

## 6. If you build only ten things

Ranked by value per unit of effort, with the metric each must move.

| # | Capability | Why it earns its place | Metric it must move |
| --- | --- | --- | --- |
| 1 | **Gift and gesture memory** | The moat. Nothing else in the category has it | Repeat-occasion retention |
| 2 | **WhatsApp share cards** | Cheapest acquisition channel available, at the moment of relevance | Installs per share, D30 retention of referred users |
| 3 | **Working-day and long-weekend intelligence** | Genuinely unmet need; earns word of mouth | Search and return visits around holidays |
| 4 | **Two-way calendar sync** | Table stakes; blocks adoption if missing | Activation with connected calendar |
| 5 | **Occasion workspace with completion** | Converts browsing into doing; powers Bet 3 | Meaningful Days Acted On |
| 6 | **Cultural etiquette and greeting phrases** | Differentiates on respect, cheap to build | Save and share rate on observance pages |
| 7 | **Voice and photo quick-add** | Removes the friction that kills personal-date apps | Personal dates created per user |
| 8 | **Shared wishlists** | Makes the recipient part of the product | Recipient accounts created per giver |
| 9 | **Trust surfaces: coverage map, changelog, why-am-I-seeing-this** | Turns accuracy into visible marketing | Correction rate, support contacts per 1k users |
| 10 | **Frequency budget and quiet hours** | The reason people keep notifications on | Notification opt-out rate, uninstalls |

---

## 7. Services and business lines

Features add value; services add durability. Ranked by realism, with the trust constraint stated.

| Line | What it is | Realism | Trust risk | Constraint |
| --- | --- | --- | --- | --- |
| **B2B packs** (HR, schools, faith orgs) | Per-seat calendars with admin, onboarding, and support | High — recurring, low CAC | Low | Must not require consumer data sharing |
| **Observance data API** | Licensed, sourced dataset for developers and media | Medium — needs editorial maturity | Low | Source licensing must permit redistribution |
| **Commerce affiliate** | Gift recommendations with disclosed links | Medium | **High** | Never reorders suggestions; modest take rate |
| **Premium consumer** | Advanced planning, shared calendars, legacy features | Medium-low — this category resists subscriptions | Medium | Core dates and privacy never paywalled |
| **Physical services** | Cards, flowers, printed memories via vetted local partners | Medium-low | Medium | Fulfilment failures become your failures |
| **Group gifting / chip-in** | Collect contributions for one gift | Low near-term | High | Payments and compliance; defer past V2 |
| **Sponsored observances** | Brands supporting a cause around a date | Low | **Very high** | Any sponsor influence over content ends the product |
| **Organization directory** | Verified charities and local services | Low | Very high | Only with partner due diligence and liability review |

**Recommendation:** the two lines that fit this product's ethics and economics are **B2B packs** (organizations pay for coordination, not for user data) and the **data API** (sell the dataset, not the audience). Note that organizational packs are also the safe route to public event listings — verified hosts, never anonymous ones. See the [events and social scope assessment](07-events-social-scope.md). Everything consumer-facing that monetizes attention — advertising, sponsored placement, urgency-driven commerce — is structurally opposed to the trust position.

---

## 8. What to refuse

Stating this explicitly is part of the strategy, because the refusals are what make the product's promise credible.

| Refused | Why |
| --- | --- |
| A social feed, likes, or comments | Converts a private utility into a moderation burden with no occasion value |
| A public event feed | Crowded category, permanent moderation cost, and a different company's business ([scope assessment](07-events-social-scope.md)) |
| Hosting public photos and video | Makes the platform a media host: scanning, takedown, consent, child safety ([why](07-events-social-scope.md#7-what-i-would-refuse-for-now-public-media)) |
| Public profiles or public calendars | Personal dates are the sensitive core; exposure is the one unrecoverable error |
| Advertising inside the calendar | It competes directly with the recommendation trust the product depends on |
| Sponsored observances or promoted holidays | A paid date is not a meaningful day; it destroys the premise |
| Streaks, guilt, or manufactured urgency | The category is full of it, and it is why users mute and uninstall |
| AI-generated dates, charity claims, or cultural rules | One fabricated claim ends the trust argument permanently |
| Gamified charity leaderboards | Turns service into performance and invites fraud |
| Bulk contact upload "to find birthdays" | The privacy failure users never forgive |
| Donation processing without compliance review | Regulatory exposure far beyond the product's stage |
| Feature parity with calendar suites | Being a worse Google Calendar is not a strategy |

---

## 9. Sequencing against the existing releases

| Release | Existing scope | Capabilities added from this document |
| --- | --- | --- |
| **Release 1 (MVP)** | Observances, personal dates, reminders, curated ideas | Trust surfaces (J), notification restraint (N), offline and low-data foundations (I), zero-cost alternatives (F), seed data shape for gift history (B) |
| **Release 2** | Optional accounts and sync | Occasion workspace (A), relationship memory (B), cultural intelligence (C), calendar sync and email digest (K), WhatsApp share cards (I), gift history |
| **Release 3** | Personalization and richer planning | Calendar intelligence (D), wishlists (F), occasion journal and voice notes (G), grounded drafting (L), deeper localization (M) |
| **Release 4** | Shared experiences and ecosystem | Groups and organizational packs (H), verified service listings (E), commerce partners (F), legacy features (G), API (K) |

**Dependencies that gate the order:**

- Gift memory (B) needs the V1 occasion workspace (A) to have somewhere to live.
- Service listings (E) need a verification process, named partners, and a complaint route before any listing ships.
- Commerce (F) needs a disclosure regime and a written rule that ranking is never for sale.
- Group features (H) need the sharing and permissions model from the V2 calendar work.
- AI (L) needs the reviewed content base to be broad enough to ground on.
- The API (K) needs source licences that permit redistribution — check this before assuming it is possible.

---

## 10. How to know it worked

Each cluster should be tied to a measurable outcome, or it should not be built.

| Cluster | Metric |
| --- | --- |
| A. Occasion workspace | Occasions with two or more planned actions; completion rate |
| B. Relationship memory | Second-year retention; gift suggestions accepted without editing |
| C. Cultural intelligence | Observance page depth; save and share rate; correction rate |
| D. Calendar intelligence | Return visits in holiday weeks; searches for working-day status |
| E. Action layer | Completed service actions per active user; report rate on listings |
| F. Gifting | Saved-to-purchased conversion; zero-cost idea selection rate |
| G. Memory | Items recorded per occasion; year-over-year return to past occasions |
| H. Groups | Seats per organization; member activation rate |
| I. Distribution | Installs per share card; referred-user retention |
| J. Trust | Correction rate; support contacts per thousand users |
| K. Integrations | Connected-calendar activation; digest open rate |
| L. Assistance | Draft acceptance; edit distance; factual-error reports |
| M. Accessibility | Task completion with assistive tech; locale coverage |
| N. Ethics | Notification opt-out rate; uninstall rate after notifications |

**The one number that decides everything:** whether a user comes back for a *second* occasion. A product that only ever handles one birthday is a novelty; a product that handles the second, then the tenth, is a habit. All ten capabilities in §6 exist to move that number.

---

## 11. Risks this expansion introduces

| Risk | Level | Mitigation |
| --- | --- | --- |
| Breadth dilutes quality on the core promise | High | Release gates per cluster; nothing ships that weakens dates, reminders, or privacy |
| Cultural content is wrong or offensive | High | Sourced entries, specialist review, fast correction, visible uncertainty |
| Commerce corrupts recommendation ranking | High | Written policy, disclosure, capped affiliate share, ranking audited |
| Service listings mislead users about charities | High | Verification file per partner, named contact, complaint route, removal SLA |
| Group features leak private dates | High | Per-item sharing, explicit consent, access-control tests per release |
| AI fabricates a date or a claim | High | Grounding only, citations, non-AI fallback, no AI on private data without consent |
| Sync complexity breaks the local-first promise | Medium-high | Keep sync a separate module; local data remains authoritative |
| Localization cost outruns revenue | Medium | Sequence by evidence; translate only what is used |
| Organizational sales consume the whole team | Medium | One vertical at a time; templated onboarding |
| Notification volume grows with content | Medium-high | Frequency budget enforced in code, not policy |

---

## 12. Open decisions

1. ~~**Is the primary identity personal remembrance or global discovery?**~~ **Resolved: both, as equal cores.** See the [dual-core decision](06-dual-core-decision.md). The recommendation previously made here — remembrance leading — was overruled. Both halves ship in Release 1 and share one occasion model; if evidence later shows dual users do not retain better, the decision is revisited on that evidence rather than on preference.
2. **Which single organization vertical first?** Recommendation: workplaces (HR/people-ops), because the budget exists and the calendar pain is real.
3. **Do wishlists come before commerce?** Recommendation: yes — the recipient's list is valuable without any transaction, and it tests demand without payment complexity.
4. **Is an API genuinely licensable?** Must be answered by source-licence review before it appears on any roadmap.
5. **How much of the cultural layer is editorial versus community-contributed?** Recommendation: editorial first, governed contributions later, never unmoderated.

---

## 13. The one-paragraph answer

The features that would take Mark The Date to the top of this category are not more categories of content. They are: **memory of what happened last time**, **verified facts about whether the world is open**, **respect for how the day is actually observed**, **a completed action rather than an idea**, and **the discipline to interrupt rarely and sell nothing that compromises the advice**. Everything in this document is an elaboration of those five sentences. Anything that is not is a feature that makes the product bigger and the promise weaker.
