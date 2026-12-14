---
name: client-architecture
description: Structure the Expo/React Native client so it runs on phone and browser, stays fast as the catalogue grows, and never lies about being offline. Use when adding a screen, touching navigation, persistence, list rendering or styling.
---

# Client architecture

Harmonised from five upstream skills (React Native architecture and design,
React state, Next.js App Router, Tailwind design systems) plus this app's own
failures. Where they disagreed, the call is recorded.

## Consensus — every source says this

1. **Screens are thin.** A screen composes; it does not fetch, compute dates or
   validate input. Logic lives in `src/domain/` where it can be tested without a
   renderer. This repo already obeys it: `screen → hook → domain`.
2. **No inline styles.** `StyleSheet.create` (or `theme` objects) — inline objects
   allocate on every render.
3. **Lists are virtualised.** Never `ScrollView` + `map` for unbounded data.
   Today My Dates is small; the moment the import lands, `FlatList` is required.
   **Call:** Explore currently slices (`results.slice(0, visible)`) which is
   bounded and acceptable; My Dates moves to `FlatList` with pagination *before*
   the catalogue grows past a few hundred.
4. **State has one owner.** Server-ish state (catalogue snapshot, cloud session)
   is not duplicated into component state; local UI state stays local.
5. **Navigation is typed and deep-linkable.** A URL that a person can paste must
   land somewhere sensible, and an unmatched route must render `NotFound`, not a
   blank screen.

## Where the sources disagree

- **Redux/Zustand/Jotai vs hand-rolled.** Upstreams assume a state library. This
  repo uses a subscription store (`contentRepository`) with `useSyncExternalStore`
  patterns, and adding a library would be a dependency for something already
  working. **Call:** stay library-free until two screens need to share derived
  state that cannot be derived.
- **Tailwind tokens vs design tokens.** Upstream assumes CSS classes; this app
  ships to native. **Call:** tokens live in `src/theme/tokens.ts`, mirrored to
  `design/tokens.json` and checked in CI (`npm run tokens:check`).
- **PWA libraries (Workbox) vs a hand-written worker.** Upstream defaults to
  Workbox. **Call:** the worker is hand-written and version-pinned by build hash;
  it is ~150 lines and every line is a decision (`web/sw.js`).

## In this repo

- Cross-platform trap: `findNodeHandle` and other RN internals throw on web
  (`react-native-web` stubs). Guard with `Platform.OS` and test the browser build.
- `NATIVE_DRIVER` in `src/utils/animation.ts` — `useNativeDriver: true` warns and
  breaks on web.
- Offline is a feature, not a fallback: the service worker serves the shell for
  any navigation, and the app must state staleness rather than hide it
  (`contentRepository.ageLabel`).

## Checklist

- [ ] Logic is in `domain/` with a test; the screen only renders.
- [ ] No new inline style objects.
- [ ] Any list that can grow uses `FlatList`.
- [ ] Works with the network off on the second visit.
- [ ] Route is reachable by URL and unknown routes explain themselves.
