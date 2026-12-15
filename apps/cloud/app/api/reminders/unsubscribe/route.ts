import { getDb } from '@/lib/db';
import { HttpError, preflight, route } from '@/lib/http';
import { verifySignedToken } from '@/lib/tokens';

/**
 * One click, no sign-in, from a link in an email — without being a `GET` that
 * deletes things.
 *
 * The previous version cancelled every pending email reminder in the account on
 * a `GET`. That is the classic unsubscribe bug and it is not theoretical: mail
 * gateways (Outlook SafeLinks, Barracuda, Proofpoint) fetch every URL in every
 * message automatically. A person behind one of those was unsubscribed before
 * they ever read the reminder, and the link is stable, so every later scan did it
 * again.
 *
 * So a `GET` proves the link and renders a page; the deletion is a `POST` from a
 * button on that page. `scope` is explicit: `single` cancels the one reminder the
 * email was about, `all` stops every email reminder on the account. Both are
 * audited, because "who stopped these" is a fact worth keeping.
 */
const secret = (): string => {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    // No secret means no valid link, and a link that cannot be trusted must not
    // be able to cancel anything. Fail closed, and say why in the response.
    throw new HttpError(503, 'Unsubscribing is unavailable on this deployment.', 'unsubscribe_unconfigured');
  }
  return value;
};

function page(title: string, body: string, form = ''): Response {
  const html = `<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<body style="font:16px/1.6 Georgia,serif;max-width:34rem;margin:12vh auto;padding:0 1.5rem;color:#1D1613;background:#FDF8F4">
<p style="letter-spacing:.14em;font:600 11px/1 system-ui;color:#7C2B15">MARK THE DATE</p>
<h1 style="font-size:1.75rem;margin:.4rem 0 1rem">${title}</h1>
${body}
${form}
<p style="margin-top:2rem;font-size:.9rem"><a href="https://mtd.name.ng/settings" style="color:#7C2B16">Settings</a></p>
</body></html>`;
  return new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

function formFor(token: string, scope: 'single' | 'all', label: string): string {
  return `<form method="post" action="/api/reminders/unsubscribe" style="margin:1.5rem 0">
  <input type="hidden" name="token" value="${token.replace(/[^A-Za-z0-9._-]/g, '')}">
  <input type="hidden" name="scope" value="${scope}">
  <button type="submit" style="padding:.7rem 1.1rem;border:0;border-radius:10px;background:#7C2B16;color:#FFF6F1;font:600 .95rem/1 system-ui;cursor:pointer">${label}</button>
</form>`;
}

export async function GET(request: Request) {
  return route(request, async () => {
    const token = new URL(request.url).searchParams.get('token') ?? '';
    const reminderId = verifySignedToken(secret(), token);
    if (!reminderId) throw new HttpError(400, 'That link is not valid.', 'token_invalid');

    const db = getDb();
    const row = await db.get<{ account_id: string; label: string | null; status: string }>(
      'SELECT account_id, label, status FROM reminders WHERE id = ?',
      [reminderId],
    );
    if (!row) throw new HttpError(404, 'That reminder is not here.', 'not_found');

    const what = row.label ? `“${row.label.replace(/[<>&"]/g, '')}”` : 'this reminder';
    return page(
      'Stop these emails?',
      `<p>This link is for ${what}. Nothing has changed yet — choose below.</p>
       <p style="color:#6B5750;font-size:.92rem">Your dates and notifications inside the app are untouched either way.</p>`,
      formFor(token, 'single', 'Stop this reminder') + formFor(token, 'all', 'Stop every reminder email'),
    );
  });
}

export async function POST(request: Request) {
  return route(request, async () => {
    const contentType = request.headers.get('content-type') ?? '';
    const raw = await request.text();
    let token = '';
    let scope = 'single';
    if (contentType.includes('application/json')) {
      let body: { token?: unknown; scope?: unknown };
      try {
        body = JSON.parse(raw || '{}') as typeof body;
      } catch {
        throw new HttpError(400, 'That body is not JSON.', 'bad_json');
      }
      token = typeof body.token === 'string' ? body.token : '';
      scope = body.scope === 'all' ? 'all' : 'single';
    } else {
      const form = new URLSearchParams(raw);
      token = form.get('token') ?? '';
      scope = form.get('scope') === 'all' ? 'all' : 'single';
    }

    const reminderId = verifySignedToken(secret(), token);
    if (!reminderId) throw new HttpError(400, 'That link is not valid.', 'token_invalid');

    const db = getDb();
    const row = await db.get<{ account_id: string }>('SELECT account_id FROM reminders WHERE id = ?', [reminderId]);
    if (!row) throw new HttpError(404, 'That reminder is not here.', 'not_found');

    const result =
      scope === 'all'
        ? await db.run(
            "UPDATE reminders SET status = 'cancelled' WHERE account_id = ? AND channel = 'email' AND status = 'pending'",
            [row.account_id],
          )
        : await db.run("UPDATE reminders SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [reminderId]);

    await db.run('INSERT INTO audit_log (id, account_id, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      row.account_id,
      scope === 'all' ? 'reminders.unsubscribe_all' : 'reminders.unsubscribe',
      reminderId,
      String(result.changes),
      new Date().toISOString(),
    ]);

    const count = result.changes;
    // A form post gets a page; a JSON client gets JSON. Same decision, two shapes.
    if (contentType.includes('application/json')) {
      return new Response(JSON.stringify({ ok: true, cancelled: count, scope }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    return page(
      scope === 'all' ? 'Emails stopped.' : 'Stopped.',
      `<p>${
        count === 0
          ? 'There was nothing left to stop — this reminder had already been sent or cancelled.'
          : scope === 'all'
            ? `${count} reminder email${count === 1 ? '' : 's'} will no longer be sent to this address.`
            : 'That reminder will no longer be emailed.'
      } Your dates and notifications in the app are untouched.</p>`,
    );
  });
}

export const OPTIONS = preflight;
