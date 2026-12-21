-- Vendors on a lead or a job (Michael, 2026-12-21): any number of them, added
-- and removed from the leads and jobs pages, the same way `assignments` holds
-- the team. Replaces project_vendors (one per role, jobs only, and no page used
-- it): its rows are copied here and the old table is left alone, unread.
CREATE TABLE IF NOT EXISTS record_vendors (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,                        -- 'lead' | 'project'
  entity_id   INTEGER NOT NULL,
  vendor_id   INTEGER NOT NULL,
  added_at    TEXT NOT NULL DEFAULT (datetime('now')),
  added_by    TEXT,
  UNIQUE (entity_type, entity_id, vendor_id)
);
CREATE INDEX IF NOT EXISTS idx_record_vendors_entity ON record_vendors(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_record_vendors_vendor ON record_vendors(vendor_id);
INSERT OR IGNORE INTO record_vendors (entity_type, entity_id, vendor_id, added_at)
  SELECT 'project', project_id, vendor_id, created_at FROM project_vendors
   WHERE project_id IN (SELECT id FROM projects) AND vendor_id IN (SELECT id FROM vendors);
