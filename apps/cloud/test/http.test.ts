import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bodyOf, freshDb, get, post } from './helpers.ts';
import { HttpError, clientIp, json, rateLimit, readJson, resetRateLimits, route } from '../src/lib/http.ts';
import { cookiesAllowedOrigin } from '../src/lib/origins.ts';
import { GET as session } from '../app/api/auth/session/route.ts';

describe('responses', () => {
  beforeEach(async () => {
    await freshDb();
  });

  it('echoes only origins on the allow-list', async () => {
    process.env.ALLOWED_ORIGINS = 'https://mtd.name.ng';
    assert.equal(cookiesAllowedOrigin('https://mtd.name.ng'), 'https://mtd.name.ng');
    assert.equal(cookiesAllowedOrigin('https://evil.example'), null);
    assert.equal(cookiesAllowedOrigin(null), null);

    const allowed = await session(get('/api/auth/session', { origin: 'https://mtd.name.ng' }));
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://mtd.name.ng');
    assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');

    const refused = await session(get('/api/auth/session', { origin: 'https://evil.example' }));
    assert.equal(refused.headers.get('access-control-allow-origin'), null);
  });

  it('never sets a no-store response to cache, and never leaks a stack', async () => {
    const response = await route(new Request('http://localhost/x'), async () => {
      throw new Error('secret internal detail');
    });
    assert.equal(response.status, 500);
    const body = await bodyOf<{ error: string }>(response);
    assert.doesNotMatch(body.error, /secret internal detail/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });

  it('maps an HttpError to its own status and message', async () => {
    const response = await route(new Request('http://localhost/x'), async () => {
      throw new HttpError(418, 'teapot', 'teapot');
    });
    assert.equal(response.status, 418);
    assert.equal((await bodyOf<{ code: string }>(response)).code, 'teapot');
  });

  it('refuses a body that is not JSON, and one that is empty', async () => {
    const notJson = new Request('http://localhost/x', { method: 'POST', body: 'nope' });
    await assert.rejects(() => readJson(notJson), /not JSON/);
    const empty = new Request('http://localhost/x', { method: 'POST', body: '' });
    await assert.rejects(() => readJson(empty), /required/);
  });

  it('keys rate limits on the address the edge vouches for, not one the caller picked', () => {
    const withChain = new Request('http://localhost/x', {
      headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1, 10.0.0.2' },
    });
    assert.equal(clientIp(withChain), '203.0.113.7');

    // A caller cannot pick the bucket by claiming a different hop.
    const appended = new Request('http://localhost/x', {
      headers: { 'x-forwarded-for': '198.51.100.9, 203.0.113.7' },
    });
    assert.equal(clientIp(appended), '198.51.100.9');

    assert.equal(clientIp(new Request('http://localhost/x', { headers: { 'x-real-ip': '203.0.113.9' } })), '203.0.113.9');
    assert.equal(clientIp(new Request('http://localhost/x')), 'unknown');

    // `cf-connecting-ip` is not consulted: behind a proxy it is the only way to
    // see a visitor, but the origin is also reachable directly, so anyone could
    // send it. If this assertion ever changes, read the comment in http.ts.
    const cloudflare = new Request('http://localhost/x', {
      headers: { 'cf-connecting-ip': '198.51.100.200', 'x-forwarded-for': '203.0.113.7' },
    });
    assert.equal(clientIp(cloudflare), '203.0.113.7');
  });

  it('counts requests in a fixed window', () => {
    resetRateLimits();
    rateLimit('thing', 2, 1000);
    rateLimit('thing', 2, 1000);
    assert.throws(() => rateLimit('thing', 2, 1000), /Too many/);
  });

  it('sets a JSON content type and no-store on every response', () => {
    const response = json({ ok: true }, { request: get('/x') });
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });

  it('answers a preflight with the methods it accepts', async () => {
    const { OPTIONS } = await import('../app/api/vault/route.ts');
    const response = OPTIONS(get('/api/vault', { origin: 'https://mtd.name.ng' }));
    assert.equal(response.status, 204);
    assert.match(response.headers.get('access-control-allow-methods') ?? '', /PUT/);
  });

  it('reports a health check without saying anything private', async () => {
    const { GET: health } = await import('../app/api/health/route.ts');
    const response = await health(get('/api/health'));
    const body = await bodyOf<Record<string, unknown>>(response);
    assert.equal(body.ok, true);
    assert.equal((body.database as { driver: string }).driver, 'sqlite');
    assert.equal(body.mail, 'log');
    assert.doesNotMatch(JSON.stringify(body), /SECRET|PRIVATE|resend_/i);
  });
});
