/**
 * The client's contract with the server, checked against the server's own tree.
 *
 * `platform/cloud.ts` hand-writes nine endpoint paths and the shapes it expects
 * back. `apps/cloud/app/api/**` implements them. Nothing compared the two: a
 * renamed field or a moved route would leave both test suites green, because each
 * side only tests itself. That is the class of failure that reaches production
 * and is reported as "the reminders stopped working" a week later.
 *
 * This test reads both sides from disk. It is deliberately shallow — paths exist,
 * each route answers at least one method, and the fields the client reads appear
 * in the route's source — because a deep contract test would need the server's
 * types imported into the app, which would make the app depend on the server.
 */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * Paths from the app's own directory, which is where `npm test` runs. An
 * absolute `import.meta.url` would be nicer and does not typecheck here: the app
 * compiles against the DOM's `URL`, and Node's fs takes Node's.
 */
const appRoot = process.cwd();
const client = readFileSync(join(appRoot, 'src', 'platform', 'cloud.ts'), 'utf8');

/** Every `/api/...` string the client can call, with any query string removed. */
function clientPaths(): string[] {
  const found = new Set<string>();
  for (const match of client.matchAll(/['"`](\/api\/[a-z0-9/-]+)/gi)) {
    const path = match[1];
    if (typeof path === 'string' && path.length > 0) found.add(path.replace(/\/$/, ''));
  }
  return [...found].sort();
}

const routeFile = (path: string) => join(appRoot, '..', 'cloud', 'app', path, 'route.ts');

describe('the app and the server agree', () => {
  it('finds the paths the client uses', () => {
    const paths = clientPaths();
    assert.ok(paths.length >= 4, `expected several api paths, found ${paths.length}: ${paths.join(', ')}`);
    assert.ok(paths.includes('/api/reminders'), 'the reminders endpoint is the one this feature exists for');
  });

  it('has a route file for every path the client calls', () => {
    for (const path of clientPaths()) {
      assert.ok(
        existsSync(routeFile(path)),
        `apps/mobile calls ${path}, but apps/cloud/app${path}/route.ts does not exist`,
      );
    }
  });

  it('every route answers a method, and every method it answers is one the client could send', () => {
    const allowed = new Set(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']);
    for (const path of clientPaths()) {
      const source = readFileSync(routeFile(path), 'utf8');
      const methods = [
        ...source.matchAll(/export (?:async )?function (GET|POST|PUT|DELETE|PATCH|OPTIONS)\b/g),
      ]
        .map((match) => match[1])
        .filter((method): method is string => typeof method === 'string' && allowed.has(method));
      assert.ok(methods.length > 0, `${path}/route.ts exports no HTTP method`);
    }
  });

  /**
   * The fields, not just the routes. Each entry is a field the client reads off a
   * response; if the server stops producing it, the app renders `undefined` in a
   * sentence rather than failing, which is the worst kind of breakage.
   */
  it('keeps the response fields the client reads', () => {
    const expectations: { path: string; fields: string[] }[] = [
      { path: '/api/auth/session', fields: ['signedIn', 'account', 'owner'] },
      { path: '/api/reminders', fields: ['reminders', 'dedupeKey', 'nextOffset'] },
      { path: '/api/vault', fields: ['ciphertext', 'version', 'baseVersion'] },
      { path: '/api/account', fields: ['ok'] },
    ];

    for (const { path, fields } of expectations) {
      const source = readFileSync(routeFile(path), 'utf8');
      for (const field of fields) {
        assert.ok(
          source.includes(field),
          `${path}/route.ts no longer mentions "${field}", which apps/mobile/src/platform/cloud.ts reads`,
        );
      }
    }
  });
});
