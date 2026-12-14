# 13 — The gap register

> **Historical.** This was the audit of 2026-12-10, before the second pass. Its
> open items were absorbed into `TRACKER.md`, and the findings it missed are in
> `docs/15-audit.md`. Read this for the reasoning, not for the current state.

An audit of every flow in this product, done by reading the code that implements
it, running the tests that cover it, and calling the deployed endpoints where the
deployed behaviour is the thing in question. It is written down because an audit
that lives only in a conversation is a rumour by next week.

The question each flow is asked: **can a person get from the start of this to the
end of it, in every state the machine can be in, without a dead end?** That is
six states per flow — entry, loading, empty, success, error, recovery — and a
flow is only complete when all six answer.

---

## 1. What "complete" means, and why most of this file is about failure

The happy path is the easy half and it is not where products fail. A product
fails in the states nobody photographed: the browser with no notifications, the
database that refused a write, the link that expired, the schedule that was sent
before the date changed. So every flow below is judged on its worst state, not
its best.

Three rules the app already holds itself to, and which the audit checked for
consistently:

1. **Every empty state explains itself and offers the next action.** No blank
   screen, no spinner that resolves to nothing.
2. **Every failure is visible and recoverable in place.** No silent catch, no
   alert that dismisses to the same broken screen.
3. **Nothing promises what the code does not do.** Copy is treated as a claim to
   be verified, not decoration.

Rule 3 is what found the worst gaps in this pass.

---

## 2. Flows that are complete

| Flow | States covered | How it was checked |
|---|---|---|
| First run → onboarding → skip at any step → Home | empty, skip, resume, finish | read; `domain/firstRun` tests |
| Add a date (form, validation, unknown fields) | valid, invalid, duplicate, save failure | read; `domain/personalDate` tests |
| Edit a date | prefill, change, save failure, cancel | read |
| Delete a date | confirm, cancel, failure | read |
| Search the catalogue | typing, no results, cleared, deep result | read; `StateView` on the empty branch |
| Open an observance | known id, unknown id → explanation not crash, source and review date | read; `domain/observance` tests |
| Calendar month | current, empty month, back to today | read |
| Ideas | populated, empty | read |
| Export | copies to clipboard, saves a file, says which happened | read |
| Import / restore | valid paste, invalid JSON, wrong shape, duplicates skipped, safe to run twice | read; `domain/import` tests |
| Erase everything on this device | confirm, cancel, failure now reported | changed in this pass, §3 |
| Reminders: turn on | permission prompt, granted | read; `notifications/*` tests |
| Reminders: denied | explained, does not pretend, route to OS settings | read |
| Reminders: unsupported platform | says so plainly instead of scheduling nothing | read |
| Reminders: reschedule | reconcile, never append; skips reported | read; `domain/reminders` tests |
| Reminder arrives once | claim before deliver; concurrent passes only one wins | live + `test/cron.test.ts` |
| Offline (second visit) | shell, pages, assets, unknown URL → app | live `test:web` |
| Deep links, reload, back button | `/calendar`, `/settings`, `/observance/:id`, unmatched → NotFound | `navigation/linking.test.ts` |
| Escaped render error | boundary shows a way out instead of a white screen | read |
| Sign in: request a link | any address, same answer either way, rate limited | live + `test/auth.test.ts` |
| Sign in: open the link | single use, 30 minutes, 303 with cookie, hostile `next` refused | live + tests |
| Sign in: expired link | `400`, and the app treats it as "ask again" | read |
| Cloud reminders: schedule | signed out, signed in, nothing to send, success, rate limit, offline | read |
| Cloud reminders: turn off | deletes the schedule *then* signs out | changed in this pass, §3 |
| Worker, cron, health, admin console | secret required, transient failure retried, owner-only | live + tests |
| Static pages | `/privacy`, `/terms`, `/support`, `/about`, `/404` — every internal link resolves | read + `check:web` |

---

## 3. What this pass changed

Six gaps, in the order they would have hurt.

**The "turn off" button did not delete anything.** `CloudReminders` said "Signed
out, and every reminder held for you was deleted" and then called
`signOutOfCloud()`, which revokes a session and touches no reminders. The worker
does not care about sessions, so every reminder stayed `pending` and kept being
emailed after the interface had said they were gone — the worst kind of bug in a
product whose promise is deletion. Off now means: cancel the schedule, then sign
out. If the cancel fails the session is kept, so the person can try again instead
of being locked out of their own reminders.

**The server schedule was append-only.** `createReminder` is idempotent by
`dedupeKey`, which stopped duplicates but never removed anything: delete a
birthday and its email still arrives; move a reminder from three days to seven
and both times stay held. The device's local scheduler has always reconciled;
the server did not. `planCloudReconcile` now diffs the two, and "Send this
schedule" deletes what no longer belongs before creating what is missing. The
server returns `dedupeKey` so a client can tell which rows are its own.

**Signing in ended in silence.** The link always returned to `/`, so a person who
asked from Settings landed on Home with nothing on screen confirming anything had
happened. `next` is now carried through the link, validated twice (single leading
slash, no `//`), and the app asks to come back to `/settings`.

**There was no way for a user to erase their data.** The only "delete all dates"
control lived under `Internal → For testing this build`, which is a dev tool and
read like one. It now sits in **Your data**, worded for a person, with the
confirmation it already had.

**That delete failed silently.** `try { await removeAllDates() } finally { … }`
with no `catch`: a locked database or a full disk produced a button that did
nothing and said nothing. It now reports that nothing was deleted, and why.

**The shipping app had a test harness in it.** The whole Internal section —
system-state catalogue, metrics, content review log — rendered for real users
under a heading that admitted the build was unfinished. It is behind `__DEV__`,
which Metro folds away in a release bundle.

Also corrected: the CORS allow-list still trusted `mtd-site-nine.vercel.app`, an
origin that is no longer this product. A domain allowed with credentials is a
domain that can act as a signed-in user if it ever changes hands.

---

## 4. Gaps found, not fixed

Nothing here is hidden behind a promise that the code keeps — each is either a
feature that is visibly absent, or a server capability with no client yet.

| # | Gap | Severity | Where | Plan |
|---|---|---|---|---|
| 1 | **The vault has no client.** `GET/PUT /api/vault` does versioned, encrypted, 2 MB-capped storage with history — and nothing calls it. "Restore from a backup" is paste-an-export, not the vault. The status page still says "a vault it cannot decrypt". | High — a claim without a product | `apps/cloud/app/api/vault`, `src/platform/cloud.ts` | Web client: passphrase → PBKDF2-SHA256 → AES-256-GCM → PUT with `baseVersion`; 409 means show the conflict. Native needs a JSC crypto path first. |
| 2 | **Push has no client.** `/api/push/key`, `/api/push/subscribe`, VAPID keys and `sendPush` all exist; nothing subscribes. A `channel: 'push'` reminder can only ever fail | Medium — dark feature, no false promise in the UI | `apps/cloud/src/lib/push.ts`, `src/platform/cloud.ts` | Web Push from the service worker (the SW already exists); or delete the endpoints until it is built. |
| 3 | **Android has no server features.** `cloud.native.ts` is a stub, so the section is invisible. Documented, not accidental. | Medium — web-first by decision | `src/platform/cloud.native.ts` | Token store + JSC crypto, then reuse `reconcileCloudReminders`. |
| 4 | **The cloud schedule only reconciles when pressed.** Add a date while signed in and the server does not know until Settings → Send is pressed again. The reconcile is now safe to press repeatedly, but the UI never says "three changes not sent". | Medium | `CloudReminders.tsx` | On sign-in, GET the held rows and render "N of M held"; keep sending explicit, never automatic — a background write on every edit contradicts "nothing leaves unless you ask". |
| 5 | **Terms and Support open external URLs.** Offline, they dead-end into the browser's error page. The privacy policy is in-app; the other two are not. | Low | `SettingsScreen.tsx`, `constants/links.ts` | Ship both as in-app screens on the `PrivacyScreen` pattern. |
| 6 | **A reminder tap lands on the list, not the date.** Tapping "Ada's birthday" opens My Dates at the top. | Low | `useNotificationTap.native.ts` | Pass the id in the notification payload and scroll/highlight it. |
| 7 | **The Resend `MX` on `@` and the missing `_dmarc`** are still outstanding from the mail setup. | Medium — support@ cannot receive | Cloudflare DNS | Delete the Resend MX; add `TXT _dmarc` with `p=none` and a reporting address. Owner-only: no connector reaches Cloudflare. |
| 8 | **Two rows still say "Not built"** — observance nudges, accounts and sync. Honest, but they advertise unfinished work on a Settings screen. | Low — product copy | `SettingsScreen.tsx` | Remove the rows, or move them behind the same `__DEV__` gate as the rest. |
| 9 | **Cloudflare Web Analytics is still on**, injecting a beacon the CSP blocks and the privacy page denies. | Low — the CSP is holding | Cloudflare dashboard | Analytics & Logs → Web Analytics → disable for `mtd.name.ng`. Owner-only, same reason. |

Two entries were **removed** from this table after being checked against the
running system rather than the dashboard:

- *"`RESEND_API_KEY` is empty."* It is not. A variable of type `sensitive` always
  reads back as an empty string through the API and the dashboard, and that was
  misread as a missing value. The proof is in §5: the worker sent a real email
  through Resend. This is the most expensive kind of gap — a false one, which
  sends somebody to fix a thing that works.
- *"Four secrets are `readable-secret`."* True, and fixed: `DATABASE_URL`,
  `SESSION_SECRET`, `CRON_SECRET` and `VAPID_PRIVATE_KEY` are all type
  `sensitive` now, and production was verified intact afterwards (§5).

---

## 5. What was proven by running it, rather than reading it

An endpoint that answers is not a feature that works. Where the running system
could be made to say so itself, it was:

| Claim | How it was tested | Result |
|---|---|---|
| The clock sends reminders unaided | Inserted one due reminder in the owner's account, waited for the next minute tick | `cron.job` fired `net.http_post` → **`200`**, body `{"ok":true,"considered":1,"sent":1}`, row `status='sent'`, `attempts=1` |
| Resend delivers | Read the owner's inbox for `from:reminders@mtd.name.ng` | Arrived **15:05:01**, 1 second after the send |
| `CRON_SECRET` authenticates the worker | Queried `net._http_response` after the redeploy that changed its type | **`200`** at 15:07, 15:08 and 15:09 — not `401` |
| `DATABASE_URL` survived its type change | `GET /api/health` after the same redeploy | `database: ok`, driver `postgres`, pooler host resolved |
| Mail transport is configured | `GET /api/health` | `mail: "resend"` |
| Push keys are configured | `GET /api/health` | `push: "configured"` |

The test row was deleted afterwards, so the reminders table is empty again. The
delivered email stays in the inbox — that is the evidence.

The lesson is worth keeping next to rule 3 in §6: **a masked value is not a
missing value.** Reading `""` from a sensitive variable and concluding the secret
is absent produced a homework item for the owner that did not exist.

---

## 6. How to run this audit again

```bash
# the app: types, lint, formatting, 198 unit tests, schema, design tokens
cd apps/mobile && npm run check

# the app as deployed: build, shape, offline behaviour
npm run build:web && npm run check:web && npm run test:web

# the server: 56 tests, including the worker's concurrency claim
cd apps/cloud && npm run check

# what is actually live
curl -s https://api.mtd.name.ng/api/health
```

Then walk the app with the network switched off, with notifications denied, with
a signed-in cookie expired, and with the service worker mid-update. Those four
states are where the next gap is.

---

## 7. The rule this pass added to the review checklist

**Read the copy against the code.** Four of the six fixes in §3 were not missing
features — the code ran, the screens rendered, nothing threw. They were places
where a sentence said something the code did not do: "every reminder was
deleted", "delete all dates" that could not delete, "for testing this build" in a
shipped product. A test suite catches a broken function; only reading the label
next to it catches a broken promise.
