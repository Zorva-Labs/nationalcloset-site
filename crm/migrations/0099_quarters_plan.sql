-- A third payment plan, 'quarters' (Michael, 2026-12-08, for Jordan Delaney's
-- proposal): 25% at signing to lock in the price, 25% by a set date, 25% when
-- the install is scheduled, 25% at completion. payment_plan stays free text
-- ('installments' 50/25/25, 'full', 'quarters'); second_payment_due is the
-- set date of the second 25% ('YYYY-MM-DD', Central), copied onto the contract.
ALTER TABLE proposals ADD COLUMN second_payment_due TEXT;
ALTER TABLE contracts ADD COLUMN second_payment_due TEXT;
