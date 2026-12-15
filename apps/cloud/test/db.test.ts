/**
 * The two string-shaped things between `DATABASE_URL` and a connection.
 *
 * Neither is interesting on its own; both have already cost an outage. The
 * candidate splitter exists because Supabase routes a project through one of
 * several pooler hosts, and the `sslmode` stripper exists because pg lets a URL
 * override the TLS configuration in the code — which fails as
 * `SELF_SIGNED_CERT_IN_CHAIN` on a deployment that looks perfectly configured.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { postgresCandidates, withoutSslMode } from '../src/lib/db.ts';

const one = 'postgresql://postgres.ref:pw@aws-0-eu-west-2.pooler.supabase.com:6543/postgres?sslmode=require';
const two = 'postgresql://postgres.ref:pw@aws-1-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require';

describe('DATABASE_URL', () => {
  it('splits a comma-separated list into candidates and ignores junk', () => {
    const candidates = postgresCandidates(`${one}, ${two}`);
    assert.equal(candidates.length, 2);
    assert.match(candidates[0] ?? '', /aws-0-/);
    assert.match(candidates[1] ?? '', /aws-1-/);

    assert.deepEqual(postgresCandidates('mysql://nope'), []);
    assert.deepEqual(postgresCandidates(undefined), []);
    assert.deepEqual(postgresCandidates(''), []);
  });

  it('drops sslmode so the code owns the TLS settings', () => {
    const stripped = withoutSslMode(one);
    assert.doesNotMatch(stripped, /sslmode/);
    // Everything a connection needs survives: host, port, user, database.
    const parsed = new URL(stripped);
    assert.equal(parsed.hostname, 'aws-0-eu-west-2.pooler.supabase.com');
    assert.equal(parsed.port, '6543');
    assert.equal(parsed.pathname, '/postgres');
    assert.equal(parsed.username, 'postgres.ref');
  });

  it('leaves a URL with nothing to strip exactly as it was', () => {
    const plain = 'postgresql://postgres.ref:pw@db.example.com:5432/postgres';
    assert.equal(withoutSslMode(plain), plain);
  });

  it('returns something unparseable untouched rather than throwing at connect time', () => {
    assert.equal(withoutSslMode('not a url at all'), 'not a url at all');
  });
});
