/**
 * Data export — a local-first product must let you take your data out.
 *
 * Pure: it takes records and returns a string. No file system, no share sheet,
 * no permission. The screen shows the text for the user to copy, which works
 * everywhere (including the web preview) and cannot silently fail.
 *
 * A file/share implementation is a later refinement; this is the version that
 * cannot over-promise.
 */
import type { PersonalDate } from '../domain/personalDate';

export const EXPORT_FORMAT_VERSION = 1;

export type ExportCounts = {
  personalDates: number;
  annual: number;
  monthly: number;
  weekly: number;
  once: number;
  withReminders: number;
};

export function countRecords(records: PersonalDate[]): ExportCounts {
  return {
    personalDates: records.length,
    annual: records.filter((r) => r.rule === 'annual').length,
    monthly: records.filter((r) => r.rule === 'monthly').length,
    weekly: records.filter((r) => r.rule === 'weekly').length,
    once: records.filter((r) => r.rule === 'once').length,
    withReminders: records.filter((r) => r.reminderDaysBefore !== null).length,
  };
}

/**
 * Pretty-printed JSON, deliberately. Dates are `YYYY-MM-DD` strings and the
 * shape is the same one the store uses, so an export can be read, diffed, and
 * imported back without a translation layer.
 */
export function buildExport(records: PersonalDate[], { now = new Date() }: { now?: Date } = {}): string {
  const payload = {
    app: 'Mark The Date',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    note: 'Personal dates only. Stored on your device; nothing here was sent anywhere.',
    counts: countRecords(records),
    // Sorted by name: this file is read by people, and anchor order would put
    // 1950s birthdays above next week's.
    personalDates: [...records].sort((a, b) => a.name.localeCompare(b.name)),
  };

  return JSON.stringify(payload, null, 2);
}
