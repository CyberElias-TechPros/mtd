import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bearer, bodyOf, freshDb, get, post, signIn } from './helpers.ts';
import { GET as listReviews, POST as setReview } from '../app/api/admin/reviews/route.ts';
import { POST as uploadCatalogue } from '../app/api/admin/catalogue/route.ts';
import { normaliseRecords } from '../src/lib/reviews.ts';
import { getDb } from '../src/lib/db.ts';

async function owner() {
  const account = await signIn('owner@example.com');
  await getDb().run('UPDATE accounts SET is_owner = 1 WHERE id = ?', [account.accountId]);
  return account;
}

describe('the review console', () => {
  beforeEach(async () => {
    await freshDb();
  });

  it('is closed to everyone who is not the owner', async () => {
    const stranger = await signIn('stranger@example.com');
    const response = await listReviews(get('/api/admin/reviews', bearer(stranger.token)));
    assert.equal(response.status, 403);
    const anonymous = await listReviews(get('/api/admin/reviews'));
    assert.equal(anonymous.status, 401);
  });

  it('uploads a catalogue idempotently and keeps a review already recorded', async () => {
    const { token } = await owner();
    const records = [
      { id: 'ng-independence', name: 'Independence Day', country: 'NG', sourceUrl: 'https://example.gov', reviewDueAt: '2026-10-01' },
      { id: 'ke-mashujaa', name: 'Mashujaa Day', country: 'KE', reviewDueAt: '2026-10-20' },
    ];
    const first = await uploadCatalogue(post('/api/admin/catalogue', { records }, bearer(token)));
    assert.equal((await bodyOf<{ records: number }>(first)).records, 2);

    await setReview(post('/api/admin/reviews', { recordId: 'ng-independence', status: 'approved', note: 'checked' }, bearer(token)));

    const again = await uploadCatalogue(post('/api/admin/catalogue', { records }, bearer(token)));
    assert.equal(again.status, 200);
    const row = await getDb().get<{ status: string; note: string }>(
      'SELECT status, note FROM catalogue_reviews WHERE record_id = ?',
      ['ng-independence'],
    );
    assert.equal(row?.status, 'approved', 'a re-upload does not undo a review');
    assert.equal(row?.note, 'checked');
  });

  it('orders the queue by the deadline that falls first', async () => {
    const { token } = await owner();
    await uploadCatalogue(
      post(
        '/api/admin/catalogue',
        {
          records: [
            { id: 'late', name: 'Late', reviewDueAt: '2026-12-31' },
            { id: 'early', name: 'Early', reviewDueAt: '2026-01-05' },
          ],
        },
        bearer(token),
      ),
    );
    const response = await listReviews(get('/api/admin/reviews?status=pending', bearer(token)));
    const body = await bodyOf<{ reviews: Array<{ record_id: string }>; counts: Array<{ status: string; count: number }> }>(response);
    assert.deepEqual(body.reviews.map((row) => row.record_id), ['early', 'late']);
    assert.equal(body.counts.find((row) => row.status === 'pending')?.count, 2);
  });

  it('writes who reviewed what, and when', async () => {
    const { token, accountId } = await owner();
    await uploadCatalogue(post('/api/admin/catalogue', { records: [{ id: 'x', name: 'X' }] }, bearer(token)));
    await setReview(post('/api/admin/reviews', { recordId: 'x', status: 'changes' }, bearer(token)));
    const audit = await getDb().all<{ action: string; target: string; detail: string }>(
      'SELECT action, target, detail FROM audit_log WHERE account_id = ? ORDER BY created_at',
      [accountId],
    );
    assert.ok(audit.some((row) => row.action === 'review.set' && row.target === 'x' && row.detail === 'changes'));
  });

  it('rejects a catalogue with a record that has no id', () => {
    assert.throws(() => normaliseRecords([{ name: 'nameless' }]), /no id/);
    assert.throws(() => normaliseRecords('nope'), /array/);
  });
});
