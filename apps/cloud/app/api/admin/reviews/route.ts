import { requireOwner } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { HttpError, json, preflight, readJson, route } from '@/lib/http';
import { listReviews, parseStatus } from '@/lib/reviews';

/**
 * The review queue behind the console.
 *
 * A record is due when its source has not been checked in a year, and the whole
 * point of the screen is that it is a queue rather than a form: what needs
 * attention, in the order the deadlines fall. Changes are audited, because a
 * catalogue that claims a review date is worth exactly as much as the record of
 * who reviewed it.
 */
export async function GET(request: Request) {
  return route(request, async () => {
    const db = getDb();
    await requireOwner(request, db);
    const status = new URL(request.url).searchParams.get('status');
    const reviews = await listReviews(db, status);
    const counts = await db.all<{ status: string; count: number }>(
      'SELECT status, COUNT(*) AS count FROM catalogue_reviews GROUP BY status',
    );
    return json({ reviews, counts }, { request });
  });
}

export async function POST(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const owner = await requireOwner(request, db);
    const body = await readJson<{
      recordId?: unknown;
      name?: unknown;
      country?: unknown;
      sourceUrl?: unknown;
      reviewDueAt?: unknown;
      status?: unknown;
      note?: unknown;
    }>(request, 32 * 1024);

    const recordId = typeof body.recordId === 'string' ? body.recordId.trim().slice(0, 120) : '';
    if (!recordId) throw new HttpError(400, 'A record id is required.', 'record_required');
    const status = parseStatus(body.status);
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO catalogue_reviews (record_id, name, country, source_url, review_due_at, status, note, reviewer, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (record_id) DO UPDATE SET
         name = COALESCE(excluded.name, catalogue_reviews.name),
         country = COALESCE(excluded.country, catalogue_reviews.country),
         source_url = COALESCE(excluded.source_url, catalogue_reviews.source_url),
         review_due_at = COALESCE(excluded.review_due_at, catalogue_reviews.review_due_at),
         status = excluded.status,
         note = excluded.note,
         reviewer = excluded.reviewer,
         updated_at = excluded.updated_at`,
      [
        recordId,
        typeof body.name === 'string' ? body.name.slice(0, 200) : recordId,
        typeof body.country === 'string' ? body.country.slice(0, 80) : null,
        typeof body.sourceUrl === 'string' ? body.sourceUrl.slice(0, 500) : null,
        typeof body.reviewDueAt === 'string' ? body.reviewDueAt.slice(0, 40) : null,
        status,
        typeof body.note === 'string' ? body.note.slice(0, 1000) : null,
        owner.email,
        now,
      ],
    );
    await db.run('INSERT INTO audit_log (id, account_id, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      owner.id,
      'review.set',
      recordId,
      status,
      now,
    ]);

    const review = await db.get('SELECT * FROM catalogue_reviews WHERE record_id = ?', [recordId]);
    return json({ ok: true, review }, { request });
  });
}

export const OPTIONS = preflight;
