-- Designs sent from the 3D design studio (/planner/ → "Send to a designer", 2026-12-31).
-- One row per send: the first comes with the lead (/api/contact), later ones from the
-- same visitor's "Send my changes" (/api/contact-design) with the row's token.
-- `design` is the studio's own file (cmp-homeowner-v1), cleaned by functions/_lib/lead-design.js.
CREATE TABLE IF NOT EXISTS lead_designs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id     INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  type        TEXT NOT NULL,           -- closet | pantry | cabinet
  shape       TEXT NOT NULL,           -- single | reach | l | u | galley | rect | custom
  summary     TEXT NOT NULL,           -- one line for the alert, the lead and the job
  design      TEXT NOT NULL,           -- JSON
  send_token  TEXT                     -- lets the same browser send a changed version
);
CREATE INDEX IF NOT EXISTS idx_lead_designs_lead ON lead_designs(lead_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_lead_designs_token ON lead_designs(send_token);
