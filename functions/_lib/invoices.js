// Invoice lifecycle: create deposit/balance/custom invoices, compute amounts
// from the project's authoritative contract (or accepted proposal), and email
// the customer a branded pay link. Stripe PaymentIntents are created lazily on
// the public pay page; here we just create the invoice record + notify.
import { genToken, nextSequence, formatDocNumber } from "./tokens.js";
import { sendEmail, sendStaffAlert, staffInbox, makeMessageId, brandedEmail, escapeHtml } from "./email.js";
import { retrievePaymentIntent } from "./stripe.js";
import { logOutboundEmail } from "./email-log.js";
import { recordActivity } from "./db.js";
import { markProjectBooked } from "./lifecycle.js";
import { sendStageEmail } from "./stage-emails.js";
import { depositForTotal } from "./financials.js";
import { contractTotalSql, acceptedTierSql, finalDiscountSql } from "./job-total.js";
import { normalizePlan, depositForPlan, longDate } from "./payment-plan.js";

const SITE_URL = "https://nationalclosetco.com";

function money(cents) {
  return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const INV_TYPE_LABEL = { deposit: "deposit", scheduling: "scheduling payment", balance: "final payment", full: "payment", custom: "payment" };
function methodLabel(m) {
  if (m === "us_bank_account" || m === "bank") return "bank transfer (ACH)";
  if (m === "card") return "card";
  return m || "card";
}

// Email the office (sendStaffAlert → STAFF_EMAIL) on EVERY payment event — when an ACH/async
// payment starts processing, when any payment clears, and if a payment fails.
// kind is "processing" | "paid" | "failed".
async function notifyStaffPayment(env, { invoice, project, kind, method, amountCents }) {
  const who = project?.contact_name || "A customer";
  const proj = project?.name || "their project";
  const ml = methodLabel(method);
  const amt = money(amountCents != null ? amountCents : invoice.amount_cents);
  const typeLbl = INV_TYPE_LABEL[invoice.type] || "payment";
  const M = {
    processing: { icon: "⏳", word: "processing", title: "A payment is processing", color: "#B45309",
      body: `<strong>${who}</strong> paid the ${typeLbl} for <strong>${proj}</strong> by <strong>${ml}</strong>. It's <strong>processing</strong> and usually clears in a few business days — you'll get another email the moment it settles. The job has been booked in the meantime; no action needed.` },
    paid: { icon: "✅", word: "received", title: "Payment received", color: "#067647",
      body: `<strong>${who}</strong>'s ${typeLbl} of <strong>${amt}</strong> (${ml}) for <strong>${proj}</strong> has <strong>cleared</strong>.` },
    failed: { icon: "⚠️", word: "FAILED", title: "A payment failed", color: "#B91C1C",
      body: `<strong>${who}</strong>'s ${typeLbl} for <strong>${proj}</strong> by <strong>${ml}</strong> <strong>did not go through</strong>. The invoice is back to <strong>open</strong> and payable again. If the job was already booked from the processing payment, review whether to keep it booked or follow up with the customer.` },
  }[kind] || {};
  const subject = `${M.icon} ${amt} ${typeLbl} ${M.word} (${ml}) — ${who} · ${invoice.number}`;
  const html = brandedEmail({
    title: M.title,
    body: `
      <p>${M.body}</p>
      <table style="border-collapse:collapse;margin:10px 0 4px">
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Invoice</td><td style="padding:4px 0;font-weight:600">${invoice.number}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Amount</td><td style="padding:4px 0;font-weight:700;font-size:18px">${amt}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Method</td><td style="padding:4px 0">${ml}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Status</td><td style="padding:4px 0;font-weight:700;color:${M.color}">${M.word === "received" ? "Paid" : (kind === "failed" ? "Failed" : "Processing")}</td></tr>
      </table>`,
  });
  const text = `${M.word}: ${amt} ${typeLbl} (${ml}) — ${who}, ${invoice.number}.`;
  const messageId = makeMessageId();
  // Internal staff alert (to == hello@), sent as hello@ via the Gmail API. This is
  // an authenticated self-send (not an external relay spoofing our domain), so
  // Gmail delivers it to the inbox normally — no separate sender address needed.
  const res = await sendStaffAlert(env, { label: "National Closet Co. · Payments", subject, html, text, messageId }).catch(() => null);
  await logOutboundEmail(env, {
    to: staffInbox(env), subject, html, text, messageId,
    projectId: invoice.project_id, contactId: project?.contact_id || null,
    templateKind: `payment_${kind}_staff`,
    status: (res?.skipped || res?.error) ? "failed" : "sent",
  }).catch(() => {});
}

// Mark an invoice as PROCESSING — an async payment (ACH bank transfer, or a
// redirect method) has started but hasn't settled. Notifies the office. The job
// is NOT booked and the invoice is NOT counted as paid until it clears
// (markInvoicePaid via the webhook). Idempotent — won't re-notify.
export async function markInvoiceProcessing(env, invoice, { method = "us_bank_account", paymentIntentId, when } = {}) {
  const db = env.DB;
  const fresh = await db.prepare(`SELECT status FROM invoices WHERE id=?1`).bind(invoice.id).first().catch(() => null);
  const cur = fresh?.status || invoice.status;
  if (["paid", "processing", "void"].includes(cur)) return { already: true };
  await db.prepare(
    `UPDATE invoices SET status='processing', paid_method=?1, stripe_payment_intent_id=COALESCE(?2, stripe_payment_intent_id), updated_at=datetime('now') WHERE id=?3`
  ).bind(method, paymentIntentId || null, invoice.id).run();
  await recordActivity(db, {
    entityType: "project", entityId: invoice.project_id, action: "invoice-processing",
    actorKind: "customer", actorName: "Stripe",
    details: { invoice_id: invoice.id, number: invoice.number, method },
  }).catch(() => {});

  // Promote it to a JOB now — even though the money hasn't cleared — so it moves
  // out of the lead pipeline immediately (a deposit/full payment was initiated).
  // The contract's deposit_paid flag stays OFF until it actually settles
  // (markInvoicePaid). Guarded so we don't re-book an already-booked job.
  if (["deposit", "full"].includes(invoice.type)) {
    const proj = await db.prepare(`SELECT status FROM projects WHERE id=?1`).bind(invoice.project_id).first().catch(() => null);
    const JOB = ["contracted", "scheduled_install", "installing", "completed"];
    if (proj && !JOB.includes(proj.status)) {
      await markProjectBooked(db, invoice.project_id, invoice.contract_id).catch((e) => console.error("[invoice/book-processing]", String(e)));
    }
  }

  const project = await db.prepare(
    `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(invoice.project_id).first().catch(() => null);
  await notifyStaffPayment(env, { invoice, project, kind: "processing", method, amountCents: invoice.amount_cents }).catch(() => {});
  return { ok: true };
}

// A processing payment failed (e.g. an ACH bank transfer bounced). Revert the
// invoice to 'open' so it's payable again and alert the office. We do NOT
// auto-unbook the job — the office decides — but the email flags it. No-op if
// the invoice is already paid or void.
export async function markInvoiceFailed(env, invoice, { method = "us_bank_account" } = {}) {
  const db = env.DB;
  const fresh = await db.prepare(`SELECT status FROM invoices WHERE id=?1`).bind(invoice.id).first().catch(() => null);
  const cur = fresh?.status || invoice.status;
  if (cur === "paid" || cur === "void") return { already: true };
  await db.prepare(`UPDATE invoices SET status='open', updated_at=datetime('now') WHERE id=?1`).bind(invoice.id).run();
  await recordActivity(db, {
    entityType: "project", entityId: invoice.project_id, action: "invoice-payment-failed",
    actorKind: "customer", actorName: "Stripe",
    details: { invoice_id: invoice.id, number: invoice.number, method },
  }).catch(() => {});
  const project = await db.prepare(
    `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(invoice.project_id).first().catch(() => null);
  await notifyStaffPayment(env, { invoice, project, kind: "failed", method, amountCents: invoice.amount_cents }).catch(() => {});
  return { ok: true };
}

const RANK = `ORDER BY CASE status WHEN 'fully_executed' THEN 0 WHEN 'signed_by_customer' THEN 1 WHEN 'sent' THEN 2 ELSE 3 END,
               datetime(created_at) DESC LIMIT 1`;

// What a project is billed on.
// - totalCents: the whole job, every signed contract counted once
//   (_lib/job-total.js), so the later payments bill what is left of all of it.
// - the deal (one contract, or one accepted proposal before its contract
//   exists): depositCents, paymentPlan, dealTotalCents, contractId, proposalId.
//   A job can carry more than one deal (a second proposal accepted after
//   booking), and each has its own deposit. scope = { contractId, proposalId }
//   picks the deal; without one, the most authoritative contract
//   (executed > signed > sent > latest), falling back to an accepted proposal.
//   totalCents is net of the job's final-payment discount (finalDiscountCents),
//   so every later bill asks for the lower figure; the deal's own figures are not.
export async function getProjectBilling(db, projectId, scope = {}) {
  const t = await db.prepare(
    `SELECT ${contractTotalSql("?1")} AS k_total, ${acceptedTierSql("selected", "?1")} AS p_total, ${finalDiscountSql("?1")} AS fd`
  ).bind(projectId).first().catch(() => null);
  const rawTotal = t?.k_total ?? t?.p_total ?? 0;
  const finalDiscountCents = t?.fd || 0;
  const net = (gross) => Math.max(0, (gross || 0) - finalDiscountCents);

  let k = null;
  if (scope.contractId) {
    k = await db.prepare(`SELECT id, proposal_id, total_cents, deposit_cents, payment_plan, second_payment_due FROM contracts WHERE id=?1 AND project_id=?2`)
      .bind(scope.contractId, projectId).first().catch(() => null);
  }
  if (!k && scope.proposalId) {
    k = await db.prepare(`SELECT id, proposal_id, total_cents, deposit_cents, payment_plan, second_payment_due FROM contracts WHERE proposal_id=?1 AND status != 'void' ${RANK}`)
      .bind(scope.proposalId).first().catch(() => null);
  }
  if (!k && !scope.contractId && !scope.proposalId) {
    k = await db.prepare(`SELECT id, proposal_id, total_cents, deposit_cents, payment_plan, second_payment_due FROM contracts WHERE project_id=?1 ${RANK}`)
      .bind(projectId).first().catch(() => null);
  }
  if (k) {
    const dealTotal = k.total_cents || 0;
    return {
      totalCents: net(rawTotal || dealTotal), finalDiscountCents,
      dealTotalCents: dealTotal,
      // Explicit contract deposit wins (manual override); otherwise half of
      // what the customer pays.
      depositCents: k.deposit_cents && k.deposit_cents > 0 ? k.deposit_cents : depositForTotal(dealTotal),
      contractId: k.id,
      proposalId: k.proposal_id || null,
      paymentPlan: normalizePlan(k.payment_plan),
      secondPaymentDue: k.second_payment_due || null,
    };
  }
  const p = await db.prepare(
    `SELECT id, selected_total_cents, payment_plan, second_payment_due FROM proposals WHERE project_id=?1 AND status='accepted'
        ${scope.proposalId ? "AND id=?2" : ""}
      ORDER BY datetime(created_at) DESC LIMIT 1`
  ).bind(...(scope.proposalId ? [projectId, scope.proposalId] : [projectId])).first().catch(() => null);
  if (p) {
    const dealTotal = p.selected_total_cents || 0;
    return {
      totalCents: net(rawTotal || dealTotal), finalDiscountCents, dealTotalCents: dealTotal,
      depositCents: depositForPlan(normalizePlan(p.payment_plan), dealTotal, depositForTotal(dealTotal)), contractId: null, proposalId: p.id,
      paymentPlan: normalizePlan(p.payment_plan),
      secondPaymentDue: p.second_payment_due || null,
    };
  }
  return { totalCents: net(rawTotal), finalDiscountCents, dealTotalCents: 0, depositCents: 0, contractId: null, proposalId: null };
}

// The live invoice of a type already raised on a project. A deposit belongs to
// one deal: when the deal is known it matches that contract or its proposal
// (or an older deposit tied to neither), so a second contract on a booked job
// gets its own deposit instead of finding the first one's, paid (Don Bruce,
// 2026-09-01: the laundry contract was never billed).
async function existingInvoice(db, projectId, type, deal = null) {
  if (deal && (deal.contractId || deal.proposalId)) {
    return await db.prepare(
      `SELECT * FROM invoices WHERE project_id=?1 AND type=?2 AND status != 'void'
          AND (contract_id=?3 OR proposal_id=?4 OR (contract_id IS NULL AND proposal_id IS NULL))
        ORDER BY id DESC LIMIT 1`
    ).bind(projectId, type, deal.contractId || -1, deal.proposalId || -1).first().catch(() => null);
  }
  return await db.prepare(
    `SELECT * FROM invoices WHERE project_id=?1 AND type=?2 AND status != 'void' ORDER BY id DESC LIMIT 1`
  ).bind(projectId, type).first().catch(() => null);
}

// Create an invoice (idempotent for deposit/balance per project) and email the
// customer a pay link. Best-effort email; the invoice is always created.
// opts: { projectId, type, amountCents?, description?, proposalId?, contractId?, actor?, send=true,
//         early? — a balance billed when the install is scheduled, not on the day }
export async function createInvoice(env, opts) {
  const db = env.DB;
  const { projectId, type } = opts;
  if (!projectId || !type) throw new Error("projectId + type required");

  // Dedup the three scheduled milestones — don't double-bill if multiple
  // triggers fire (e.g. a reschedule re-setting the install date, or a job
  // marked "installing" and then "completed").
  const scope = { contractId: opts.contractId || null, proposalId: opts.proposalId || null };
  const billing = await getProjectBilling(db, projectId, type === "deposit" ? scope : {});
  if (type === "deposit" || type === "scheduling" || type === "balance") {
    const dupe = await existingInvoice(db, projectId, type, type === "deposit" ? billing : null);
    if (dupe) return { invoice: dupe, deduped: true };
  }

  /* 50/25/25 always (Michael, 2026-11-20: "make sure the invoices are still set
     for 50/25/25"). The final payment never goes out without the 25% scheduling
     payment before it. A job moved straight to Installing (the stage bar, "Start
     install now", the cron on install day, completion) or booked for today used
     to bill the whole remaining 50% as one "Final payment" (jobs 44 and 72 on
     2026-11-16). Now the scheduling invoice is raised first, so the balance
     bills the last 25%. Only the "Invoice the full remaining balance" box
     (`early`) skips it, and a scheduling invoice someone voided stays voided. */
  /* Quarters (25/25/25/25): the dated second 25% is billed before the
     scheduling and final invoices, so they split the half that is left. */
  if ((type === "scheduling" || type === "balance") && opts.amountCents == null && billing.paymentPlan === "quarters") {
    await ensureSecondPayment(env, projectId, { actor: opts.actor, send: opts.send })
      .catch((e) => console.error("[invoice/second-before-scheduling]", String(e)));
  }

  if (type === "balance" && !opts.early && opts.amountCents == null && billing.paymentPlan !== "full") {
    const sched = await db.prepare(
      `SELECT id FROM invoices WHERE project_id=?1 AND type='scheduling' LIMIT 1`
    ).bind(projectId).first().catch(() => null);
    if (!sched) {
      await createInvoice(env, { projectId, type: "scheduling", actor: opts.actor, send: opts.send })
        .catch((e) => console.error("[invoice/scheduling-before-balance]", String(e)));
    }
  }

  const project = await db.prepare(
    `SELECT p.*, c.name AS contact_name, c.email AS contact_email
       FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(projectId).first();
  if (!project) throw new Error("project not found");

  // Resolve the amount when not explicitly passed.
  let amountCents = opts.amountCents;
  let discountCents = 0;
  if (amountCents == null) {
    if (type === "deposit") amountCents = billing.depositCents;
    else if (type === "scheduling" || type === "balance") {
      // What's left = job total minus everything already invoiced (any non-void
      // invoice), so a deposit that was upgraded to a full payment leaves $0 to
      // bill instead of double-charging.
      const inv = await db.prepare(
        `SELECT COALESCE(SUM(amount_cents),0) AS n, COALESCE(SUM(discount_cents),0) AS d FROM invoices WHERE project_id=?1 AND status != 'void'`
      ).bind(projectId).first().catch(() => null);
      const rest = Math.max(0, billing.totalCents - (inv?.n || 0));
      // The job's final-payment discount not yet shown on an invoice. It comes
      // off the final payment alone, so the scheduling half is figured as if
      // it weren't there.
      const unshown = Math.max(0, (billing.finalDiscountCents || 0) - (inv?.d || 0));
      // Scheduling takes half of what's left (25% of the job when the deposit
      // landed at the standard 50%); the final balance then sweeps up the
      // remainder, so the two always sum to `rest` with no rounding leak.
      if (type === "scheduling") amountCents = Math.min(rest, Math.round((rest + unshown) / 2));
      else { amountCents = rest; discountCents = rest > 0 ? unshown : 0; }
    } else if (type === "full") amountCents = billing.totalCents;
    else amountCents = 0;
  }
  amountCents = Math.round(amountCents || 0);
  if (amountCents <= 0) return { skipped: true, reason: "zero_amount" };

  /* Percentages are computed from what this invoice actually bills, never
     asserted. The deposit floor can push the first payment above 50%, and an
     install booked for today collapses the last two payments into one invoice
     for 50% — a hard-coded "(25%)" then prints a number the customer can see is
     not the number they are being charged. */
  const pctBase = type === "deposit" ? (billing.dealTotalCents || billing.totalCents) : billing.totalCents;
  const pctTag = pctBase > 0
    ? ` (${Math.round((amountCents / pctBase) * 100)}%)`
    : "";

  const description = opts.description || (
    (billing.paymentPlan === "full" && type === "deposit")
      ? "Payment in full — due at signing"
      : ({
          deposit: billing.paymentPlan === "quarters"
            ? `Deposit${pctTag} to lock in your price`
            : `Deposit${pctTag} to release your custom closet order`,
          scheduling: `${billing.paymentPlan === "quarters" ? "Third" : "Second"} payment${pctTag} — your installation is scheduled`,
          balance: opts.early
            ? `Remaining balance${pctTag} — your installation is scheduled`
            : `Final payment${pctTag} — due ${billing.paymentPlan === "quarters" ? "at completion" : "the day of installation"}`,
          full: "Custom closet project — payment",
        })[type]
  ) || "Invoice";

  const year = new Date().getUTCFullYear();
  const seq = await nextSequence(db, `invoice-${year}`);
  const number = formatDocNumber("INV", year, seq);
  const token = genToken(20);

  const row = await db.prepare(
    `INSERT INTO invoices (number, project_id, contact_id, proposal_id, contract_id, type, description, amount_cents, status, view_token, author_user_id, discount_cents)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,'open',?9,?10,?11) RETURNING *`
  ).bind(
    number, projectId, project.contact_id,
    opts.proposalId || billing.proposalId || null,
    opts.contractId || billing.contractId || null,
    type, description, amountCents, token, opts.actor?.id || null, discountCents,
  ).first();

  await recordActivity(db, {
    entityType: "project", entityId: projectId, action: "invoice-created",
    actorKind: opts.actor?.id ? "admin" : "system", actorId: opts.actor?.id || null, actorName: opts.actor?.name || "auto",
    details: { invoice_id: row.id, number, type, amount_cents: amountCents },
  }).catch(() => {});

  if (opts.send !== false && project.contact_email) {
    await sendInvoiceEmail(env, row, project).catch((e) => console.error("[invoice-email]", String(e)));
  }
  return { invoice: row, created: true };
}

/* Marking a job completed bills whatever is still owed. The final (balance)
   invoice is normally raised earlier, when the crew is marked on site, so by
   completion it usually exists and createInvoice's dedup stays silent: the
   customer heard nothing at the finish (the Marquart job, 2026-09-30, whose
   balance went out four days before). So on completion:
   - raise the balance if it was never raised (that also emails it);
   - bill any money still uninvoiced (a contract raised after the balance went
     out) as one more invoice for the remainder;
   - re-send the balance invoice if it is still unpaid, unless it went out in the
     last 12 hours (install day's own invoice, then "completed" that afternoon). */
export async function billOnCompletion(env, projectId, actor) {
  const db = env.DB;
  const r = await createInvoice(env, { projectId, type: "balance", actor });
  if (!r.deduped) return r;

  const billing = await getProjectBilling(db, projectId);
  const inv = await db.prepare(
    `SELECT COALESCE(SUM(amount_cents),0) AS n FROM invoices WHERE project_id=?1 AND status != 'void'`
  ).bind(projectId).first().catch(() => null);
  const rest = Math.max(0, (billing.totalCents || 0) - (inv?.n || 0));
  const out = { invoice: r.invoice, deduped: true };
  if (rest > 0) {
    out.remainder = await createInvoice(env, {
      projectId, type: "custom", amountCents: rest,
      description: "Final payment — remaining project balance", actor,
    });
  }

  const bal = await db.prepare(
    `SELECT *, (datetime(created_at) > datetime('now','-12 hours')) AS recent FROM invoices WHERE id=?1`
  ).bind(r.invoice.id).first().catch(() => null);
  if (bal && bal.status === "open" && (bal.amount_paid_cents || 0) < bal.amount_cents && !bal.recent) {
    const s = await sendInvoiceEmail(env, bal);
    out.resent = !!s?.ok;
    await recordActivity(db, {
      entityType: "project", entityId: projectId, action: "invoice-resent",
      actorKind: actor?.id ? "admin" : "system", actorId: actor?.id || null, actorName: actor?.name || "auto",
      details: { invoice_id: bal.id, number: bal.number, reason: "completed", ok: out.resent },
    }).catch(() => {});
  }
  return out;
}

export async function sendInvoiceEmail(env, invoice, project) {
  const db = env.DB;
  if (!project) {
    project = await db.prepare(
      `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
    ).bind(invoice.project_id).first();
  }
  if (!project?.contact_email) return { skipped: true, reason: "no_email" };

  const payUrl = `${SITE_URL}/invoice/?t=${invoice.view_token}`;
  const first = (project.contact_name || "there").split(" ")[0];
  const labelByType = { deposit: "deposit", scheduling: "scheduling payment", balance: "final payment", full: "payment" };
  const label = labelByType[invoice.type] || "payment";
  // What is still owed on it: a re-send after a partial in-person payment asks
  // for the rest, which is all the pay page charges.
  const due = Math.max(0, (invoice.amount_cents || 0) - (invoice.amount_paid_cents || 0)) || invoice.amount_cents;
  const subject = `Invoice ${invoice.number} — ${money(due)} ${invoice.type === "deposit" ? "deposit" : "due"}`;
  // The job's final-payment discount, where this invoice carries it.
  const disc = invoice.discount_cents || 0;

  // Type-specific clarity note. A scheduling invoice is only part of the job —
  // spell out the payment structure and the exact amount that follows on
  // install day, so the customer knows this isn't the full remaining balance.
  let note = "", noteText = "";
  if (invoice.type === "scheduling" || invoice.type === "balance") {
    const billing = await getProjectBilling(db, invoice.project_id).catch(() => ({ totalCents: 0 }));
    /* Same rule as the description: state the share this invoice actually
       represents rather than the one the standard schedule assumes. An install
       booked for the same day bills the last two payments together, so the
       "final payment" below is 50% of the job, not 25%. */
    const pctOf = (cents) => ((billing.totalCents || 0) > 0 ? Math.round((cents / billing.totalCents) * 100) : null);
    const thisPct = pctOf(invoice.amount_cents);
    const CARD = "background:#FDF0EA;border-left:3px solid #C0552B;padding:12px 14px;border-radius:6px;margin:14px 0;font-size:14px;line-height:1.5";

    if (invoice.type === "scheduling") {
      const invoiced = await db.prepare(
        `SELECT COALESCE(SUM(amount_cents),0) AS n FROM invoices WHERE project_id=?1 AND status != 'void'`
      ).bind(invoice.project_id).first().catch(() => null);
      const finalBalance = Math.max(0, (billing.totalCents || 0) - (invoiced?.n || 0));
      const finalPct = pctOf(finalBalance);
      const share = thisPct == null ? "a portion of" : `just ${thisPct}% of`;
      const finalPhrase = finalBalance > 0
        ? `The remaining <strong>${money(finalBalance)}</strong>${finalPct == null ? "" : ` (the final ${finalPct}%)`} will be automatically invoiced on your installation day`
        : `The remaining balance will be invoiced on your installation day`;
      note = `<p style="${CARD}">
        <strong>This is ${share} your project total</strong>, due now to lock in your installation date. ${finalPhrase} — nothing else is due before then.</p>`;
      noteText = `This is ${share} your project total, due now to schedule your install.`
        + (finalBalance > 0
            ? ` The remaining ${money(finalBalance)}${finalPct == null ? "" : ` (final ${finalPct}%)`} will be invoiced on install day.`
            : ` The remaining balance is billed on install day.`);
    } else if (String(invoice.description || "").startsWith("Remaining balance")) {
      // Billed in full when the install was scheduled (createInvoice's `early`).
      const share = thisPct == null ? "the rest of your project" : `the last ${thisPct}% of your project`;
      note = `<p style="${CARD}">
        <strong>This is your remaining balance</strong> — ${share}. Once it's paid, nothing else is due.</p>`;
      noteText = `This is your remaining balance — ${share}. Once it's paid, nothing else is due.`;
    } else {
      const share = thisPct == null ? "the remainder of your project" : `the last ${thisPct}% of your project`;
      note = `<p style="${CARD}">
        <strong>This is your final payment</strong> — ${share}, due on installation day.</p>`;
      noteText = `This is your final payment — ${share}, due on installation day.`;
    }
  }

  const html = brandedEmail({
    title: `Your ${label} invoice is ready`,
    body: `
      <p>Hi ${first},</p>
      <p>Here's your ${label} invoice for your custom closet project:</p>
      <table style="border-collapse:collapse;margin:8px 0 4px">
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Invoice</td><td style="padding:4px 0;font-weight:600">${invoice.number}</td></tr>
        ${disc > 0 ? `<tr><td style="padding:4px 16px 4px 0;color:#6B6457">Discount${project.final_discount_note ? ` (${escapeHtml(project.final_discount_note)})` : ""}</td><td style="padding:4px 0;color:#067647;font-weight:600">−${money(disc)}</td></tr>` : ""}
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Amount due</td><td style="padding:4px 0;font-weight:700;font-size:18px">${money(due)}</td></tr>
      </table>
      <p>${invoice.description}.</p>
      ${note}
      <p>We ask that you pay by <strong>bank transfer (ACH)</strong> when you can. The button below opens your invoice with it selected: choose your bank and sign in, or enter your routing and account number. A card or digital wallet works too, or make your check for <strong>${money(due)}</strong> payable to <strong>National Closet Company</strong> and hand it to your Project Manager.</p>
    `,
    ctaLabel: `Pay ${money(due)}`,
    ctaUrl: payUrl,
  });
  const text = `Invoice ${invoice.number}: ${money(due)} due.`
    + (disc > 0 ? `\nIncludes a ${money(disc)} discount${project.final_discount_note ? ` (${project.final_discount_note})` : ""}.` : "")
    + (noteText ? `\n${noteText}` : "") + `\nPay online by bank transfer (ACH), our preferred method: ${payUrl}\nA card or digital wallet works too, or pay by check, payable to National Closet Company, handed to your Project Manager.`;
  const messageId = makeMessageId();
  const to = project.contact_name ? `${project.contact_name} <${project.contact_email}>` : project.contact_email;

  const res = await sendEmail(env, { to, subject, html, text, messageId });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to, subject, html, text, messageId,
    projectId: invoice.project_id, contactId: project.contact_id, leadId: project.lead_id || null,
    templateKind: `invoice_${invoice.type}`, status: failed ? "failed" : "sent",
    errorCode: failed ? (res?.reason || "send_error") : null,
    errorMessage: failed ? (res?.error || "send_failed").toString().slice(0, 240) : null,
  });
  return { ok: !failed };
}

// Email a receipt for a single payment that does NOT settle the invoice in full
// (a partial in-person payment). markInvoicePaid sends its own "paid in full"
// receipt; this one shows the remaining balance on the invoice so the customer
// knows what's still owed. Best-effort + logged to Messages.
export async function sendPaymentReceipt(env, invoice, { amountCents, method = "manual", paidAt, paidToDate } = {}) {
  const db = env.DB;
  const project = await db.prepare(
    `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(invoice.project_id).first().catch(() => null);
  if (!project?.contact_email) return { skipped: true, reason: "no_email" };

  const first = (project.contact_name || "there").split(" ")[0];
  const total = invoice.amount_cents || 0;
  const paid = paidToDate != null ? paidToDate : (invoice.amount_paid_cents || 0);
  const balance = Math.max(0, total - paid);
  const whenLabel = paidAt ? new Date(paidAt.replace(" ", "T") + "Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) : null;

  const subject = `Payment received — ${money(amountCents)} (${invoice.number})`;
  const html = brandedEmail({
    title: "Payment received — thank you!",
    body: `
      <p>Hi ${first},</p>
      <p>This confirms we've received your payment of <strong>${money(amountCents)}</strong> toward invoice <strong>${invoice.number}</strong>${method && method !== "manual" ? ` (${method})` : ""}.${whenLabel ? ` Received ${whenLabel}.` : ""} Thank you!</p>
      <table style="border-collapse:collapse;margin:8px 0 4px">
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Payment received</td><td style="padding:4px 0;font-weight:600">${money(amountCents)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Invoice total</td><td style="padding:4px 0">${money(total)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Paid to date</td><td style="padding:4px 0">${money(paid)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Balance due</td><td style="padding:4px 0;font-weight:700;font-size:18px">${money(balance)}</td></tr>
      </table>
      <p>Your remaining balance of <strong>${money(balance)}</strong> can be paid online anytime using the button below, or by check payable to <strong>National Closet Company</strong>, handed to your Project Manager.</p>
    `,
    ctaLabel: `Pay remaining ${money(balance)}`,
    ctaUrl: `${SITE_URL}/invoice/?t=${invoice.view_token}`,
  });
  const text = `Payment received: ${money(amountCents)} toward ${invoice.number}.\n`
    + `Paid to date: ${money(paid)} of ${money(total)}.\nBalance due: ${money(balance)}.\n`
    + `Pay the remaining balance online: ${SITE_URL}/invoice/?t=${invoice.view_token}\nOr by check, payable to National Closet Company.`;
  const messageId = makeMessageId();
  const to = project.contact_name ? `${project.contact_name} <${project.contact_email}>` : project.contact_email;
  const res = await sendEmail(env, { to, subject, html, text, messageId });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to, subject, html, text, messageId,
    projectId: invoice.project_id, contactId: project.contact_id, leadId: project.lead_id || null,
    templateKind: "invoice_receipt", status: failed ? "failed" : "sent",
  }).catch(() => {});
  return { ok: !failed };
}

// Resend the ACH micro-deposit bank-verification link. When a customer pays by
// a manually-entered US bank account, Stripe holds the PaymentIntent in
// requires_action / verify_with_microdeposits until they confirm two small
// (<$1) deposits. Stripe has no API to "resend" its own verification email, but
// the hosted_verification_url stays valid — so we fetch it live and email it.
// Returns { skipped, reason } when the invoice isn't actually awaiting
// verification, so the caller can show a clear message.
export async function sendBankVerificationEmail(env, invoice, project) {
  const db = env.DB;
  if (!invoice.stripe_payment_intent_id) return { skipped: true, reason: "no_payment" };
  if (!project) {
    project = await db.prepare(
      `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
    ).bind(invoice.project_id).first();
  }
  if (!project?.contact_email) return { skipped: true, reason: "no_email" };

  const pi = await retrievePaymentIntent(env, invoice.stripe_payment_intent_id).catch(() => null);
  if (!pi) return { skipped: true, reason: "stripe_error" };
  const na = pi.next_action || {};
  if (pi.status !== "requires_action" || na.type !== "verify_with_microdeposits") {
    return { skipped: true, reason: "not_pending_verification", status: pi.status };
  }
  const verifyUrl = na.verify_with_microdeposits?.hosted_verification_url;
  if (!verifyUrl) return { skipped: true, reason: "no_verify_url" };

  const first = (project.contact_name || "there").split(" ")[0];
  const subject = `Confirm your bank to finish your payment (${invoice.number})`;
  const html = brandedEmail({
    title: "One quick step to finish your payment",
    body: `
      <p>Hi ${first},</p>
      <p>Thanks for choosing to pay invoice <strong>${invoice.number}</strong> (${money(invoice.amount_cents)}) by bank transfer (ACH). To verify your bank account, our payment processor (Stripe) sent <strong>two small deposits</strong> — each under $1.00 — to your account. They usually arrive within <strong>1–2 business days</strong>.</p>
      <p>Once you see them, click the button below and enter the two amounts to confirm your bank and complete your payment:</p>
      <p style="font-size:13px;color:#6B6457">On your bank statement the deposits may appear from <strong>STRIPE</strong> or <strong>&ldquo;ACCTVERIFY&rdquo;</strong>. If the button doesn't work, paste this link into your browser:<br><a href="${verifyUrl}" style="color:#C0552B;word-break:break-all">${verifyUrl}</a></p>
    `,
    ctaLabel: "Confirm my bank",
    ctaUrl: verifyUrl,
  });
  const text = `Hi ${first},\n\n`
    + `To finish paying invoice ${invoice.number} (${money(invoice.amount_cents)}) by bank transfer, confirm the two small deposits (each under $1.00) Stripe sent to your account. They usually arrive within 1-2 business days.\n\n`
    + `Confirm your bank here: ${verifyUrl}\n\n`
    + `On your statement the deposits may show as STRIPE or "ACCTVERIFY".\n\n`
    + `Questions? Reply to this email or call/text 615-488-3575.\nNational Closet Company`;
  const messageId = makeMessageId();
  const to = project.contact_name ? `${project.contact_name} <${project.contact_email}>` : project.contact_email;
  const res = await sendEmail(env, { to, subject, html, text, messageId });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to, subject, html, text, messageId,
    projectId: invoice.project_id, contactId: project.contact_id, leadId: project.lead_id || null,
    templateKind: "invoice_bank_verification", status: failed ? "failed" : "sent",
    errorCode: failed ? (res?.reason || "send_error") : null,
    errorMessage: failed ? (res?.error || "send_failed").toString().slice(0, 240) : null,
  }).catch(() => {});
  return { ok: !failed };
}

// Mark an invoice paid (called by the Stripe webhook or a manual admin action).
export async function markInvoicePaid(env, invoice, { method = "card", paymentIntentId, paidAt, sendReceipt = true, feeCents } = {}) {
  const db = env.DB;
  // Re-check the live status (the passed row may be stale) so the webhook and
  // the on-page sync can't both run the booking/receipt twice.
  const fresh = await db.prepare(`SELECT status, amount_cents, amount_paid_cents FROM invoices WHERE id=?1`).bind(invoice.id).first().catch(() => null);
  if ((fresh?.status || invoice.status) === "paid") return { already: true };
  // paidAt lets an admin record an in-person payment on the date it was actually
  // collected; falls back to now (e.g. Stripe webhook).
  const when = paidAt || null;
  // This call settles the invoice IN FULL (online payment, or a manual payment
  // that covers the balance) — record the remaining amount as a ledger entry.
  const total = fresh?.amount_cents ?? invoice.amount_cents ?? 0;
  const priorPaid = fresh?.amount_paid_cents ?? invoice.amount_paid_cents ?? 0;
  const completing = Math.max(0, total - priorPaid);
  const fee = (typeof feeCents === "number" && feeCents >= 0) ? Math.round(feeCents) : null;
  await db.prepare(
    `UPDATE invoices SET status='paid', paid_at=COALESCE(?1, datetime('now')), paid_method=?2, amount_paid_cents=?3,
       stripe_payment_intent_id=COALESCE(?4, stripe_payment_intent_id), fee_cents=COALESCE(?5, fee_cents), updated_at=datetime('now') WHERE id=?6`
  ).bind(when, method, total, paymentIntentId || null, fee, invoice.id).run();
  if (completing > 0) {
    await db.prepare(
      `INSERT INTO invoice_payments (invoice_id, amount_cents, method, paid_at) VALUES (?1, ?2, ?3, COALESCE(?4, datetime('now')))`
    ).bind(invoice.id, completing, method, when).run().catch(() => {});
  }

  // Deposit OR a pay-in-full both satisfy the deposit — reflect it on the contract.
  const booksJob = invoice.type === "deposit" || invoice.type === "full";
  if (booksJob && invoice.contract_id) {
    await db.prepare(
      `UPDATE contracts SET deposit_paid=1, deposit_paid_at=COALESCE(?1, datetime('now')), deposit_paid_method=?2, updated_at=datetime('now') WHERE id=?3`
    ).bind(when, method, invoice.contract_id).run().catch(() => {});
  } else if (invoice.contract_id) {
    // Any other invoice tied to a contract whose deposit is still owed (one
    // invoice for the rest of a job, raised in place of the milestones — Don
    // Bruce, 2026-10-03) settles that deposit when it covers it.
    await db.prepare(
      `UPDATE contracts SET deposit_paid=1, deposit_paid_at=COALESCE(?1, datetime('now')), deposit_paid_method=?2, updated_at=datetime('now')
        WHERE id=?3 AND deposit_paid=0 AND ?4 >= COALESCE(deposit_cents, 0)`
    ).bind(when, method, invoice.contract_id, total).run().catch(() => {});
  }

  // Booking happens HERE — when the deposit (or a full payment) is paid, not at
  // signing. Promote the project into the booked pipeline and send the "Booked"
  // stage email, but only if it isn't already in a job stage (idempotent across
  // the webhook + the on-page payment sync + a manual mark-paid).
  if (booksJob) {
    const proj = await db.prepare(`SELECT status FROM projects WHERE id=?1`).bind(invoice.project_id).first().catch(() => null);
    const JOB = ["contracted", "scheduled_install", "installing", "completed"];
    if (proj && !JOB.includes(proj.status)) {
      await markProjectBooked(db, invoice.project_id, invoice.contract_id).catch((e) => console.error("[invoice/book]", String(e)));
      // Respect the admin's "don't email the customer" choice. Booking the job
      // is bookkeeping and always happens; the Booked email is customer-facing,
      // so it has to honour the same suppression as the receipt below —
      // otherwise unchecking the box still sends mail.
      if (sendReceipt) {
        await sendStageEmail(env, "contracted", invoice.project_id, { name: "deposit" }).catch((e) => console.error("[invoice/book-email]", String(e)));
      }
    }
  }

  await recordActivity(db, {
    entityType: "project", entityId: invoice.project_id, action: "invoice-paid",
    actorKind: "customer", actorName: "Stripe",
    details: { invoice_id: invoice.id, number: invoice.number, amount_cents: invoice.amount_cents, method },
  }).catch(() => {});

  // Receipt / confirmation email (branded + logged to Messages).
  const project = await db.prepare(
    `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(invoice.project_id).first().catch(() => null);
  if (sendReceipt && project?.contact_email) {
    const first = (project.contact_name || "there").split(" ")[0];

    // Remaining balance on the whole project = job total − everything paid so
    // far (this payment is already marked paid above, so it's included).
    const billing = await getProjectBilling(db, invoice.project_id).catch(() => ({ totalCents: 0 }));
    const paidRow = await db.prepare(
      `SELECT COALESCE(SUM(amount_cents),0) AS paid FROM invoices WHERE project_id=?1 AND status='paid'`
    ).bind(invoice.project_id).first().catch(() => null);
    const paidSum = paidRow?.paid || 0;
    const hasTotal = (billing.totalCents || 0) > 0;
    // Project-level amount still to come AFTER this invoice (e.g. the final
    // balance that follows a deposit). This is NOT a balance owed on the
    // invoice the customer just paid — that invoice is paid in full.
    const futureBalance = Math.max(0, (billing.totalCents || 0) - paidSum);
    const quarters = billing.paymentPlan === "quarters";
    const dueLong = longDate(billing.secondPaymentDue);
    const futureLabel = {
      deposit: quarters
        ? `Remaining (25% ${dueLong ? `by ${dueLong}` : "by the agreed date"}, 25% at scheduling, 25% at completion)`
        : "Remaining (25% at scheduling, 25% at install)",
      scheduling: "Remaining (due the day of installation)",
    }[invoice.type] || "Remaining project balance";

    const subject = `Receipt — ${money(invoice.amount_cents)} paid in full (${invoice.number})`;
    const html = brandedEmail({
      title: "Payment received — thank you!",
      body: `
        <p>Hi ${first},</p>
        <p>We've received your payment of <strong>${money(invoice.amount_cents)}</strong> — invoice <strong>${invoice.number}</strong> is <strong>paid in full</strong>. Thank you!</p>
        <table style="border-collapse:collapse;margin:8px 0 4px">
          <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Amount paid</td><td style="padding:4px 0;font-weight:700;font-size:18px">${money(invoice.amount_cents)}</td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#6B6457">Invoice ${invoice.number}</td><td style="padding:4px 0;color:#067647;font-weight:600">Paid in full ✓</td></tr>
          ${hasTotal && futureBalance > 0 ? `<tr><td style="padding:4px 16px 4px 0;color:#6B6457">Project total</td><td style="padding:4px 0">${money(billing.totalCents)}</td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#6B6457">${futureLabel}</td><td style="padding:4px 0;font-weight:600">${money(futureBalance)}</td></tr>` : ""}
        </table>
        ${invoice.type === "deposit" && quarters
          ? `<p>Your price is locked in.${hasTotal && futureBalance > 0 ? ` Your remaining <strong>${money(futureBalance)}</strong> is split into three payments: 25% ${dueLong ? `by ${dueLong}` : "by the agreed date"} (we'll send that invoice now), 25% once your materials arrive and we schedule your install, and the last 25% when the installation is complete.` : ""}</p>`
          : invoice.type === "deposit"
          ? `<p>Your order is now moving forward — we'll be in touch to schedule your installation.${hasTotal && futureBalance > 0 ? ` Your remaining <strong>${money(futureBalance)}</strong> is split into two payments: half once your materials arrive and we schedule your install, and half on installation day.` : ""}</p>`
          : invoice.type === "scheduling"
          ? `<p>You're on the schedule — we'll see you on install day.${hasTotal && futureBalance > 0 ? ` Your final payment of <strong>${money(futureBalance)}</strong> will be invoiced the day of installation.` : ""}</p>`
          : (hasTotal && futureBalance > 0 ? `<p>Your remaining project balance of <strong>${money(futureBalance)}</strong> will be invoiced when it's due.</p>` : "")}
        ${hasTotal && futureBalance <= 0 ? `<p>Your project is now paid in full. 🎉 Thank you for choosing National Closet Company!</p>` : ""}
      `,
    });
    const text = `Payment received: ${money(invoice.amount_cents)} — invoice ${invoice.number} paid in full. Thank you!`
      + (hasTotal && futureBalance > 0 ? `\n${futureLabel}: ${money(futureBalance)}` : (hasTotal ? `\nProject paid in full.` : ""));
    const messageId = makeMessageId();
    const to = project.contact_name ? `${project.contact_name} <${project.contact_email}>` : project.contact_email;
    const res = await sendEmail(env, { to, subject, html, text, messageId });
    const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
    await logOutboundEmail(env, {
      to, subject, html, text, messageId,
      projectId: invoice.project_id, contactId: project.contact_id, leadId: project.lead_id || null,
      templateKind: "invoice_receipt", status: failed ? "failed" : "sent",
    }).catch(() => {});
  }

  // Notify the office on every cleared payment, regardless of method.
  await notifyStaffPayment(env, { invoice, project, kind: "paid", method, amountCents: invoice.amount_cents }).catch(() => {});

  // Quarters: the paid deposit raises the dated second 25% (after the receipt,
  // so the customer reads the receipt first).
  if (invoice.type === "deposit") {
    await ensureSecondPayment(env, invoice.project_id, { send: sendReceipt })
      .catch((e) => console.error("[invoice/second-payment]", String(e)));
  }
  return { ok: true };
}

/* The quarters plan's second payment: 25% of the deal, due by the contract's
   second_payment_due, raised once (a custom invoice on the contract carrying
   that due date; one someone voided is not raised again). It is raised when
   the deposit is paid, and before any scheduling or final invoice, so those
   two split the half that is left. Does nothing on any other plan. */
export async function ensureSecondPayment(env, projectId, { actor = null, send = true } = {}) {
  const db = env.DB;
  const billing = await getProjectBilling(db, projectId);
  if (billing.paymentPlan !== "quarters" || !billing.contractId || !billing.secondPaymentDue) return { skipped: true };
  const have = await db.prepare(
    `SELECT id FROM invoices WHERE project_id=?1 AND contract_id=?2 AND type='custom' AND substr(due_date,1,10)=?3 LIMIT 1`
  ).bind(projectId, billing.contractId, billing.secondPaymentDue).first().catch(() => null);
  if (have) return { skipped: true, existing: have.id };
  const deposit = await db.prepare(
    `SELECT id FROM invoices WHERE project_id=?1 AND type IN ('deposit','full') AND status != 'void' LIMIT 1`
  ).bind(projectId).first().catch(() => null);
  if (!deposit) return { skipped: true, reason: "no_deposit" };
  const inv = await db.prepare(
    `SELECT COALESCE(SUM(amount_cents),0) AS n FROM invoices WHERE project_id=?1 AND status != 'void'`
  ).bind(projectId).first().catch(() => null);
  const rest = Math.max(0, billing.totalCents - (inv?.n || 0));
  const amountCents = Math.min(rest, Math.round((billing.dealTotalCents || billing.totalCents) * 0.25));
  if (amountCents <= 0) return { skipped: true, reason: "zero_amount" };
  const due = longDate(billing.secondPaymentDue);
  const pct = billing.totalCents > 0 ? Math.round((amountCents / (billing.dealTotalCents || billing.totalCents)) * 100) : 25;
  // Raised unsent, given its due date, then emailed, so the email shows the date.
  const r = await createInvoice(env, {
    projectId, type: "custom", amountCents, contractId: billing.contractId, actor, send: false,
    description: `Second payment (${pct}%) — due by ${due}`,
  });
  if (r?.invoice?.id) {
    await db.prepare(`UPDATE invoices SET due_date=?1, updated_at=datetime('now') WHERE id=?2`)
      .bind(billing.secondPaymentDue, r.invoice.id).run();
    if (send) {
      const fresh = await db.prepare(`SELECT * FROM invoices WHERE id=?1`).bind(r.invoice.id).first();
      const project = await db.prepare(
        `SELECT p.*, c.name AS contact_name, c.email AS contact_email FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
      ).bind(projectId).first();
      if (project?.contact_email) await sendInvoiceEmail(env, fresh, project).catch((e) => console.error("[invoice-email]", String(e)));
    }
  }
  return r;
}
