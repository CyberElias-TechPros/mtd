/**
 * A local server that behaves like Vercel's hosting, so the deployment can be
 * reviewed before it goes out.
 *
 * It exists because the things a static site gets wrong are the things you
 * cannot see in a file browser. `/privacy` is not `/privacy.html`; a deep link
 * into the app is not a file at all; and the Content-Security-Policy that will
 * be enforced on the real domain is invisible locally. This reproduces all
 * three, so a broken link is caught here rather than by a store reviewer.
 *
 *   node site/scripts/serve.mjs [port] [dir]
 *
 * With no `dir` it serves `site/` — the pages on their own, as the old
 * deployment did. Point it at `apps/mobile/dist` to serve what actually ships:
 * the app at `/`, the pages beside it, both under the deployment's own policy.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const defaultRoot = join(here, '..');
const port = Number(process.argv[2] ?? 4173);
const root = resolvePath(process.argv[3] ?? defaultRoot);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

// These are the deployed policies *minus* the frame restrictions. Vercel sends
// `frame-ancestors 'none'` and `X-Frame-Options: DENY`, and should; a local
// preview is embedded in a frame by the editor that shows it, so sending those
// here would produce a blank rectangle rather than a website.
//
// The app is a React Native Web bundle: one external script, but inline style
// attributes are how it draws, so `style-src` has to allow them. Its `script-src`
// stays self-only; only the six public information pages get AdSense origins.
const ADS_PAGE = /(?:^|[/\\])(about|dates|delete-account|privacy|support|terms)(?:\.html)?$/;
const PAGE_CSP = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";
const ADS_PAGE_CSP = "default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.googletagservices.com https://*.googletagmanager.com https://*.google.com https://*.googleadservices.com; style-src 'self' 'unsafe-inline' https://*.google.com; img-src 'self' data: https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleusercontent.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com; frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com; media-src 'self' https://*.googlevideo.com; base-uri 'none'; form-action 'none'";
// `connect-src` names the API and nothing else: the app may talk to the optional
// server, and no other origin can be reached even if something injected a fetch.
const APP_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://api.mtd.name.ng; base-uri 'none'; form-action 'none'";

const exists = async (path) => {
  try {
    return await stat(path);
  } catch {
    return null;
  }
};

const isApp = Boolean(await exists(join(root, '_expo')));

async function resolve(pathname) {
  // No traversal: normalise, then refuse anything that escaped the root.
  const clean = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const target = join(root, clean);

  const info = await exists(target);
  if (info?.isDirectory()) {
    const index = join(target, 'index.html');
    if (await exists(index)) return { file: index, status: 200 };
  } else if (info) {
    return { file: target, status: 200 };
  }

  // cleanUrls: /privacy -> privacy.html
  if (extname(target) === '') {
    const html = `${target}.html`;
    if (await exists(html)) return { file: html, status: 200 };
  }

  // A deep link into the app (/calendar) is not a file: the shell loads and the
  // app routes itself. This is the rewrite in vercel.json, reproduced.
  if (isApp) {
    const shell = join(root, 'index.html');
    if (await exists(shell)) return { file: shell, status: 200 };
  }

  const notFound = join(root, '404.html');
  if (await exists(notFound)) return { file: notFound, status: 404 };
  return { file: null, status: 404 };
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  const { file, status } = await resolve(decodeURIComponent(url.pathname));

  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found.');
    return;
  }

  try {
    const body = await readFile(file);
    const immutable = /[\\/](_expo|assets)[\\/]/.test(file);
    response.writeHead(status, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-store',
      'Content-Security-Policy': isApp
        ? ADS_PAGE.test(file)
          ? ADS_PAGE_CSP
          : APP_CSP
        : ADS_PAGE.test(file)
          ? ADS_PAGE_CSP
          : PAGE_CSP,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    });
    response.end(body);
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain' });
    response.end('Could not read that file.');
  }
});

server.listen(port, '0.0.0.0', () => {
  const what = isApp ? 'the deployment — app at /, pages beside it' : 'the pages on their own';
  console.log(`mtd.name.ng (local) → http://localhost:${port} — ${what}`);
});
