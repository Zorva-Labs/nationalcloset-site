-- Text messages to the CallRail numbers (Michael, 2026-12-03: "Yes, add
-- alerts"). One row per message, written by functions/api/callrail-text.js the
-- moment CallRail's sms_received / sms_sent webhook arrives. The CRM never
-- texts anyone: a sent row is a reply someone typed in CallRail's own inbox.
--
-- lead_id: NULL no lead, 0 one is being made by this webhook, otherwise the
-- lead the sender's number matched (or the one made for a new number).
--
-- Apply: npx wrangler d1 execute nationalcloset-crm --remote --file=crm/migrations/0097_texts.sql
CREATE TABLE IF NOT EXISTS texts (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  callrail_id      TEXT NOT NULL UNIQUE,        -- the message's resource_id; a repeat webhook changes nothing
  conversation_id  TEXT,
  direction        TEXT NOT NULL,               -- in | out
  customer_number  TEXT,
  tracking_number  TEXT,                        -- our number it came to (or went from)
  content          TEXT,
  media_urls       TEXT,                        -- JSON array; CallRail's links are short-lived
  agent            TEXT,                        -- who replied, on an out row
  sent_at          TEXT,
  lead_id          INTEGER,
  contact_id       INTEGER,
  notified         INTEGER NOT NULL DEFAULT 0,  -- 0 not sent, 2 being sent, 1 sent to STAFF_EMAIL
  notify_error     TEXT,
  mail_message_id  TEXT,                        -- the alert's Message-ID, so a conversation threads
  raw              TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_texts_conversation ON texts (conversation_id, id);
CREATE INDEX IF NOT EXISTS idx_texts_lead ON texts (lead_id);
CREATE INDEX IF NOT EXISTS idx_texts_customer ON texts (customer_number);
