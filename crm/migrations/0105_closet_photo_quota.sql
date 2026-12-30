-- Transient quota records only. No photos, model responses, or raw IP addresses.
CREATE TABLE IF NOT EXISTS closet_photo_quota (id INTEGER PRIMARY KEY, day TEXT NOT NULL, visitor TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS closet_photo_quota_day ON closet_photo_quota(day,visitor);
