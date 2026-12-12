# mtd.name.ng

The public web presence: four pages, one stylesheet, no build step, no
dependencies, no JavaScript.

| Page | Route | Why it exists |
| --- | --- | --- |
| `index.html` | `/` | What the app is, and what it refuses to do |
| `privacy.html` | `/privacy` | The privacy policy — the URL both app stores require |
| `support.html` | `/support` | Reminders that did not arrive, moving phones, deleting everything |
| `terms.html` | `/terms` | The agreement, in sentences |
| `404.html` | any miss | Says so, and offers the three useful routes |

Deliberately static. A privacy policy that needs a framework, a CMS or a
JavaScript bundle to render is a policy that can break at the moment someone
tries to read it — and store reviewers do try.

## The claim, and the header that enforces it

These pages load one stylesheet and three images, from this domain, and nothing
else. No web font, no CDN, no analytics, no cookie, no script. `vercel.json`
sends:

```
Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self';
  base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

`default-src 'none'` means any request the policy did not name is refused by the
browser. That is why every page here has to avoid inline `style` attributes and
inline event handlers — the checker fails the build if one appears.

## Check it before deploying

```bash
node site/scripts/check.mjs
```

Verifies, with no dependencies:

- every page has a title, a description, a canonical URL on `mtd.name.ng`, a
  viewport meta, and the skip link's `#main`;
- no page contains a `<script>`, an inline handler, or an inline style (all three
  would be blocked by the CSP — a page that ships a dead script is a page that
  lies about itself);
- every internal link and image resolves to a file;
- **the policy headings here match `apps/mobile/src/content/legal.ts` and
  `PRIVACY.md`** — one document, three places, no drift;
- the CSP in `vercel.json` still starts from `default-src 'none'`;
- the sitemap lists all four indexable routes;
- `app.json` still declares no data collection to Apple.

CI runs it on every push.

## Deploy to Vercel

(This is the website only. The app itself is built with EAS and published to
Google Play — `docs/08-launch.md` §0b has the three-way distinction, including
the optional web preview of the app as a second Vercel project.)

One project, root directory `site`, **no build command**, framework preset
"Other". Nothing to compile; Vercel serves the files.

From the CLI:

```bash
vercel deploy site --prod
```

From the dashboard: *Add New → Project → import the repository → Root Directory:
`site` → Framework Preset: Other → Build Command: (empty) → Output Directory:
`site` → Deploy.*

`cleanUrls: true` in `vercel.json` is what makes `/privacy` work instead of
`/privacy.html`, which is the URL the store listing and the app both use.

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

## After the first deploy, check three things

```bash
curl -sI https://mtd.name.ng/privacy | grep -i content-security-policy
curl -s  https://mtd.name.ng/privacy | grep -c '<script'      # must be 0
curl -sI https://mtd.name.ng/ | head -1                        # 200, no redirect
```

Then open it on a phone, on mobile data, signed out — that is what a store
reviewer does.

## Adding a page

1. Copy an existing page; keep the masthead and footer identical.
2. Give it a `<title>`, a `description`, and a canonical URL on `mtd.name.ng`.
3. Add it to the nav in every other page, to `sitemap.xml`, and to the routes in
   `scripts/check.mjs` if it needs special handling.
4. Run the checker.

## App links (not configured yet — on purpose)

`https://mtd.name.ng/privacy` currently opens in the browser, which is correct
for a policy page. Turning the domain into an app-link domain would let a future
"share a date" link open the app instead, and it needs two files that cannot be
generated ahead of time:

- `/.well-known/assetlinks.json` — needs the **SHA-256 fingerprint of the signing
  certificate**, which exists only after the first EAS build
  (`eas credentials` prints it).
- `/.well-known/apple-app-site-association` — needs the **Apple Team ID**.

`docs/08-launch.md` §2 has the exact JSON and the two lines to add to `app.json`
when both exist. Shipping them half-filled would make the domain ambiguous
between browser and app, which is worse than not having it.
