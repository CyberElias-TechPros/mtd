# Events, invitations, and social media — scope assessment

**Status:** Proposal for decision. Not committed scope.
**Question:** should Mark The Date let people create and list events, coordinate attendance, and share photos and short videos?

---

## 1. My answer, up front

**The event idea is right and the plan is missing it. The social-media layer is a different company, and adding it would probably make the product worse at the thing that makes it useful.**

Concretely:

| Piece | Verdict | When |
| --- | --- | --- |
| **Occasions that belong to a group** — a host, invited guests, RSVP, invite code or link | **Build it.** The most valuable idea in this message | V2 |
| **Verified public event listings** — churches, schools, venues, NGOs, verified festivals | **Gate it** to verified hosts only. Never anonymous public event creation | V3 |
| **Attendance visible to others** ("who's going") | **Build it inside the invited group only.** Never public | V2, with the group |
| **Photo and video sharing with host approval** | **Refuse public media. Allow private, host-approved albums later, if at all** | V3 at the earliest, conditional |
| **A public event feed / discovery of strangers' events** | **Refuse.** This is the social-network business, not this one | — |

The rest of this document explains why, and what building each piece actually commits you to.

---

## 2. What's right about the idea

The current plan has a real hole, and this message finds it.

`My Dates` assumes a date belongs to **one person**. But a large share of the meaningful dates people actually care about belong to **a group**: a wedding, a funeral, a naming ceremony, a church programme, a school reunion, a vigil, a fundraiser, a family reunion, a workplace send-off. Those have a **host**, **guests**, a **time and place**, and an **aftermath** — photos, thanks, and what happened.

Today the plan models these as a private note. That is wrong: it makes the product useless for exactly the occasions where coordination is hardest, and it leaves the most emotionally significant dates as a text field.

**An occasion with participants is a genuine, missing primitive.** Adding it is a natural extension of the occasion model, not a departure from it:

> A global observance has observers. A personal date has one owner. A **shared occasion** has a host and guests — and the same date, actions, and reminders underneath.

That is the bridge between the two cores, and it is the strongest argument in this whole message.

---

## 3. The three things bundled together

The message combines three propositions. They are not one feature; they have different risks, different costs, and different enemies.

### (a) Group coordination — invitations and RSVP

*"Here is my occasion, here is a code or a link, tell me if you're coming, see who else is."*

- **Value:** very high. It replaces the group-chat spreadsheet mess for weddings, funerals, church events, and reunions.
- **Risk:** moderate and mostly understood. Attendance data is sensitive, but scoped to a guest list it is manageable.
- **Cost:** moderate. Real engineering in permissions and sync, but no new operational function.
- **Verdict:** build. This is the strongest thing in the message.

### (b) Public event listing and discovery

*"Anyone can list an event; people browse what's happening."*

- **Value:** real but crowded. Every city already has several of these, and they are mostly monetised by ads and plagued by spam.
- **Risk:** high. Fake events, scams, ticket fraud, unsafe gatherings, and the endless problem of who is responsible when a listed event harms someone.
- **Cost:** high and permanent. Verification, moderation, takedown, and a support function — forever, not once.
- **Verdict:** only with verified hosts (organizations, venues, congregations, schools) where a verification file and a named responsible contact exist. Anonymous public event creation is how these platforms die.

### (c) Photo and video sharing with host approval

*"People who attended upload photos; the host approves or rejects; some become public."*

- **Value:** real — the aftermath of an occasion genuinely matters, and people do want the photos in one place.
- **Risk:** **the highest in this entire document.** You become the host of user-generated media. That means: images of identifiable people published without their consent, images of children, harassment, illegal content, defamation, and a legal duty to act on reports quickly. Host approval does not transfer that duty away from the platform.
- **Cost:** the highest. Storage and bandwidth are the cheap part; automated scanning, report handling, and policy enforcement are the expensive part, and they never stop.
- **Verdict:** refuse the public version. A private, group-scoped, host-approved album is a defensible later feature if the shared-occasion layer proves itself.

---

## 4. The rule that settles the argument

> **Single-player usefulness: the product must be fully valuable to a person who has no friends on it, has invited nobody, and is attending nothing.**

This rule is not aesthetic. It is the difference between a tool and a network:

- A **tool** is useful on first open, to one person, alone. It survives having no crowd.
- A **network** is worthless until enough other people join. It requires a cold-start strategy, growth spending, and a reason for the second person to arrive.

Mark The Date is currently designed as a tool, and that is its advantage: a person in Lagos can install it, learn what today is, add their mother's birthday, and get value in ninety seconds without knowing a single other user.

### The empty-room problem

"See who's going" is the most seductive mechanic in consumer social because it works — social proof and social obligation are powerful retention forces. But it creates the empty-room problem: an event with three attendees looks sad, and a person who invites twelve friends to an app nobody has heard of gets twelve people who never open it.

**The consequence:** every social feature must be **additive, never load-bearing**. The app must never feel broken for the user with no guests, no host, and no album. If the product's value proposition starts to depend on other people showing up, it has become a different company with a different funding requirement.

That is also the honest answer to the closing line of the message — *"either way it's gonna have to be a tool that people may find useful."* Usefulness is the correct test. Social layers raise engagement and often **lower usefulness per unit of cost**, because they add moderation, spam, performance anxiety, and emptiness. Keep the test, and let it rule things out.

---

## 5. What I would build: Shared Occasions

The recommended feature, designed to be additive and to avoid the empty room.

### The shape

A personal date can be **shared** with a group. Sharing creates an occasion with:

| Element | Behaviour |
| --- | --- |
| **Host** | The person who created and shared it; full control, transferable |
| **Guests** | Invited by link or code; each sees the occasion and their own RSVP |
| **Visibility ladder** | Private (just me) → Invited (anyone with the link) → Coded (link plus a passcode) → Group (members of a named group) |
| **RSVP** | Going / Not going / Maybe, with an optional note and guest count |
| **Guest list visibility** | **Host decides.** Off by default. Guests see names only if the host enables it |
| **Co-hosts** | Optional, for weddings and family events where two people organise |
| **Details** | Time, place, a description, a dress or theme note, and what to bring |
| **Actions** | The existing idea layer, scoped to the group: who is bringing what, gift pool, service contribution |
| **Aftermath** | A private group note of thanks — and, only if built later, a photo album |

### Why invite codes and links, not email

- **Link plus code** is the lowest-friction, lowest-abuse mechanism: it works over WhatsApp, SMS, church noticeboards, and printed cards.
- **Email invites** have deliverability problems (spam filtering), reveal the product's infrastructure, and create a support burden ("I never got it"). Use email as an optional delivery path through a transactional provider — never as the only path.
- **Codes must expire, be revocable, and be scoped.** A forwarded link is the normal case, not the abuse case, but a leaked link to a funeral must be revocable in one tap.

### The safety rules that are not optional

1. **Attendance is never public.** No surface shows who is attending to anyone outside the invited group. Ever. This is a stalking and burglary vector, and "the house is empty on Saturday" is the worst possible data leak for this product.
2. **Guest lists are off by default.** The host opts in, per occasion.
3. **Guests cannot re-share.** Or only when the host allows it, with a clear warning.
4. **The host sees reports, not moderation duty.** Guests can report a shared occasion; the platform handles it, not the host.
5. **Deleting an occasion deletes the invitations** and tells guests it was cancelled, without exposing why.
6. **No public location for private occasions.** If a location is shown, it is shown to the invited group only.
7. **Minors.** Occasions involving children need a stated policy before launch: who may host, what is shown, and what is prohibited. This is a policy decision, not a feature.

---

## 6. What I would gate: verified public events

Organizations genuinely need this: a church wants its programme listed; a school wants its term dates and events; a venue wants its calendar; an NGO wants its fundraiser visible. That is real demand and it is also the **B2B revenue path** already identified in the capability expansion.

The gate is **who may publish**:

| Host type | Allowed | Requirement |
| --- | --- | --- |
| Verified organization (congregation, school, venue, NGO, employer) | Yes | Verification file, named responsible contact, published contact details, agreed content policy |
| Individual hosting a public event | **No** | Would require per-event verification that does not scale and invites fraud |
| Anonymous | **Never** | — |

Published organizational events are **editorially checked the way observances are** — same trust standard, same correction route, same visible provenance. They are content, not user posts.

This also answers a question the plan already carried: how the product serves groups without becoming a social network. Organizations publish; people attend; nobody browses strangers.

---

## 7. What I would refuse for now: public media

Being direct about the reasons, because this is the part most likely to be underestimated.

**Host approval is not moderation.** It is a good delegation of *curation*, and it is exactly the right instinct — but it does not discharge the platform's obligations. If illegal or harmful content is uploaded, "the host approved it" is not a defence. The platform still needs:

- A **reporting route** that works whether or not the host is active.
- **Automated detection** for known illegal material — a vendor integration with per-image costs.
- A **takedown process** with a response time, and someone on call to execute it.
- **Evidence preservation** and a law-enforcement request procedure.
- **Consent handling** for images of identifiable people, which the *people in the photo* have rights over, not just the person who uploaded it.
- **Retention and deletion** rules, including "delete my photo" requests from non-users.
- **Age policy and child safety** — the single highest-liability area in consumer software.

And the store consequences are concrete: user-generated content changes the app's **age rating**, requires **moderation tooling, reporting, and user blocking** under both Google Play and App Store policies, and typically triggers additional declarations at review. A calendar app with photos is a different submission.

**The realistic requirement:** a trust-and-safety function. Not a policy document — a person, a queue, and a response commitment. If the project cannot staff that, it cannot host public media. That is the whole answer.

---

## 8. If you host media anyway: the minimum defensible version

If the decision is made to proceed, this is the smallest version that is not negligent.

| Control | Requirement |
| --- | --- |
| Scope | **Private group album only.** No public surface, no discovery, no sharing outside the group |
| Who can upload | Invited guests of that occasion only, after the occasion date |
| Approval | Host approves before any other guest sees an upload (as proposed) |
| Scanning | Automated detection on upload, before the host sees it |
| Reporting | Per-image report, available to every viewer, not only the host |
| Consent | A stated rule that uploaders must have permission from people shown; a route for a depicted person to request removal |
| Age | Policy for images of minors, written before launch, not after an incident |
| Deletion | Uploader deletion always; host deletion always; depicted-person removal on request |
| Retention | A defined lifetime for albums, stated up front, with export |
| Cost model | Per-image scanning, storage, and bandwidth budgeted before build, not after |
| Liability | Legal review completed before any upload path ships |

**My recommendation remains: do not build this in the next year.** Build the invitation layer, let occasions prove they matter, and revisit media when there is a trust-and-safety capability to run it.

---

## 9. Data model additions

If shared occasions are approved, the occasion model grows. These are the additions, sketched — not a schema.

| Entity | Purpose | Notes |
| --- | --- | --- |
| `occasion_hosts` | Who controls a shared occasion | Co-hosts supported; transferable |
| `occasion_invitations` | Invite tokens and their state | Hashed tokens, expiry, revocation, scope |
| `occasion_guests` | Invited people and their RSVP | Display name, RSVP state, guest count, private note |
| `occasion_visibility` | Private / invited / coded / group | Enforced server-side, tested per release |
| `occasion_details` | Time, place, description, requirements | Location visible to group only |
| `occasion_updates` | Host announcements to guests | Replaces "message everyone" chaos |
| `occasion_reports` | Reports raised by guests or viewers | Feeds the platform queue, not the host |
| `group_memberships` | Named groups (family, church, workplace) | The V2 shared-calendar primitive, reused |

**What must not happen:** RSVP and guest data must not enter the public content pipeline, must not be searchable, must not appear in any "trending" surface, and must not be exported to partners. Attendance is the most sensitive data this product would ever hold — more sensitive than birthdays. Treat it accordingly.

---

## 10. Operational reality: what each layer costs to run

Order-of-magnitude, to make the trade-off visible. These are judgements, not quotes.

| Layer | Build effort | Ongoing operational load | Function required |
| --- | --- | --- | --- |
| Shared occasions + RSVP | Moderate | Low — support questions about links and codes | None new |
| Verified public events | Moderate-high | **High and permanent** — verification, renewals, corrections, complaints | Editorial function, already needed for observances |
| Private host-approved media | High | **Very high** — reports, takedowns, scanning, appeals, legal requests | Trust & safety, new |
| Public event feed with open listing | High | **Prohibitive for a small team** — spam, scams, moderation, verification at scale | Trust & safety plus content ops |

The pattern: **each step up the ladder multiplies operational cost rather than adding to it.** Invitations are a feature. Media is a function. A public feed is a company.

---

## 11. Risk register additions

| Risk | Level | Mitigation |
| --- | --- | --- |
| Attendance data exposes people to stalking or burglary | **High** | Never public; guest list off by default; group-scoped only |
| A private occasion link leaks (funeral, wedding, vigil) | High | Expiring, revocable codes; host can revoke in one tap; guests see nothing after revocation |
| Fake public events or ticket scams | High | Verified hosts only; no anonymous public listings; takedown route |
| Illegal or harmful media uploaded | **High** | Automated scanning; report route; on-call takedown; legal review before launch |
| Images of children or non-consenting people published | **Very high** | Written policy, restricted scope, depicted-person removal route, age controls |
| Platform liability for host-approved content | High | Legal review; explicit terms; do not treat host approval as a defence |
| App-store rejection or forced age-rating change | Medium-high | UGC moderation, reporting, and blocking before submission; read the current policies at the time of release |
| Product becomes an event platform and abandons its promise | **High** | The fork in §12 must be decided explicitly, not drifted into |
| Social surface starves the single-player experience | High | Single-player usefulness rule (§4); social never load-bearing |
| Moderation queue overwhelms a small team | High | Do not ship media without staffing; publish a response commitment you can meet |

---

## 12. The fork

This decision is not a feature decision. It is a choice of company.

| | **Company A — the useful tool** | **Company B — the social event platform** |
| --- | --- | --- |
| Core promise | Know what today means; always know what to do about it | Find out what's happening and who's going |
| Needs a crowd? | No | Yes, critically |
| Retention driver | Annual recurrence, private memory, reliability | Network effects, social obligation, novelty |
| Cost structure | Content editorial, modest infrastructure | Trust and safety, moderation, verification, growth spend |
| Team required | Small | Trust & safety, content ops, support, legal |
| Competition | Weak, fragmented, low-quality | Brutal, well-funded, ad-monetised |
| Revenue | B2B packs, data API, modest commerce | Advertising, ticketing, promoted listings |
| Failure mode | Slow growth | Empty room, abuse scandal, or a moderation cost spiral |
| Fits the stated principles | Yes | Contradicts privacy-by-default and no-feed |

**My recommendation:** remain Company A, and take the one genuinely valuable piece of Company B — **groups coordinating a meaningful occasion** — because it strengthens the tool rather than replacing it. Do not take the media layer or the public feed until the tool has proven people return.

**If you want Company B**, that is a legitimate ambition, and Lagos/Abuja event discovery is a real market. But it should be decided as a pivot: a new product thesis, a new plan, a trust-and-safety function, different investors, and different metrics. What it should not be is a set of features bolted onto a calendar because they seemed adjacent.

---

## 13. How to test the invitation idea before committing

Cheap, falsifiable, and it protects you from building the wrong thing.

1. **Interview hosts, not attendees.** People who organised a wedding, a funeral, a church programme, or a reunion in the last year. Ask what actually broke: the guest list, the money, the updates, the photos, the thank-yous.
2. **Prototype one occasion end to end** — create, share by code, RSVP, host update — and put it in front of five real hosts.
3. **Measure whether invitations pull non-users in.** A share code that brings three new installs is worth more than any marketing channel; one that brings zero tells you the social layer is premature.
4. **Test the empty room deliberately.** Give one host exactly two guests and watch whether the occasion still feels worth using. If it does not, the feature is a network, and you are not building a network yet.
5. **Ask the aftermath question.** "After the event, did you want the photos in one place, or was WhatsApp fine?" The answer tells you whether media is a real need or a nice idea. My expectation, stated in advance: WhatsApp is fine for most, and that is exactly why hosting media is expensive to compete with and hard to justify.

---

## 14. Proposed screens, if approved

Added to the [screen inventory](04-screen-inventory.md) only if this scope is approved.

| ID | Screen | Purpose | Phase |
| --- | --- | --- | --- |
| SHR-01 | Share an occasion | Turn a personal date into a shared one; choose visibility | V2 |
| SHR-02 | Invitation landing | What a guest sees from a link or code, with no app required | V2 |
| SHR-03 | Guest RSVP | Going / not going / maybe, guest count, note | V2 |
| SHR-04 | Guest list | Visible only if the host enables it | V2 |
| SHR-05 | Host controls | Co-hosts, guest-list visibility, revocation, cancellation | V2 |
| SHR-06 | Occasion updates | Host announcements to guests | V2 |
| SHR-07 | Cancel or revoke | Destructive, with guest notification | V2 |
| SHR-08 | Report an occasion | Guest-facing report route | V2 |
| SHR-09 | Organization verification | Application and evidence for verified hosts | V3 |
| SHR-10 | Publish a public event | Verified-host only, editorial review | V3 |
| SHR-11 | Group album | Private, host-approved, invite-only | V3, conditional |
| SHR-12 | Media report and takedown | Per-item reporting, operator queue | V3, conditional |

---

## 15. Open questions

1. **Is the host's guest list private from guests by default?** Recommendation: yes. The default that protects people should be the default that ships.
2. **Can a shared occasion exist without an account?** Recommendation: no for hosts, yes for guests — a guest with a code should never be forced to sign up.
3. **Does the RSVP live in the local-first database, or require the server?** Recommendation: server. Shared state is inherently server-side; this is the first genuine exception to local-first and should be designed as such rather than smuggled in.
4. **Do shared occasions appear in the calendar like personal dates?** Recommendation: yes, with a distinct marker, so the calendar remains the single truthful view of the user's time.
5. **Who is the first verified-host vertical?** Recommendation: congregations or schools — they have recurring programmes, a named responsible person, and a real coordination problem.
6. **What is the response commitment for media reports?** Must be answered before build, not after an incident. If it cannot be staffed, media does not ship.

---

## 16. Summary in five lines

1. **Occasions belong to groups, not just people.** That gap is real and worth closing.
2. **Invitations, codes, and RSVP inside a group are high value and low risk.** Build them.
3. **Public events belong to verified organizations, not anonymous users.** Gate them.
4. **Photos and video make you a media host, which is a function, not a feature.** Refuse until you can staff it.
5. **The app must stay useful to one person alone.** The moment it needs a crowd, it is a different company.
