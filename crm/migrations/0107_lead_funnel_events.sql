-- Diagnostic stages only; no actual fields, IP, visitor ID, click IDs or URLs with parameters.
CREATE TABLE IF NOT EXISTS lead_funnel_events (
  form_instance TEXT NOT NULL,
  path TEXT NOT NULL,
  stage TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (form_instance, path, stage)
);
CREATE INDEX IF NOT EXISTS lead_funnel_events_date ON lead_funnel_events(created_at, source, path, stage);
