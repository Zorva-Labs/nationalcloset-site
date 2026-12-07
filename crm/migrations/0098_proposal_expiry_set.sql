-- A proposal's expiration date can be seen and changed in the CRM (Michael,
-- 2026-12-07: "I need to be able to see and adjust the expiration date of
-- proposals"). valid_until_set = 1 when someone picked the date on the proposal
-- page: send and resend keep that date while it is still ahead, instead of
-- stamping the 2-day default. 0 = the default (2 days from each send).
ALTER TABLE proposals ADD COLUMN valid_until_set INTEGER NOT NULL DEFAULT 0;
