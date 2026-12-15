-- Mark The Date — cloud schema.
--
-- Portable on purpose: every statement below runs on Postgres (Supabase) and on
-- SQLite (the development fallback and the test engine), so the tests exercise
-- the same SQL the deployment does. That rules out types Postgres would like
-- (uuid, timestamptz, boolean) in favour of the two engines' shared subset:
-- TEXT ids, ISO-8601 TEXT timestamps in UTC, and INTEGER 0/1 flags.
--
-- What is deliberately *not* here: a column that holds a personal date in
-- readable form. `vaults.ciphertext` is an AES-GCM blob whose key never reaches
-- this database; `reminders.label` is nullable and only ever filled when the
-- person typed it themselves.

CREATE TABLE IF NOT EXISTS accounts (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL UNIQUE,
  is_owner     INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  last_seen_at TEXT
);

CREATE TABLE IF NOT EXISTS magic_links (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS sessions_account ON sessions (account_id);

-- One row per account: the latest encrypted snapshot, plus a version the client
-- uses to detect a concurrent write instead of silently overwriting it.
CREATE TABLE IF NOT EXISTS vaults (
  account_id TEXT PRIMARY KEY,
  ciphertext TEXT NOT NULL,
  version    INTEGER NOT NULL,
  device_id  TEXT,
  updated_at TEXT NOT NULL
);

-- The last few snapshots, encrypted exactly like the current one, so a client
-- that overwrites by accident can step back. Ring-buffered by the server.
CREATE TABLE IF NOT EXISTS vault_history (
  account_id TEXT NOT NULL,
  version    INTEGER NOT NULL,
  ciphertext TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (account_id, version)
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id         TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  failed_at  TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS push_subscriptions_account ON push_subscriptions (account_id);

-- A reminder is a time and a channel. `label` is the one field that can carry
-- meaning off the device, and only because the person typed it into a reminder
-- they asked to receive by email.
CREATE TABLE IF NOT EXISTS reminders (
  id         TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  channel    TEXT NOT NULL,
  fire_at    TEXT NOT NULL,
  label      TEXT,
  status     TEXT NOT NULL DEFAULT 'pending',
  attempts   INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at    TEXT,
  dedupe_key TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS reminders_due ON reminders (status, fire_at);
CREATE UNIQUE INDEX IF NOT EXISTS reminders_dedupe ON reminders (account_id, dedupe_key);

-- The review queue behind the editorial console: one row per catalogue record
-- the app ships, updated when someone reviews it.
CREATE TABLE IF NOT EXISTS catalogue_reviews (
  record_id     TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  country       TEXT,
  source_url    TEXT,
  review_due_at TEXT,
  status        TEXT NOT NULL DEFAULT 'pending',
  note          TEXT,
  reviewer      TEXT,
  updated_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS catalogue_reviews_status ON catalogue_reviews (status, review_due_at);

CREATE TABLE IF NOT EXISTS audit_log (
  id         TEXT PRIMARY KEY,
  account_id TEXT,
  action     TEXT NOT NULL,
  target     TEXT,
  detail     TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS audit_log_created ON audit_log (created_at);

-- One row per operational fact that has to survive a restart: the worker's last
-- run, and anything a future health check wants to report without reading logs.
-- Deliberately tiny and key/value: this is a heartbeat, not a metrics store.
CREATE TABLE IF NOT EXISTS runtime_state (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
