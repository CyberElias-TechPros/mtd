# mtd.name.ng

The publisher of this domain is two things in one deployment: **the app at `/`**,
and **these pages beside it**. There is no separate website project and no build
for the pages — `apps/mobile/scripts/build-web.mjs` exports the app, copies the
files in this directory next to it, and dresses the shell. One build, one
project, one domain.

| Page | Route | Why it exists |
| --- | --- | --- |
| *(the app)* | `/` | The product, in a browser — same screens as the phone |
| `about.html` | `/about` | What it is, what it refuses to do, and what the browser build cannot |
| `privacy.html` | `/privacy` | The privacy policy — the URL both app stores require |
| `support.html` | `/support` | Reminders that did not arrive, moving phones, deleting everything |
| `terms.html` | `/terms` | The agreement, in sentences |
| `404.html` | `/404` | Says so, and offers the way back |
| `manifest.webmanifest` | `/manifest.webmanifest` | The installable app: name, icons, standalone |
| `og.png` | `/og.png` | 1200×630, the card a pasted link becomes |
| `icon-192.png`, `icon-512.png` | — | What the manifest installs; `design/brand/web.mjs` renders them |

The app's shell, its bundle and every file above are cached by `sw.js`, which the
build generates from the output itself. The second visit works with the network
off.

Deliberately static. A privacy policy that needs a framework, a CMS or a
JavaScript bundle to render is a policy that can break at the moment someone
tries to read it — and store reviewers do try. The app next door can fail to
load; these pages cannot.

## The claim, and the header that enforces it

These pages load one stylesheet and three images, from this domain, and nothing
else. No web font, no CDN, no analytics, no cookie, no script. What they are
served under is declared in `apps/mobile/vercel.json`, and the one concession in
it belongs to the app, not to them:

```
Content-Security-Policy: default-src 'self'; script-src 'self';
  style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:
```

`script-src 'self'` means no inline script can run anywhere on the domain, on any
route. `style-src 'unsafe-inline'` is there because React Native Web draws with
inline style attributes — the app cannot paint without it. The pages never use
one, which is why the checker fails the build if an inline `style` attribute or
event handler appears in any of these files: the policy would silently drop it,
and a page that ships a dead handler is a page that lies about itself.

## Check it before deploying

```bash
node site/scripts/check.mjs
```

Verifies, with no dependencies:

- `/` is not one of these files — the app owns the root, and a brochure
  `index.html` quietly taking it back is the exact failure this guard exists for;
- every page has a title, a description, a canonical URL on `mtd.name.ng`, a
  viewport meta, and the skip link's `#main`;
- no page contains a `<script>`, an inline handler, or an inline style;
- every internal link and image resolves — to a file here, or to the app at `/`;
- **the policy headings here match `apps/mobile/src/content/legal.ts` and
  `PRIVACY.md`** — one document, three places, no drift;
- the deployment's CSP still keeps scripts same-origin, keeps `frame-ancestors`,
  and ships the headers that stop MIME sniffing and referrer leakage;
- the sitemap lists all five routes;
- `app.json` still declares no data collection to Apple.

CI runs it on every push.

## Preview the real thing

```bash
node site/scripts/serve.mjs 4173 apps/mobile/dist   # after `npm run build:web`
```

That is the deployment as it will be: the app at `/`, the pages at their routes,
unknown paths falling through to the app, and the same headers applied locally
that Vercel will send. With no directory argument it serves these pages alone,
which is faster when only the copy changed.

## Deploy

One Vercel project, root directory `apps/mobile`, framework preset **Other**, build
`node scripts/build-web.mjs`, output `dist`, install `npm ci`, Node 22.x.
`docs/08-launch.md` §0b has the table and the two details that will bite if they
are changed — the rewrite and the preset.

```bash
vercel deploy --prod            # from apps/mobile
```

### DNS

The domain is **`mtd.name.ng`**, a subdomain of `name.ng`.

| Record | Name | Value |
| --- | --- | --- |
| `A` | `mtd` | `76.76.21.21` |
| `CNAME` | `www.mtd` | `cname.vercel-dns.com` |

Vercel shows the exact values in *Project → Settings → Domains*; use those if
they differ. Add the domain there first, then create the records where `name.ng`
is managed. Propagation is usually minutes for a subdomain.

Once DNS resolves, force HTTPS-only and set `mtd.name.ng` as the primary domain
so `www` redirects to it.

## After the first deploy, check five things

```bash
curl -sI https://mtd.name.ng/privacy | grep -i content-security-policy
curl -s  https://mtd.name.ng/privacy | grep -c '<script'      # must be 0
curl -sI https://mtd.name.ng/ | head -1                        # 200, no redirect
curl -s  https://mtd.name.ng/ | grep -o 'index-[a-f0-9]*\.js'  # the app bundle
curl -s  https://mtd.name.ng/calendar | grep -c 'index-'       # a deep link is the shell
```

Then open it on a phone, on mobile data, signed out — that is what a store
reviewer does — and add a date in the browser, export it, and restore it in the
app. That round trip is the only "sync" that exists, so it is the one worth
proving.

Finally: load the site once, switch the phone to aeroplane mode, and open
`/calendar` again. It should open. That is the service worker, and
`npm run test:web` is the version of the same check that runs in CI.

## Adding a page

1. Copy an existing page; keep the masthead and footer identical.
2. Give it a `<title>`, a `description`, and a canonical URL on `mtd.name.ng`.
3. Put a link to `/` in its nav — a visitor should never be stranded in the
   paperwork.
4. Add it to the nav in every other page, to `sitemap.xml`, and to the exclusion
   list in `apps/mobile/vercel.json`'s rewrite if the path could collide.
5. Run the checker.

## App links (not configured yet — on purpose)

`https://mtd.name.ng/privacy` currently opens in the browser, which is correct
for a policy page, and `https://mtd.name.ng/` is the app *in the browser*. Turning
the domain into an app-link domain would let a shared link open the installed app
instead, and it needs two files that cannot be generated ahead of time:

- `/.well-known/assetlinks.json` — needs the **SHA-256 fingerprint of the signing
  certificate**, which exists only after the first EAS build
  (`eas credentials` prints it).
- `/.well-known/apple-app-site-association` — needs the **Apple Team ID**.

`docs/08-launch.md` §2 has the exact JSON and the two lines to add to `app.json`
when both exist. Shipping them half-filled would make the domain ambiguous
between browser and app, which is worse than not having it.
