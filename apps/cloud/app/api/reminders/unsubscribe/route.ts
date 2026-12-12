import { getDb } from '@/lib/db';
import { HttpError, preflight, route } from '@/lib/http';
import { verifySignedToken } from '@/lib/tokens';

/**
 * One click, no sign-in, from a link in an email.
 *
 * The token is a signature over the reminder id, so the link works without a
 * session and cannot be forged into stopping somebody else's reminders. It
 * cancels every pending email reminder on that account, because "stop these
 * emails" is what the person clicked.
 */
export async function GET(request: Request) {
  return route(request, async () => {
    const token = new URL(request.url).searchParams.get('token') ?? '';
    const reminderId = verifySignedToken(process.env.SESSION_SECRET ?? 'development-secret', token);
    if (!reminderId) throw new HttpError(400, 'That link is not valid.', 'token_invalid');

    const db = getDb();
    const row = await db.get<{ account_id: string }>('SELECT account_id FROM reminders WHERE id = ?', [reminderId]);
    if (!row) throw new HttpError(404, 'That reminder is not here.', 'not_found');

    await db.run(
      "UPDATE reminders SET status = 'cancelled' WHERE account_id = ? AND channel = 'email' AND status = 'pending'",
      [row.account_id],
    );
    await db.run('INSERT INTO audit_log (id, account_id, action, target, created_at) VALUES (?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      row.account_id,
      'reminders.unsubscribe',
      reminderId,
      new Date().toISOString(),
    ]);

    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Emails stopped</title>
<body style="font:16px/1.6 Georgia,serif;max-width:34rem;margin:12vh auto;padding:0 1.5rem;color:#1D1613;background:#FDF8F4">
<p style="letter-spacing:.14em;font:600 11px/1 system-ui;color:#7C2B15">MARK THE DATE</p>
<h1 style="font-size:1.75rem;margin:.4rem 0 1rem">Emails stopped.</h1>
<p>No more reminder emails will be sent to this address. Your dates and notifications in the app are untouched.</p>
<p><a href="https://mtd.name.ng/settings" style="color:#7C2B16">Settings</a></p>
</body></html>`;
    return new Response(html, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  });
}

export const OPTIONS = preflight;
