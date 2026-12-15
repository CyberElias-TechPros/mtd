# Product

What Mark The Date is, who it is for, and the decisions that shape what it ships.
This file replaces five planning documents (`00`, `01`, `02`, `06`, `07`) that
said the same things at different lengths, and adds the decision the earlier set
avoided: **the personal half ships first, alone.**

---

## 1. The wedge

> **A reminder that arrives before the day, for the people you would be ashamed
> to forget — and something to do when it does.**

That sentence is the whole product. Everything else is either support for it or
scenery.

The wedge is deliberately narrow:

| It is | It is not |
| --- | --- |
| A private list of dates that matter to you | A calendar replacement |
| One reminder that arrives in time to act | A notification feed |
| Three suggestions you could do today | A gift shop |
| Free to use alone, without an account | A social network with birthdays attached |

**What we are betting on:** the failure mode people actually have is not *not
knowing* a birthday. It is knowing it, and it arriving on the day, when it is too
late to post something, call, or send anything. The product's job is
**lead time**, and its unit of success is one acknowledged reminder.

## 2. The two halves, and why they are one product

Mark The Date has a public half (what a day means in the world) and a personal
half (what a day means to you). Earlier planning called these "dual cores" and
insisted on launching both at once. That was the wrong call, for a reason worth
recording:

- **They share one atom** — a date with meaning — and therefore one calendar, one
  reminder engine, one detail layout, one suggestion layer. Reuse makes the second
  half cheap to *hold*.
- **They fail in opposite ways.** Discovery is a reference product: bursts of use,
  forgotten between them. Personal dates are the opposite: low novelty, daily
  relevance, compounding value. Holding both is a portfolio; launching both is
  two launches with one team.
- **No user arrives for both.** Someone who wants their mother's birthday does not
  want an editorial product about World Water Day. The first screen must serve
  the narrow need and *earn* the second half.

So: **personal dates ship first** (the app you can build, test and support with
one person). The public catalogue ships as a curated read path that connects to
the personal half through one action — *Remember this day* — which creates a
personal date from a public record and keeps the link. That link, not a tab
split, is what makes "both" coherent.

### What the public half may not become

- Not a funnel: no prompt to add a personal date is worth breaking a record page.
- Not a claim of coverage. 1,051 records across 245 of 249 countries is a curated
  start plus a machine import, and the UI says so in the coverage panel rather
  than in a footnote.
- Not a second editorial business on day one. Curated, sourced, small, and
  reviewable by one person.

## 3. Who it is for

Primary: **people with a scattered family and a phone full of good intentions** —
diaspora households, adult children of ageing parents, people whose friends are
spread across three time zones. They already care; they need to be reminded in
time.

Secondary: **people who mark days that are not in their phone's calendar** —
memorials, cultural and religious days in a country the system calendar does not
know, anniversaries of things that matter only to them.

Explicitly not the target, for now: teams, event organisers, anyone who wants to
publish. Those are the seeds of the social product the roadmap defers (docs/03
§6) and the reason the app stays single-player until reminder→action is measured.

## 4. The one metric

**Reminder → action: of the reminders that came due in the last seven days, the
share that led to the app being opened that day or the next morning.** Not DAU,
not notifications sent, not records created.

It is measured, and it is measured on the device. `domain/metrics.ts` computes it
from a stored list of the days the app was opened (`domain/openHistory.ts`, capped
at 90 dates), and Settings → Internal shows the number to the person it describes.
No SDK, no server, no device id: a product that says nothing leaves the device
cannot ship a vendor in to watch retention. The optional server (docs/11) is
built for two jobs — reminders with the tab closed, and an encrypted backup —
and holds no metric of any kind, because a server that counts opens is the
vendor this one refused to be.

The honest limitation: this counts an **open**, not an acknowledged *done*. A
"done" action on a date is the next increment; until it exists the metric
over-counts people who opened the app for another reason. It is still the right
number to steer by, because it can only rise when a reminder arrives in time.

Why this one: it is the only number that goes up when the promise is kept. A
record with no reminder, or a reminder that arrives late, both show up here as
failure. Every future feature has to answer what it does to this number.

Counter-metrics that must not degrade: records per user at day 30 (the product
must survive first-run emptiness), and notification opt-out rate (a reminder
people turn off is a reminder that arrived wrong).

## 5. Naming

The product is **Mark The Date**. It replaced "Daymark" before launch because
"Daymark" needed explaining and every explanation was a sentence nobody repeats.
Writing rules: sentence case in UI, no exclamation marks, no "Oops", no
"Reminder:" prefix on a reminder, and the word *verified* is banned for content
status — a record is `reviewed` (a human opened the source) or `provisional`.

## 6. What we refuse to build, and why it is a feature

| Refused | Reason |
| --- | --- |
| Public media, photo walls, hosted event pages | Moderation, minors, copyright and takedown obligations on a one-person team. The minimum defensible version is in docs/03 §6, gated behind accounts. |
| "Verified" public events | Verification is a staffing commitment; a badge without the staffing is a lie with a colour. |
| Importing your phone's contacts | The first run must not ask for a permission that reads as surveillance for a product that stores dates locally. |
| Accounts as the default | The app works offline, with no account, and says so on first run. Accounts arrive with sync, not before. |
| Adaptive recommendation feeds | The suggestion layer is written per category, not per user, and nothing in it is ranked by what it earns us. |
| Analytics SDKs | No third-party telemetry in a product whose pitch is "nothing leaves the device". If measurement arrives, it is first-party, aggregated and disclosed. |

## 7. Business model, in one table

| Line | When | Why it works |
| --- | --- | --- |
| Free personal dates, unlimited | Now | The wedge has to be free or nobody tries it |
| Paid sync across devices | With accounts | The pain is real and per-household, not per-user |
| Paid curated catalogue (local, religious, national) | With the editorial pipeline | Content with sources is worth paying for; content without sources is not |
| Nothing else | — | No ads, no gift affiliate links, no data sale |

Pricing, market sizing and the fuller commercial case live in docs/03 §5. This
file deliberately does not repeat them.

## 8. What would make us reverse a decision here

- If reminder→action stays under ~10% after a cohort has used the app for a month,
  the wedge is wrong and the public half becomes the product.
- If syncing turns out to be the *only* thing people pay for and nothing else
  converts, the content business is a cost centre and should be priced as one or
  cut.
- If a platform ships first-class "important dates with lead time" reminders, the
  wedge closes and the product's distinction has to come from the action layer.
