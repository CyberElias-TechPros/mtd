---
name: writing-and-docs
description: Write prose and documentation that a stranger can act on and that does not read as generated. Use when writing a doc, a commit message, a PR body, user-facing copy, or a status report.
---

# Writing and docs

Harmonised from an anti-AI-writing skill, architecture decision records, changelog
automation and this repo's own documentation, which has a voice because it was
written to be useful rather than impressive.

## Consensus

1. **Lead with the claim, then the evidence.** "The key is not empty. Here is the
   email it sent." Never "In this section we will explore…".
2. **Concrete nouns, real numbers, file paths.** `42 of 365 days`, `apps/cloud/
   src/lib/worker.ts`, `15:05:01`. Specificity is the difference between a doc and
   a mood.
3. **Say what is not known, in the same breath as what is.** A document that only
   lists successes is marketing; one that lists the untested path is engineering.
4. **One idea per paragraph; no throat-clearing.** Delete the first sentence of
   most paragraphs and the second is usually stronger.
5. **Records have status.** ADR-style: context, decision, consequences. A doc
   without a decision is a diary.

## The tells of generated prose (avoid these)

- "It's not just X, it's Y." / "This isn't about A — it's about B."
- Three-item lists where two things exist.
- Em-dash-per-sentence rhythm; every paragraph the same length.
- Confidence without a source: "studies show", "best practice dictates".
- "Let's dive in", "In today's fast-paced…", "delve", "seamless", "robust".
- Summarising what was just said, then repeating it in the conclusion.

## Where the sources disagree

- **Voice.** Upstream style guides are neutral-technical. **Call:** this repo has a
  voice — short sentences, evidence first, a willingness to say "that was wrong".
  Keep it; a voice is what makes docs readable at 2am.
- **Structure.** Templates push headings for everything. **Call:** headings when
  the reader needs to jump; prose when the argument matters.
- **Changelogs.** Automation generates them from commits. **Call:** commits and PR
  bodies *are* the changelog here, so they must be written for a reader, not for
  `git log --oneline`.

## In this repo

- Docs live in `docs/`, numbered, each answering a question a person actually
  asked. `docs/13-gaps.md` is the register; `docs/14` the coverage plan.
- Commit bodies explain **why**, including what was rejected and what it cost.
- User-facing copy is a claim: read it against the code (`provenance-and-honesty`).

## Checklist

- [ ] First sentence states the point; last paragraph adds something new.
- [ ] Every claim has a number, a path, or a command behind it.
- [ ] Limitations stated where they were found, not appended as a caveat.
- [ ] Read aloud once: if a sentence cannot be said in one breath, split it.
