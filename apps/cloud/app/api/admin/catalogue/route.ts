import { requireOwner } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { json, preflight, readJson, route } from '@/lib/http';
import { normaliseRecords, upsertCatalogue } from '@/lib/reviews';

/**
 * The catalogue, pushed up from the app's own content file.
 *
 * The client is the source of truth for observances — they are in the bundle,
 * versioned with the code, reviewed in docs/06. This endpoint only mirrors the
 * *review metadata* so the console can ask "which of these is out of date?"
 * without a second copy of the content living here and drifting from the first.
 *
 * Idempotent: uploading twice changes nothing but `updated_at`, and a record
 * someone has already reviewed keeps its status.
 */
export async function POST(request: Request) {
  return route(request, async () => {
    const db = getDb();
    const owner = await requireOwner(request, db);
    const body = await readJson<{ records?: unknown }>(request, 4 * 1024 * 1024);
    const records = normaliseRecords(body.records);
    const written = await upsertCatalogue(db, records);
    await db.run('INSERT INTO audit_log (id, account_id, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      crypto.randomUUID(),
      owner.id,
      'catalogue.upload',
      'catalogue',
      String(written),
      new Date().toISOString(),
    ]);
    return json({ ok: true, records: written }, { request });
  });
}

export const OPTIONS = preflight;
