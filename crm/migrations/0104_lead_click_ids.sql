-- The ad click behind each lead, on the lead itself (rulebook 60).
--
-- lead_source.sql keeps a flag (`gclid`: arrived on a Google Ads click). These
-- hold the raw ids from the landing URL, which is what an ad account needs to
-- match a lead back to its click, and the campaign name. Filled by saveVisit
-- (functions/_lib/visit.js) from the entry cookie traffic-kit's middleware sets;
-- empty when the visit did not come from an ad. Saved in a statement of their
-- own, so a table without these columns still keeps the lead and its source.
-- utm_campaign is not here: this table has had it from the start, and the
-- form's own value stays when it sent one (functions/_lib/lead-visit.js).
-- Added to the live table 2026-12-28 after a PRAGMA table_info(leads) check.
ALTER TABLE leads ADD COLUMN click_gclid    TEXT;     -- Google Ads
ALTER TABLE leads ADD COLUMN click_gbraid   TEXT;     -- Google Ads, iOS app to web
ALTER TABLE leads ADD COLUMN click_wbraid   TEXT;     -- Google Ads, iOS web to app
ALTER TABLE leads ADD COLUMN click_fbclid   TEXT;     -- Facebook and Instagram
ALTER TABLE leads ADD COLUMN click_msclkid  TEXT;     -- Microsoft Ads
