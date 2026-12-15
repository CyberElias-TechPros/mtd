---
name: accessibility-and-design
description: Make every screen legible, operable and honest — contrast, focus, labels, empty and error states. Use when building or changing UI, adding a colour, choosing type, or writing empty-state copy.
---

# Accessibility and design

Harmonised from WCAG audit patterns, accessibility compliance, screen-reader
testing and React Native styling skills. All of them agree on far more than the
web-specific tooling suggests; the tooling is dropped, the rules are kept.

## Consensus

1. **Contrast is measured, not judged.** 4.5:1 for body, 3:1 for large text and
   UI boundaries. This repo verifies tokens in CI (`npm run tokens:check`) rather
   than trusting an eye.
2. **Every control is reachable and labelled.** Touch target ≥44×44; an icon
   button has an ` accessibilityLabel`; a state is not conveyed by colour alone.
3. **Focus and order are deliberate.** On web, keyboard order follows visual
   order; a sheet traps focus and returns it on close.
4. **Errors are announced and actionable.** An error that only turns a border red
   is invisible to a screen reader and useless to everyone else.
5. **Empty states explain and offer the next action.** This is the design rule the
   app leans on hardest — `StateView` with `actionLabel` and `onAction`.
6. **Motion respects the setting.** Prefer opacity/translate; honour reduced-motion;
   never animate something the user needs to read immediately.

## Where the sources disagree

- **Design-system-first vs screen-first.** Upstreams assume tokens come from a
  component library. **Call:** this app's `Button`/`Card`/`Chip`/`StateView`
  primitives are the system; new one-off styles are a smell.
- **Automated audits.** Tools catch maybe a third of issues. **Call:** the token
  check plus a manual pass with the keyboard and a screen reader; no claim of
  "accessible" from a linter alone.
- **Illustration vs clarity.** Pretty empty states that do not say what to do are
  worse than plain ones. **Call:** illustration is optional, the sentence is not.

## In this repo

- Tokens: `src/theme/tokens.ts` → `design/tokens.json` (checked). Adding a colour
  means adding it in both, then running `npm run tokens:check`.
- `StateView` is the shared empty/error component — use it rather than a bespoke
  layout, because its copy discipline is already right.
- Screens must survive the long-word case: "Nothing matches “Adaeze's
  grandmother's 80th”" wraps without clipping on a 320px screen.
- On web, the app is a real document: headings, landmarks, and a skip target.

## Checklist

- [ ] Contrast measured for every new foreground/background pair.
- [ ] Every interactive element has a label and a ≥44pt target.
- [ ] Keyboard-only pass on web; focus returns after any modal.
- [ ] Empty and error states say what happened and what to do next.
- [ ] `npm run tokens:check` passes and no new hard-coded colour exists.
