// The payment plans a proposal and its contract can carry (proposals.payment_plan,
// contracts.payment_plan):
//   installments — 50% at signing, 25% when the install is scheduled, 25% on
//                  install day (the standard terms).
//   full         — one invoice for the whole job at signing.
//   quarters     — 25% at signing to lock in the price, 25% by a set date
//                  (second_payment_due), 25% when the install is scheduled,
//                  25% at completion (Michael, 2026-12-08, Jordan Delaney).
// Only the deposit and the dated second payment are special: once both are
// raised, half the job is left, and the usual scheduling invoice (half of what
// is left) and final invoice (the rest) bill 25% each.
export const PLANS = ["installments", "full", "quarters"];

export function normalizePlan(p) {
  return PLANS.includes(p) ? p : "installments";
}

// The deposit for a plan, from the total the customer pays.
export function depositForPlan(plan, totalCents, standardDeposit) {
  if (plan === "full") return totalCents;
  if (plan === "quarters") return Math.min(totalCents, Math.round(totalCents * 0.25));
  return standardDeposit;
}

// "2027-01-01" → "January 1, 2027"; anything else → "".
export function longDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!m) return "";
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
}

export function validDueDate(iso) {
  return longDate(iso) !== "" ? iso : null;
}

// The contract's Payment Schedule section for the quarters plan. The live
// template and the code's fallback word the rest of the terms differently, so
// this replaces the whole section (swapPaymentSection) instead of one string.
export function quartersScheduleHtml(dueIso, { rightToCancel = true } = {}) {
  const due = longDate(dueIso);
  return `<h3>Payment Schedule</h3>
<p>The total contract price is paid in four installments:</p>
<ul>
<li><strong>25% due at signing</strong> (the &ldquo;Deposit&rdquo;), which locks in the contract price. Manufacturing and scheduling begin only after the Deposit is received.</li>
<li><strong>25% due ${due ? `by ${due}` : "by the date set in this Agreement"}.</strong></li>
<li><strong>25% due when installation is scheduled</strong> &mdash; invoiced once all materials have arrived and the install date is set.</li>
<li><strong>25% due upon completion of the installation.</strong></li>
</ul>
<p><strong>Paying in full.</strong> Instead of the schedule above, the Customer may pay the Agreement in full at signing or at any point afterward, and may pay any individual installment early. There is no penalty or added fee for paying early.</p>
${rightToCancel ? "<p>The Deposit is non-refundable except as described under Right to Cancel below.</p>" : "<p>The Deposit is non-refundable once materials are released to the manufacturer.</p>"}
`;
}

// Replace the "Payment Schedule" section (its heading up to the next <h3>) with
// another. Returns the terms unchanged when there is no such section.
export function swapPaymentSection(terms, html) {
  const re = /<h3>Payment Schedule<\/h3>[\s\S]*?(?=<h3>|$)/;
  return re.test(terms || "") ? terms.replace(re, html) : terms;
}

// Words for the customer pages and mail: the four payments, short.
export function quartersSteps(dueIso) {
  const due = longDate(dueIso);
  return ["25% at signing to lock in your price", `25% ${due ? `by ${due}` : "by the agreed date"}`, "25% when your install is scheduled", "25% at completion"];
}
