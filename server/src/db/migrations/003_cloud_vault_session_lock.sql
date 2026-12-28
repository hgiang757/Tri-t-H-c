-- Migration 003: Master Server Account Vault & Anti-Multi-Device Session Lock

ALTER TABLE users ADD COLUMN active_session_id TEXT;
ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN active_device_id TEXT;
ALTER TABLE users ADD COLUMN active_device_label TEXT;
ALTER TABLE users ADD COLUMN session_locked_at TEXT;
ALTER TABLE users ADD COLUMN session_last_seen_at TEXT;
ALTER TABLE users ADD COLUMN strict_device_lock INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS security_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  email TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL,
  device_id TEXT NOT NULL DEFAULT '',
  device_label TEXT NOT NULL DEFAULT '',
  ip_address TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_security_events_user ON security_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_time ON security_events(created_at DESC);
