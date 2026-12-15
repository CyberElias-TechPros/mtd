import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bearer, bodyOf, del, freshDb, get, post, signIn } from './helpers.ts';
import { DELETE as cancel, GET as list, POST as create } from '../app/api/reminders/route.ts';
import { getDb } from '../src/lib/db.ts';

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

describe('reminders', () => {
  beforeEach(async () => {
    await freshDb();
  });

  it('stores a time and nothing else unless a label is given', async () => {
    const { token } = await signIn();
    const response = await create(post('/api/reminders', { channel: 'push', fireAt: inDays(3) }, bearer(token)));
    assert.equal(response.status, 201);
    const { reminder } = await bodyOf<{ reminder: { label: string | null; channel: string } }>(response);
    assert.equal(reminder.label, null);
    assert.equal(reminder.channel, 'push');

    const row = await getDb().get<Record<string, unknown>>('SELECT local_date FROM reminders LIMIT 1').catch(() => null);
    assert.equal(row, null, 'there is no column that could hold the date it is about');
  });

  it('refuses a time in the past, and one two years out', async () => {
    const { token } = await signIn();
    const past = await create(
      post('/api/reminders', { channel: 'push', fireAt: new Date(Date.now() - 60_000).toISOString() }, bearer(token)),
    );
    assert.equal(past.status, 400);
    const far = await create(post('/api/reminders', { channel: 'push', fireAt: inDays(800) }, bearer(token)));
    assert.equal(far.status, 400);
  });

  it('is idempotent for the same dedupe key', async () => {
    const { token } = await signIn();
    const first = await create(
      post('/api/reminders', { channel: 'push', fireAt: inDays(2), dedupeKey: 'personal:abc' }, bearer(token)),
    );
    const second = await create(
      post('/api/reminders', { channel: 'push', fireAt: inDays(2), dedupeKey: 'personal:abc' }, bearer(token)),
    );
    const a = await bodyOf<{ reminder: { id: string } }>(first);
    const b = await bodyOf<{ reminder: { id: string } }>(second);
    assert.equal(a.reminder.id, b.reminder.id);
    const count = await getDb().get<{ count: number }>('SELECT COUNT(*) AS count FROM reminders');
    assert.equal(Number(count?.count ?? 0), 1);
  });

  it('keeps the label short, because it is going into a notification', async () => {
    const { token } = await signIn();
    const long = await create(
      post('/api/reminders', { channel: 'email', fireAt: inDays(1), label: 'x'.repeat(121) }, bearer(token)),
    );
    assert.equal(long.status, 400);
  });

  it('lists only the account’s own reminders and cancels only those', async () => {
    const mine = await signIn('mine@example.com');
    const theirs = await signIn('theirs@example.com');
    const created = await create(post('/api/reminders', { channel: 'push', fireAt: inDays(1) }, bearer(mine.token)));
    const { reminder } = await bodyOf<{ reminder: { id: string } }>(created);

    const theirList = await list(get('/api/reminders', bearer(theirs.token)));
    const theirBody = await bodyOf<{ reminders: unknown[]; total: number }>(theirList);
    assert.deepEqual(theirBody.reminders, []);
    assert.equal(theirBody.total, 0);

    const theirCancel = await cancel(del('/api/reminders', { id: reminder.id }, bearer(theirs.token)));
    assert.equal(theirCancel.status, 404);

    const mineCancel = await cancel(del('/api/reminders', { id: reminder.id }, bearer(mine.token)));
    assert.equal(mineCancel.status, 200);
    const row = await getDb().get<{ status: string }>('SELECT status FROM reminders WHERE id = ?', [reminder.id]);
    assert.equal(row?.status, 'cancelled');
  });

  it('returns the client key, so a client can remove what no longer belongs', async () => {
    // Without this in the response the app cannot tell which server rows are its
    // own: deleting a birthday would leave its email scheduled for ever.
    const { token } = await signIn('keys@example.com');
    await create(
      post('/api/reminders', { channel: 'email', fireAt: inDays(3), label: 'Mum', dedupeKey: 'personal:abc:2027-03-12' }, bearer(token)),
    );
    const listed = await bodyOf<{ reminders: { dedupeKey: string | null }[] }>(
      await list(get('/api/reminders', bearer(token))),
    );
    assert.equal(listed.reminders[0]?.dedupeKey, 'personal:abc:2027-03-12');
  });

  it('stops retrying after three failures', async () => {
    const { token } = await signIn();
    const created = await create(post('/api/reminders', { channel: 'push', fireAt: inDays(1) }, bearer(token)));
    const { reminder } = await bodyOf<{ reminder: { id: string } }>(created);
    const { claimReminder, markFailed } = await import('../src/lib/reminders.ts');
    const db = getDb();
    // Each delivery is claimed first and reported second — markFailed records
    // the outcome of an attempt that has already been counted.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const row = await db.get<{ attempts: number }>('SELECT attempts FROM reminders WHERE id = ?', [reminder.id]);
      assert.equal(await claimReminder(db, { id: reminder.id, attempts: Number(row?.attempts) }), true);
      await markFailed(db, reminder.id, 'nope');
    }
    const row = await db.get<{ status: string; attempts: number }>(
      'SELECT status, attempts FROM reminders WHERE id = ?',
      [reminder.id],
    );
    assert.equal(Number(row?.attempts), 3);
    assert.equal(row?.status, 'failed');
  });
});
