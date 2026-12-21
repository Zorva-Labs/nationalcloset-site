-- Signed contracts sent to GA4 as close_convert_lead (scripts/ads-signed-contracts.mjs), one row each, so none goes twice.
CREATE TABLE IF NOT EXISTS ads_contract_uploads (
  contract_id  INTEGER PRIMARY KEY,
  lead_id      INTEGER NOT NULL,
  value_cents  INTEGER NOT NULL,
  signed_at    TEXT NOT NULL,
  uploaded_at  TEXT NOT NULL DEFAULT (datetime('now')),
  result       TEXT
);
