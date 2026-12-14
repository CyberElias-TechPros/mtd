---
name: date-rules
description: Turning dates into recurring rules, and knowing when to refuse. Use when adding an observance, importing holidays, computing a movable feast, discussing Easter/Thanksgiving/Eid, or debugging a reminder that fires on the wrong day.
---

# Date rules

A calendar that stores dates has to be re-imported every year. A calendar that
stores **rules** does not. Every record in this app is a rule; a date is what the
rule produces.

## The four shapes

| Kind | Example | How the date is produced |
|---|---|---|
| `fixed` | 25 December | month + day |
| `nth-weekday` | fourth Thursday of November | weekday position; `nth: -1` means last |
| `easter-offset` | Good Friday = −2 | western computus, then ± days |
| `lunar` | Eid al-Fitr, Diwali | **cannot be computed** — reported, never guessed |

Implementation: `src/domain/observance.ts` (`westernEaster`, `occurrenceInYear`)
and `src/catalogue/rules.ts` (`inferRule`, `ruleKey`, `describeRule`).

## The rules that keep it honest

1. **Two years minimum to infer.** One date is not a rule. `inferRule` returns
   `null` for a single observation, and that is a correct answer.
2. **Refuse rather than fit.** If the dates do not match a shape exactly, return
   `null` and report the holiday as skipped. A holiday on the wrong morning is
   worse than a missing reminder; a missing one is a gap, a wrong one is a
   failure.
3. **`lunar` never computes.** Islamic, Hindu and Chinese dates are fixed by
   sighting or by a religious authority. Say so in `dateRuleText` and mark the
   record `provisional`.
4. **Easter is two Easters.** `computus: 'western' | 'orthodox'` — they diverge.
   Never assume western for a country whose church is not.
5. **Civil dates have no timezone.** Store and compare `YYYY-MM-DD` strings;
   never `Date` objects with a local zone. Use UTC (`Date.UTC`) for arithmetic.

## Worked checks

- Western Easter 2027 = 28 March; 2028 = 16 April. A Good Friday record must
  land on 26 March 2027 and 14 April 2028.
- 4th Thursday of November 2027 = 25th; 2028 = 23rd.
- Eid al-Fitr 2027 and 2028 differ by eleven days and follow no fixed rule.

## Anti-patterns seen in this repo

- Storing an imported year's date as if it were the rule (the append-only bug).
- Calling `new Date('2027-03-28')` and comparing with a local-zone today.
- Marking a lunar record `reviewed` because the number looked plausible.
- Using `12/25/2027` anywhere: validation rejects it, and so should you.
