-- Closet Parts orders in the Monday report (Michael, 2026-12-21: "show each order
-- for what has come in and paid"): the day the supplier shipped a materials bill's
-- order (YYYY-MM-DD), read from the Closet Parts account. Arrival is the job's
-- materials_received_at.
ALTER TABLE expenses ADD COLUMN shipped_on TEXT;
