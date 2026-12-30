-- 2026-12-30 — the cap behind the "someone is using the design studio" staff alert
-- (functions/api/public/planner-used.js). A day and a daily hash of the network
-- address, deleted after two days. No design, photo or raw IP address.
--
-- Apply: npx wrangler d1 execute nationalcloset-crm --remote --file=crm/migrations/0106_planner_uses.sql
CREATE TABLE IF NOT EXISTS planner_uses (
  id         INTEGER PRIMARY KEY,
  day        TEXT NOT NULL,
  visitor    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS planner_uses_day ON planner_uses(day, visitor);
