/**
 * A local server that behaves like Vercel's static hosting, so the pages can be
 * reviewed before they are deployed.
 *
 * It exists because the one thing a static site gets wrong is the thing you
 * cannot see in a file browser: `/privacy` is not `/privacy.html`. Vercel's
 * `cleanUrls` maps the first to the second, and this does the same, so a broken
 * link is caught here rather than by a store reviewer.
 *
 *   node site/scripts/serve.mjs [port]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] ?? 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

async function resolve(pathname) {
  // No traversal: normalise, then refuse anything that escaped the root.
  const clean = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const target = join(root, clean);

  try {
    const info = await stat(target);
    if (info.isDirectory()) return { file: join(target, 'index.html'), status: 200 };
    return { file: target, status: 200 };
  } catch {
    // cleanUrls: /privacy -> privacy.html
    if (extname(target) === '') {
      try {
        const html = `${target}.html`;
        await stat(html);
        return { file: html, status: 200 };
      } catch {
        /* fall through to 404 */
      }
    }
    return { file: join(root, '404.html'), status: 404 };
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  const { file, status } = await resolve(decodeURIComponent(url.pathname));

  try {
    const body = await readFile(file);
    response.writeHead(status, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      // The same header Vercel sends. Inline styles and scripts are refused here
      // too, so a page that works locally will work once deployed.
      'Content-Security-Policy':
        "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    response.end(body);
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain' });
    response.end('Could not read that file.');
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`mtd.name.ng (local) → http://localhost:${port}`);
});
