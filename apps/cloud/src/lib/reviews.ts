/**
 * The review queue's data half — what the console reads and writes, kept out of
 * the route file so both the API and the tests can use it. (A Next route may
 * export only its handlers, which is a constraint worth respecting rather than
 * working around.)
 */
import type { Db } from './db';
import { HttpError } from './http';

export const STATUSES = ['pending', 'approved', 'changes'] as const;
export type ReviewStatus = (typeof STATUSES)[number];

export function parseStatus(value: unknown): ReviewStatus {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value)
    ? (value as ReviewStatus)
    : 'pending';
}

export async function listReviews(db: Db, status?: string | null): Promise<Record<string, unknown>[]> {
  if (status && (STATUSES as readonly string[]).includes(status)) {
    return db.all('SELECT * FROM catalogue_reviews WHERE status = ? ORDER BY review_due_at ASC LIMIT 200', [status]);
  }
  return db.all('SELECT * FROM catalogue_reviews ORDER BY review_due_at ASC LIMIT 200');
}

interface IncomingRecord {
  id?: unknown;
  name?: unknown;
  country?: unknown;
  sourceUrl?: unknown;
  reviewDueAt?: unknown;
}

export interface CatalogueRecord {
  id: string;
  name: string;
  country: string | null;
  sourceUrl: string | null;
  reviewDueAt: string | null;
}

export function normaliseRecords(value: unknown): CatalogueRecord[] {
  if (!Array.isArray(value)) throw new HttpError(400, 'Send an array of records.', 'records_required');
  if (value.length > 5000) throw new HttpError(413, 'That is more records than this endpoint accepts.', 'too_many_records');
  return value.map((raw, index) => {
    const record = (raw ?? {}) as IncomingRecord;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    if (!id) throw new HttpError(400, `Record ${index} has no id.`, 'record_id_required');
    return {
      id: id.slice(0, 120),
      name: (typeof record.name === 'string' ? record.name : id).slice(0, 200),
      country: typeof record.country === 'string' ? record.country.slice(0, 80) : null,
      sourceUrl: typeof record.sourceUrl === 'string' ? record.sourceUrl.slice(0, 500) : null,
      reviewDueAt: typeof record.reviewDueAt === 'string' ? record.reviewDueAt.slice(0, 40) : null,
    };
  });
}

export async function upsertCatalogue(db: Db, records: CatalogueRecord[]): Promise<number> {
  const now = new Date().toISOString();
  for (const record of records) {
    await db.run(
      `INSERT INTO catalogue_reviews (record_id, name, country, source_url, review_due_at, status, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?)
       ON CONFLICT (record_id) DO UPDATE SET
         name = excluded.name,
         country = excluded.country,
         source_url = excluded.source_url,
         review_due_at = excluded.review_due_at,
         updated_at = excluded.updated_at`,
      [record.id, record.name, record.country, record.sourceUrl, record.reviewDueAt, now],
    );
  }
  return records.length;
}
