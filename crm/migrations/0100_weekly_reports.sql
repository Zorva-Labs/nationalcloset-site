-- The Monday status report (Terry McCarthy, 2026-12-21): one row per week sent,
-- so the Monday trigger sends each week once whatever retries it gets.
-- week_start is the Monday (YYYY-MM-DD, Central) of the week the report covers.
CREATE TABLE IF NOT EXISTS weekly_reports (
  week_start  TEXT PRIMARY KEY,
  sent_at     TEXT NOT NULL DEFAULT (datetime('now')),
  subject     TEXT,
  recipients  TEXT,
  message_id  TEXT,
  summary     TEXT
);
