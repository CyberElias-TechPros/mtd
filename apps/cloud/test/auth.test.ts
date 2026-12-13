import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';
import { bodyOf, freshDb, get, post, bearer } from './helpers.ts';
import { POST as requestLink } from '../app/api/auth/request/route.ts';
import { POST as verifyLink } from '../app/api/auth/verify/route.ts';
import { GET as sessionInfo, DELETE as signOut } from '../app/api/auth/session/route.ts';
import { GET as callback } from '../app/api/auth/callback/route.ts';
import { getDb } from '../src/lib/db.ts';

describe('sign-in', () => {
  before(async () => {
    await freshDb();
  });
  beforeEach(async () => {
    await freshDb();
  });

  it('emails a link and creates no account until the link is used', async () => {
    const asked = await requestLink(post('/api/auth/request', { email: 'Mum@Example.com ' }));
    assert.equal(asked.status, 200);
    const db = getDb();
    const accounts = await db.all('SELECT * FROM accounts');
    assert.equal(accounts.length, 0, 'asking for a link must not create an account');

    const link = await db.get<{ token_hash: string; email: string }>('SELECT token_hash, email FROM magic_links');
    assert.equal(link?.email, 'mum@example.com', 'the address is normalised');
  });

  it('never reveals whether an address already has an account', async () => {
    await signInExisting('known@example.com');
    const known = await requestLink(post('/api/auth/request', { email: 'known@example.com' }));
    const stranger = await requestLink(post('/api/auth/request', { email: 'stranger@example.com' }));
    assert.equal(known.status, stranger.status);
    assert.deepEqual(await bodyOf(known), await bodyOf(stranger));
  });

  it('turns a link into a session exactly once', async () => {
    const { token } = await linkFor('one@example.com');
    const first = await verifyLink(post('/api/auth/verify', { token }));
    assert.equal(first.status, 200);
    const session = await bodyOf<{ token: string; account: { email: string; owner: boolean } }>(first);
    assert.equal(session.account.email, 'one@example.com');
    assert.equal(session.account.owner, false);
    assert.ok(session.token.length > 20);
    assert.match(first.headers.get('set-cookie') ?? '', /HttpOnly/);

    const second = await verifyLink(post('/api/auth/verify', { token }));
    assert.equal(second.status, 400, 'a link is one use');
  });

  it('refuses an expired link', async () => {
    const { token, id } = await linkFor('late@example.com');
    await getDb().run('UPDATE magic_links SET expires_at = ? WHERE id = ?', [new Date(Date.now() - 1000).toISOString(), id]);
    const response = await verifyLink(post('/api/auth/verify', { token }));
    assert.equal(response.status, 400);
  });

  it('reports the session by bearer token and by cookie, then revokes it', async () => {
    const { token } = await linkFor('two@example.com');
    const verified = await verifyLink(post('/api/auth/verify', { token }));
    const session = await bodyOf<{ token: string }>(verified);

    const byBearer = await sessionInfo(get('/api/auth/session', bearer(session.token)));
    assert.equal((await bodyOf<{ signedIn: boolean }>(byBearer)).signedIn, true);

    const byCookie = await sessionInfo(get('/api/auth/session', { cookie: `mtd_session=${session.token}` }));
    assert.equal((await bodyOf<{ signedIn: boolean }>(byCookie)).signedIn, true);

    const out = await signOut(new Request('http://localhost/api/auth/session', { method: 'DELETE', headers: bearer(session.token) }));
    assert.equal(out.status, 200);

    const after = await sessionInfo(get('/api/auth/session', bearer(session.token)));
    assert.equal((await bodyOf<{ signedIn: boolean }>(after)).signedIn, false);
  });

  it('redirects an emailed click to the app and refuses to be an open redirect', async () => {
    const { token } = await linkFor('three@example.com');
    const response = await callback(new Request(`http://localhost/api/auth/callback?token=${token}&next=//evil.example`));
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), 'https://mtd.name.ng/');
  });

  it('sends the person back to the screen they asked from', async () => {
    // The positive half of the redirect rule. Only the hostile case was tested,
    // so `next` could have been ignored entirely and every sign-in ended on Home.
    const { token } = await linkFor('back@example.com');
    const response = await callback(new Request(`http://localhost/api/auth/callback?token=${token}&next=/settings`));
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), 'https://mtd.name.ng/settings');
  });

  it('accepts a next address without letting it break the link', async () => {
    const asked = await requestLink(
      post('/api/auth/request', { email: 'next@example.com', next: '//evil.example/settings' }),
    );
    assert.equal(asked.status, 200);
    const rows = await getDb().all('SELECT id FROM magic_links');
    assert.equal(rows.length, 1, 'one link, whatever the caller asked to be sent back to');
  });

  it('rate-limits a flood of links for one address', async () => {
    for (let index = 0; index < 5; index += 1) {
      const response = await requestLink(post('/api/auth/request', { email: 'flood@example.com' }));
      assert.equal(response.status, 200);
    }
    const blocked = await requestLink(post('/api/auth/request', { email: 'flood@example.com' }));
    assert.equal(blocked.status, 429);
  });
});

/** Inserts an account directly, for the enumeration test. */
async function signInExisting(email: string) {
  await getDb().run('INSERT INTO accounts (id, email, is_owner, created_at) VALUES (?, ?, 0, ?)', [
    'acct_' + email,
    email,
    new Date().toISOString(),
  ]);
}

/** Asks for a link and returns the raw token the email would have carried. */
async function linkFor(email: string): Promise<{ token: string; id: string }> {
  const { randomToken, sha256 } = await import('../src/lib/tokens.ts');
  const token = randomToken(32);
  const id = randomToken(8);
  await getDb().run(
    'INSERT INTO magic_links (id, email, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, email, sha256(token), new Date(Date.now() + 60_000).toISOString(), new Date().toISOString()],
  );
  return { token, id };
}
