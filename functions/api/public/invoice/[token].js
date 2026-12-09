// GET /api/public/invoice/[token] — invoice summary + Stripe key + PaymentIntent
// client_secret. Every payment method enabled in the Stripe Dashboard is offered
// (automatic_payment_methods) and there is no surcharge — the amount charged is
// exactly the balance due for every method.
import { json } from "../../../_lib/auth.js";
import { createPaymentIntent, retrievePaymentIntent, updatePaymentIntentAmount, getChargeFee, EXCLUDED_PAYMENT_METHODS } from "../../../_lib/stripe.js";
import { markInvoicePaid, markInvoiceProcessing, getProjectBilling } from "../../../_lib/invoices.js";
import { dealPaidOnFile } from "../../../_lib/option-change.js";

// A stored PI is reusable only if it was created with automatic_payment_methods
// and offers none of EXCLUDED_PAYMENT_METHODS. Legacy intents (an explicit
// payment_method_types list, or one made while Klarna or Affirm was on) are recreated.
function piAcceptable(pi) {
  if (!(pi && pi.automatic_payment_methods && pi.automatic_payment_methods.enabled)) return false;
  return !(pi.payment_method_types || []).some((t) => EXCLUDED_PAYMENT_METHODS.includes(t));
}

// On a deposit/full invoice that hasn't been paid yet, the customer can choose
// to pay just the deposit or the whole job. Returns { deposit_cents, full_cents,
// current_plan } when a real choice exists, else null.
async function planInfo(db, inv) {
  if (!["deposit", "full"].includes(inv.type)) return null;
  if ((inv.amount_paid_cents || 0) > 0) return null;
  const billing = await getProjectBilling(db, inv.project_id, { contractId: inv.contract_id, proposalId: inv.proposal_id }).catch(() => null);
  const total = billing?.totalCents || 0;
  if (total <= 0) return null;
  const paidElsewhere = (await db.prepare(
    `SELECT COALESCE(SUM(amount_paid_cents),0) AS n FROM invoices WHERE project_id=?1 AND id != ?2 AND status != 'void'`
  ).bind(inv.project_id, inv.id).first().catch(() => null))?.n || 0;
  const depositCents = Math.min(billing.depositCents || 0, total);
  const fullCents = Math.max(depositCents, total - paidElsewhere);
  if (fullCents <= depositCents) return null; // deposit already covers the job
  return { deposit_cents: depositCents, full_cents: fullCents, current_plan: inv.type === "full" ? "full" : "deposit",
    payment_plan: billing.paymentPlan || "installments", second_payment_due: billing.secondPaymentDue || null };
}

// An unpaid deposit on a proposal with more than one option: the proposal's
// token, so the customer can go back and pick another (_lib/option-change.js).
async function changeOptionToken(db, inv) {
  if (!["deposit", "full"].includes(inv.type) || !inv.proposal_id || (inv.amount_paid_cents || 0) > 0) return null;
  const pr = await db.prepare(
    `SELECT view_token, (SELECT COUNT(*) FROM proposal_tiers WHERE proposal_id=proposals.id) AS n FROM proposals WHERE id=?1`
  ).bind(inv.proposal_id).first().catch(() => null);
  if (!pr || (pr.n || 0) < 2) return null;
  if (await dealPaidOnFile(db, inv.proposal_id)) return null;
  return pr.view_token;
}

// Resolve the target amount + invoice type for a chosen plan.
async function planTarget(db, inv, plan) {
  const billing = await getProjectBilling(db, inv.project_id, { contractId: inv.contract_id, proposalId: inv.proposal_id }).catch(() => null);
  const total = billing?.totalCents || 0;
  const paidElsewhere = (await db.prepare(
    `SELECT COALESCE(SUM(amount_paid_cents),0) AS n FROM invoices WHERE project_id=?1 AND id != ?2 AND status != 'void'`
  ).bind(inv.project_id, inv.id).first().catch(() => null))?.n || 0;
  const depositCents = Math.min(billing?.depositCents || 0, total);
  if (plan === "full") {
    return { amount: Math.max(depositCents, total - paidElsewhere), type: "full", description: "Payment in full for your custom closet project" };
  }
  return { amount: depositCents, type: "deposit", description: "Deposit to begin your custom closet project" };
}

function publicView(inv, project) {
  return {
    number: inv.number,
    amount_cents: inv.amount_cents,
    amount_paid_cents: inv.amount_paid_cents || 0,
    currency: inv.currency,
    description: inv.description,
    type: inv.type,
    status: inv.status,
    contact_name: project?.contact_name || "",
    project_name: project?.name || "",
    po_number: project?.po_number || "",
    discount_cents: inv.discount_cents || 0,
    discount_note: (inv.discount_cents || 0) > 0 ? (project?.final_discount_note || "") : "",
  };
}

export async function onRequestGet(context) {
  const token = context.params.token;
  const db = context.env.DB;
  const inv = await db.prepare(`SELECT * FROM invoices WHERE view_token=?1`).bind(token).first();
  if (!inv) return json({ error: "Invoice not found" }, 404);
  const project = await db.prepare(
    `SELECT p.id, p.name, p.po_number, p.final_discount_note, c.name AS contact_name, c.email AS contact_email
       FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`
  ).bind(inv.project_id).first().catch(() => null);

  if (inv.status === "void") {
    // Voided because the customer changed their option: point at the deal's
    // live invoice, so an old link still gets them to what they owe.
    let replacedBy = null;
    if (inv.proposal_id) {
      const r = await db.prepare(
        `SELECT view_token FROM invoices WHERE proposal_id=?1 AND id != ?2 AND status NOT IN ('void') ORDER BY id DESC LIMIT 1`
      ).bind(inv.proposal_id, inv.id).first().catch(() => null);
      replacedBy = r?.view_token || null;
    }
    return json({ voided: true, invoice: publicView(inv, project), replaced_by_token: replacedBy });
  }
  if (inv.status === "paid") return json({ paid: true, invoice: publicView(inv, project) });

  if (!context.env.STRIPE_SECRET_KEY) return json({ error: "Payments not configured" }, 500);

  // Only the unpaid balance is charged online (in-person payments may have
  // already covered part of it).
  const due = Math.max(0, (inv.amount_cents || 0) - (inv.amount_paid_cents || 0));
  if (due <= 0) {
    await markInvoicePaid(context.env, inv, { method: inv.paid_method || "manual" }).catch(() => {});
    return json({ paid: true, invoice: publicView({ ...inv, status: "paid" }, project) });
  }

  try {
    let pi = null;
    if (inv.stripe_payment_intent_id) {
      pi = await retrievePaymentIntent(context.env, inv.stripe_payment_intent_id).catch(() => null);
      // If a prior intent already succeeded, sync + report paid.
      if (pi && pi.status === "succeeded") {
        const method = pi.charges?.data?.[0]?.payment_method_details?.type || "card";
        const feeCents = await getChargeFee(context.env, pi);
        await markInvoicePaid(context.env, inv, { method, paymentIntentId: pi.id, feeCents });
        return json({ paid: true, invoice: publicView({ ...inv, status: "paid" }, project) });
      }
      // ACH (and any redirect-based method) comes back as "processing" — the
      // customer is done; the webhook finalizes it. Show a processing state so
      // they don't try to pay again.
      if (pi && pi.status === "processing") {
        const method = pi.charges?.data?.[0]?.payment_method_details?.type || "us_bank_account";
        await markInvoiceProcessing(context.env, inv, { method, paymentIntentId: pi.id }).catch(() => {});
        return json({ processing: true, invoice: publicView({ ...inv, status: "processing" }, project) });
      }
      // Manually-entered bank account awaiting micro-deposit verification — the
      // customer isn't done yet, but must NOT start a new payment (that would
      // orphan the pending verification). Send them back to the verify state.
      if (pi && pi.status === "requires_action" && pi.next_action?.type === "verify_with_microdeposits") {
        return json({
          microdeposit: true,
          verify_url: pi.next_action.verify_with_microdeposits.hosted_verification_url || null,
          invoice: publicView(inv, project),
        });
      }
      // Recreate stale intents: canceled, legacy explicit-method-list intents, or one that offers an excluded method.
      if (pi && (pi.status === "canceled" || !piAcceptable(pi))) pi = null;
      // Otherwise reset to the current balance (in case a partial in-person
      // payment reduced it since the intent was created).
      else if (pi && pi.amount !== due) {
        pi = await updatePaymentIntentAmount(context.env, pi.id, due).catch(() => pi);
      }
    }
    if (!pi) {
      pi = await createPaymentIntent(context.env, {
        amountCents: due,
        currency: inv.currency || "usd",
        description: `${inv.number} — ${inv.description}`,
        receiptEmail: project?.contact_email || undefined,
        metadata: { invoice_id: String(inv.id), invoice_number: inv.number, project_id: String(inv.project_id) },
        idempotencyKey: `inv_${inv.id}_v4`,   // v4 = automatic_payment_methods minus Klarna, no surcharge
      });
      await db.prepare(`UPDATE invoices SET stripe_payment_intent_id=?1, updated_at=datetime('now') WHERE id=?2`).bind(pi.id, inv.id).run();
    }
    return json({
      invoice: publicView(inv, project),
      due_cents: due,
      publishable_key: context.env.STRIPE_PUBLISHABLE_KEY,
      client_secret: pi.client_secret,
      plan: await planInfo(db, inv),
      change_option_token: await changeOptionToken(db, inv),
    });
  } catch (e) {
    return json({ error: e.message || "Stripe error" }, 502);
  }
}

// POST { action: "set_plan", plan: "deposit" | "full" } — switch the invoice
// between paying the deposit and paying the whole job, before the customer
// confirms. Updates the invoice amount/type and the live PaymentIntent amount.
export async function onRequestPost(context) {
  const token = context.params.token;
  const db = context.env.DB;
  const body = await context.request.json().catch(() => ({}));
  if (body.action !== "set_plan") return json({ error: "Unknown action" }, 400);
  const plan = body.plan === "full" ? "full" : "deposit";

  const inv = await db.prepare(`SELECT * FROM invoices WHERE view_token=?1`).bind(token).first();
  if (!inv) return json({ error: "Invoice not found" }, 404);
  if (inv.status === "paid") return json({ paid: true });
  if (inv.status === "void") return json({ error: "Invoice canceled" }, 400);
  if (!["deposit", "full"].includes(inv.type)) return json({ error: "This invoice can't be split" }, 400);
  if ((inv.amount_paid_cents || 0) > 0) return json({ error: "A payment has already been recorded" }, 400);

  const t = await planTarget(db, inv, plan);
  if (!t.amount || t.amount <= 0) return json({ error: "Nothing to charge" }, 400);
  await db.prepare(
    `UPDATE invoices SET amount_cents=?1, type=?2, description=?3, updated_at=datetime('now') WHERE id=?4`
  ).bind(t.amount, t.type, t.description, inv.id).run();
  if (inv.stripe_payment_intent_id) {
    await updatePaymentIntentAmount(context.env, inv.stripe_payment_intent_id, t.amount).catch(() => {});
  }
  return json({ ok: true, amount_cents: t.amount, plan: t.type });
}
