/**
 * Housekeeping, which is the kind of code that is only noticed when it is wrong.
 *
 * Two failures matter and they pull in opposite directions:
 *
 *   - **Too eager.** A sweep that deletes a `pending` reminder deletes a promise
 *     the person is still owed. The first test exists for that.
 *   - **Never runs.** A ring buffer that keeps every version ever written is the
 *     bug this file was written to fix, and the second test would have caught it.
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { freshDb } from "./helpers.ts";
import {
  RETENTION,
  RETENTION_LAST_RUN,
  sweep,
  sweepIfDue,
} from "../src/lib/retention.ts";
import type { Db } from "../src/lib/db.ts";

const NOW = new Date("2026-12-10T12:00:00.000Z");
const daysAgo = (days: number) =>
  new Date(NOW.getTime() - days * 86_400_000).toISOString();

/** A timestamp in the future: a link or a session that is still valid. */
const inDays = (days: number) =>
  new Date(NOW.getTime() + days * 86_400_000).toISOString();

let db: Db;
beforeEach(async () => {
  db = await freshDb();
});

async function link(
  id: string,
  expiresAt: string,
  usedAt: string | null = null,
): Promise<void> {
  await db.run(
    "INSERT INTO magic_links (id, email, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, "a@example.com", `hash-${id}`, expiresAt, usedAt, daysAgo(30)],
  );
}

async function session(
  id: string,
  expiresAt: string,
  revokedAt: string | null = null,
): Promise<void> {
  await db.run(
    "INSERT INTO sessions (id, account_id, token_hash, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, "acct_1", `hash-${id}`, daysAgo(40), expiresAt, revokedAt],
  );
}

async function reminder(
  id: string,
  fireAt: string,
  status: "pending" | "sent" | "failed",
): Promise<void> {
  await db.run(
    "INSERT INTO reminders (id, account_id, channel, fire_at, status, attempts, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
    [id, "acct_1", "email", fireAt, status, daysAgo(200)],
  );
}

describe("retention", () => {
  it("deletes what has expired and keeps what is still owed", async () => {
    await link("old-expired", daysAgo(10));
    await link("old-used", daysAgo(1), daysAgo(20));
    await link("fresh", inDays(14));

    await session("expired", daysAgo(10));
    await session("revoked-long-ago", daysAgo(1), daysAgo(20));
    await session("live", inDays(30));

    await reminder("sent-old", daysAgo(120), "sent");
    await reminder("failed-old", daysAgo(120), "failed");
    await reminder("sent-recent", daysAgo(10), "sent");
    // The one that must survive: late is not garbage.
    await reminder("pending-ancient", daysAgo(400), "pending");

    await db.run(
      "INSERT INTO audit_log (id, account_id, action, created_at) VALUES ('a1', 'acct_1', 'x', ?)",
      [daysAgo(400)],
    );

    const report = await sweep(db, NOW);

    assert.equal(
      report.magicLinks,
      2,
      "the expired link and the long-used one",
    );
    assert.equal(report.sessions, 2);
    assert.equal(report.reminders, 2);
    assert.equal(report.audit, 1);

    const ids = async (table: string) =>
      (await db.all<{ id: string }>(`SELECT id FROM ${table} ORDER BY id`)).map(
        (row) => row.id,
      );

    assert.deepEqual(await ids("magic_links"), ["fresh"]);
    assert.deepEqual(await ids("sessions"), ["live"]);
    assert.deepEqual(await ids("reminders"), [
      "pending-ancient",
      "sent-recent",
    ]);
  });

  it("keeps the ring buffer a ring buffer, and keeps the newest versions", async () => {
    for (
      let version = 1;
      version <= RETENTION.vaultVersions + 5;
      version += 1
    ) {
      await db.run(
        "INSERT INTO vault_history (account_id, version, ciphertext, created_at) VALUES (?, ?, ?, ?)",
        ["acct_1", version, `cipher-${version}`, daysAgo(30)],
      );
    }

    const report = await sweep(db, NOW);
    assert.equal(report.vaultVersions, 5);

    const versions = (
      await db.all<{ version: number }>(
        "SELECT version FROM vault_history ORDER BY version",
      )
    ).map((row) => Number(row.version));

    assert.equal(versions.length, RETENTION.vaultVersions);
    assert.equal(versions[0], 6, "the oldest five went, not the newest");
    assert.equal(versions.at(-1), RETENTION.vaultVersions + 5);
  });

  it("leaves a second account alone while trimming the first", async () => {
    for (
      let version = 1;
      version <= RETENTION.vaultVersions + 2;
      version += 1
    ) {
      await db.run(
        "INSERT INTO vault_history (account_id, version, ciphertext, created_at) VALUES (?, ?, ?, ?)",
        ["acct_1", version, "c", daysAgo(1)],
      );
    }
    await db.run(
      "INSERT INTO vault_history (account_id, version, ciphertext, created_at) VALUES (?, ?, ?, ?)",
      ["acct_2", 1, "c", daysAgo(1)],
    );

    await sweep(db, NOW);

    const second = await db.all<{ version: number }>(
      "SELECT version FROM vault_history WHERE account_id = 'acct_2'",
    );
    assert.equal(second.length, 1, "an account under the limit loses nothing");
  });

  it("runs at most once an hour, and says so in the database", async () => {
    await link("expired", daysAgo(30));

    const first = await sweepIfDue(db, NOW);
    assert.equal(first?.magicLinks, 1);

    const mark = await db.get<{ value: string }>(
      "SELECT value FROM runtime_state WHERE key = ?",
      [RETENTION_LAST_RUN],
    );
    assert.equal(mark?.value, NOW.toISOString());

    await link("expired-2", daysAgo(30));
    assert.equal(
      await sweepIfDue(db, new Date(NOW.getTime() + 30 * 60_000)),
      null,
      "thirty minutes later",
    );

    const second = await sweepIfDue(db, new Date(NOW.getTime() + 61 * 60_000));
    assert.equal(
      second?.magicLinks,
      1,
      "an hour later, the row that accumulated is gone",
    );
  });
});
