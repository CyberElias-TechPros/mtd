import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { bearer, bodyOf, freshDb, get, signIn } from './helpers.ts';
import { GET as cron } from '../app/api/cron/reminders/route.ts';
import { deliverReminder, runDue } from '../src/lib/worker.ts';
import { createReminder, dueReminders } from '../src/lib/reminders.ts';
import { getDb } from '../src/lib/db.ts';

describe('the reminder worker', () => {
  beforeEach(async () => {
    await freshDb();
    process.env.CRON_SECRET = 'test-secret';
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    delete process.env.RESEND_API_KEY;
  });

  it('is closed without the secret', async () => {
    const open = await cron(get('/api/cron/reminders'));
    assert.equal(open.status, 403);
    const wrong = await cron(get('/api/cron/reminders', { authorization: 'Bearer nope' }));
    assert.equal(wrong.status, 403);
  });

  it('sends an email reminder once, and never twice', async () => {
    const db = getDb();
    const { accountId } = await signIn('reminded@example.com');
    // Scheduled in the future — because that is the only thing the API accepts —
    // and then aged into the past, which is what time does in production.
    const reminder = await createReminder(db, accountId, {
      channel: 'email',
      fireAt: new Date(Date.now() + 86_400_000).toISOString(),
      label: 'Mum',
    });
    await backdate(db, reminder.id);

    const first = await cron(get('/api/cron/reminders', { authorization: 'Bearer test-secret' }));
    const report = await bodyOf<{ sent: number; considered: number }>(first);
    assert.equal(report.sent, 1);
    assert.equal(report.considered, 1);

    const row = await db.get<{ status: string; sent_at: string | null }>(
      'SELECT status, sent_at FROM reminders WHERE id = ?',
      [reminder.id],
    );
    assert.equal(row?.status, 'sent');
    assert.ok(row?.sent_at);

    const second = await cron(get('/api/cron/reminders', { authorization: 'Bearer test-secret' }));
    assert.equal((await bodyOf<{ sent: number }>(second)).sent, 0, 'a second run finds nothing due');
  });

  it('gives one reminder to exactly one of two workers that both found it', async () => {
    const db = getDb();
    const { accountId } = await signIn('race@example.com');
    const reminder = await createReminder(db, accountId, {
      channel: 'email',
      fireAt: new Date(Date.now() + 86_400_000).toISOString(),
      label: 'Race',
    });
    await backdate(db, reminder.id);

    // Both schedulers list the same due row before either has delivered it —
    // the exact interleaving that would otherwise send two emails for one date.
    const seen = await dueReminders(db);
    assert.equal(seen.length, 1);

    const stale = seen[0];
    assert.ok(stale);
    const first = await deliverReminder(db, stale);
    const second = await deliverReminder(db, stale);
    assert.equal(first, 'sent');
    assert.equal(second, 'skipped', 'the second worker finds nothing left to claim');

    const row = await db.get<{ status: string; attempts: number }>(
      'SELECT status, attempts FROM reminders WHERE id = ?',
      [reminder.id],
    );
    assert.equal(row?.status, 'sent');
    assert.equal(Number(row?.attempts), 1, 'one attempt, not two');
  });

  it('leaves a future reminder alone', async () => {
    const db = getDb();
    const { accountId } = await signIn('later@example.com');
    await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 86_400_000).toISOString() });
    const report = await runDue(db);
    assert.equal(report.considered, 0);
  });

  it('skips push when no VAPID keys are configured rather than failing the run', async () => {
    const db = getDb();
    const { accountId } = await signIn('push@example.com');
    const reminder = await createReminder(db, accountId, {
      channel: 'push',
      fireAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await backdate(db, reminder.id);
    const report = await runDue(db);
    assert.equal(report.skipped, 1);
    const row = await db.get<{ status: string }>('SELECT status FROM reminders');
    assert.equal(row?.status, 'pending', 'nothing was claimed as delivered');
  });

  it('fails a push reminder whose account has no subscription', async () => {
    process.env.VAPID_PUBLIC_KEY = 'public';
    process.env.VAPID_PRIVATE_KEY = 'private';
    const db = getDb();
    const { accountId } = await signIn('nopush@example.com');
    const reminder = await createReminder(db, accountId, {
      channel: 'push',
      fireAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await backdate(db, reminder.id);
    const report = await runDue(db);
    assert.equal(report.failed, 1);
    const row = await db.get<{ attempts: number; last_error: string }>('SELECT attempts, last_error FROM reminders WHERE id = ?', [
      reminder.id,
    ]);
    assert.equal(Number(row?.attempts), 1);
    assert.match(row?.last_error ?? '', /subscription/);
  });

  it('a GET on the unsubscribe link cancels nothing — mail scanners fetch links', async () => {
    const db = getDb();
    const { accountId } = await signIn('scanner@example.com');
    const email = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 86_400_000).toISOString() });

    const { signedToken } = await import('../src/lib/tokens.ts');
    const { GET: unsubscribePage } = await import('../app/api/reminders/unsubscribe/route.ts');
    const token = signedToken('test-session-secret', email.id);
    const response = await unsubscribePage(new Request(`http://localhost/api/reminders/unsubscribe?token=${token}`));

    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<form method="post"/, 'the page offers a form');
    assert.match(html, /Nothing has changed yet/, 'the page says nothing has happened');

    const row = await db.get<{ status: string }>('SELECT status FROM reminders WHERE id = ?', [email.id]);
    assert.equal(row?.status, 'pending', 'a fetched link must not cancel anything');
  });

  it('a POST cancels exactly the reminder it names, and only email ones', async () => {
    const db = getDb();
    const { accountId } = await signIn('unsub@example.com');
    const email = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 86_400_000).toISOString() });
    const other = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 172_800_000).toISOString() });
    const push = await createReminder(db, accountId, { channel: 'push', fireAt: new Date(Date.now() + 86_400_000).toISOString() });

    const { signedToken } = await import('../src/lib/tokens.ts');
    const { POST: unsubscribe } = await import('../app/api/reminders/unsubscribe/route.ts');
    const token = signedToken('test-session-secret', email.id);
    const response = await unsubscribe(
      new Request('http://localhost/api/reminders/unsubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token, scope: 'single' }).toString(),
      }),
    );
    assert.equal(response.status, 200);

    const rows = await db.all<{ id: string; status: string }>('SELECT id, status FROM reminders');
    const byId = new Map(rows.map((row) => [row.id, row.status]));
    assert.equal(byId.get(email.id), 'cancelled');
    assert.equal(byId.get(other.id), 'pending', 'one link cancels one reminder');
    assert.equal(byId.get(push.id), 'pending', 'push reminders are not email');
  });

  it('scope=all stops every pending email reminder, and is audited', async () => {
    const db = getDb();
    const { accountId } = await signIn('all@example.com');
    const first = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 86_400_000).toISOString() });
    const second = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 172_800_000).toISOString() });

    const { signedToken } = await import('../src/lib/tokens.ts');
    const { POST: unsubscribe } = await import('../app/api/reminders/unsubscribe/route.ts');
    const token = signedToken('test-session-secret', first.id);
    await unsubscribe(
      new Request('http://localhost/api/reminders/unsubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, scope: 'all' }),
      }),
    );

    const rows = await db.all<{ status: string }>('SELECT status FROM reminders ORDER BY fire_at');
    assert.deepEqual(rows.map((row) => row.status), ['cancelled', 'cancelled']);
    const audit = await db.get<{ action: string }>(
      "SELECT action FROM audit_log WHERE action = 'reminders.unsubscribe_all'",
    );
    assert.ok(audit, 'stopping every email is recorded');
    assert.ok(second.id);
  });

  it('refuses to cancel anything when the signing secret is missing', async () => {
    const db = getDb();
    const { accountId } = await signIn('nosecret@example.com');
    const email = await createReminder(db, accountId, { channel: 'email', fireAt: new Date(Date.now() + 86_400_000).toISOString() });

    const { signedToken } = await import('../src/lib/tokens.ts');
    const { GET: unsubscribePage } = await import('../app/api/reminders/unsubscribe/route.ts');
    const token = signedToken('test-session-secret', email.id);
    const before = process.env.SESSION_SECRET;
    delete process.env.SESSION_SECRET;
    try {
      const response = await unsubscribePage(new Request(`http://localhost/api/reminders/unsubscribe?token=${token}`));
      assert.equal(response.status, 503, 'fail closed rather than trust a link signed with a default');
      const row = await db.get<{ status: string }>('SELECT status FROM reminders WHERE id = ?', [email.id]);
      assert.equal(row?.status, 'pending');
    } finally {
      process.env.SESSION_SECRET = before;
    }
  });
});

/** Moves a reminder's time into the past, so the worker has something due. */
async function backdate(db: ReturnType<typeof getDb>, id: string): Promise<void> {
  await db.run('UPDATE reminders SET fire_at = ? WHERE id = ?', [
    new Date(Date.now() - 60_000).toISOString(),
    id,
  ]);
}
