import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT_TTL_DAYS, cacheAgeDays, cacheIsStale, describeAge } from './content.ts';

const now = new Date('2026-12-10T09:00:00.000Z');

test('age is measured in days, from a real instant', () => {
  assert.equal(cacheAgeDays('2026-12-03T09:00:00.000Z', now), 7);
  assert.equal(cacheAgeDays(null, now), null);
  assert.equal(cacheAgeDays('not a date', now), null);
});

test('staleness is the TTL boundary, not a vibe', () => {
  const fresh = new Date(now.getTime() - (CONTENT_TTL_DAYS - 1) * 86_400_000).toISOString();
  const old = new Date(now.getTime() - (CONTENT_TTL_DAYS + 1) * 86_400_000).toISOString();

  assert.equal(cacheIsStale(fresh, now), false);
  assert.equal(cacheIsStale(old, now), true);
  assert.equal(cacheIsStale(null, now), true, 'no cache is stale by definition');
});

test('the banner copy rounds down and stays readable', () => {
  assert.match(describeAge(new Date(now.getTime() - 3 * 3_600_000).toISOString(), now), /from 3 hours ago/);
  assert.match(describeAge(new Date(now.getTime() - 30 * 3_600_000).toISOString(), now), /from 1 day ago/);
  assert.match(describeAge(new Date(now.getTime() - 9 * 86_400_000).toISOString(), now), /from 9 days ago/);
  assert.match(
    describeAge(new Date(now.getTime() - 75 * 86_400_000).toISOString(), now),
    /from 2 months ago/,
  );
  assert.match(describeAge(null, now), /bundled/);
});
