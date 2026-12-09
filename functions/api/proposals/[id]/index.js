import { requireAuth, json } from "../../../_lib/auth.js";
import { recomputeTierTotals, recordActivity } from "../../../_lib/db.js";
import { syncLeadQuotedFromProposal } from "../../../_lib/lifecycle.js";
import { deleteProposalDeep } from "../../../_lib/cascade.js";
import { markupLine, quoteMarkupRate } from "../../../_lib/financials.js";
import { endOfCentralDayUtc, parseValidUntil } from "../../../_lib/proposal-expiry.js";
import { normalizePlan, validDueDate } from "../../../_lib/payment-plan.js";

export async function onRequestGet(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const proposal = await context.env.DB.prepare(
    `SELECT pr.*, p.name AS project_name, p.site_address, c.id AS contact_id,
            c.name AS contact_name, c.email AS contact_email, c.phone AS contact_phone
     FROM proposals pr JOIN projects p ON p.id=pr.project_id JOIN contacts c ON c.id=p.contact_id
     WHERE pr.id=?1`
  ).bind(id).first();
  if (!proposal) return json({ error: "Not found" }, 404);
  const tiers = (await context.env.DB.prepare(`SELECT * FROM proposal_tiers WHERE proposal_id=?1 ORDER BY CASE tier WHEN 'good' THEN 1 WHEN 'better' THEN 2 WHEN 'best' THEN 3 END`).bind(id).all()).results || [];
  for (const t of tiers) {
    t.lines = (await context.env.DB.prepare(`SELECT * FROM proposal_tier_lines WHERE tier_id=?1 ORDER BY position, id`).bind(t.id).all()).results || [];
  }
  const comments = (await context.env.DB.prepare(`SELECT * FROM proposal_comments WHERE proposal_id=?1 ORDER BY created_at DESC`).bind(id).all()).results || [];
  const attachments = (await context.env.DB.prepare(`SELECT id, filename, size_bytes, created_at FROM proposal_attachments WHERE proposal_id=?1 ORDER BY created_at`).bind(id).all()).results || [];
  return json({ proposal, tiers, comments, attachments, quote_markup_rate: quoteMarkupRate(context.env) });
}

export async function onRequestPatch(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const body = await context.request.json().catch(() => ({}));

  // payment_plan: installments (50/25/25), full, or quarters (25/25/25/25 with
  // the second 25% due by second_payment_due, "YYYY-MM-DD"; _lib/payment-plan.js).
  if (body.payment_plan !== undefined) body.payment_plan = normalizePlan(body.payment_plan);
  if (body.second_payment_due !== undefined) body.second_payment_due = validDueDate(body.second_payment_due);
  if (body.payment_plan === "quarters" && body.second_payment_due === null) {
    return json({ error: "Pick the date the second 25% is due." }, 400);
  }

  // The expiration date, from the proposal page's Expiration card (2026-12-07).
  // body.expires_on = "YYYY-MM-DD" (Central): good through the end of that day,
  // kept by send/resend while it is ahead. null = back to the 2-day default.
  if (body.expires_on !== undefined) {
    const r = await setExpiry(context.env.DB, id, body.expires_on, auth);
    if (r instanceof Response) return r;
  }

  // Update proposal-level fields
  const allowed = ["status","intro","notes_internal","valid_until","default_contract_type","job_notes","promo_note","cost_rates","payment_plan","second_payment_due"];
  const fields = []; const binds = [];
  for (const k of allowed) {
    if (body[k] !== undefined) { fields.push(`${k}=?${binds.length+1}`); binds.push(body[k]); }
  }
  if (fields.length) {
    fields.push(`updated_at=datetime('now')`);
    binds.push(id);
    await context.env.DB.prepare(`UPDATE proposals SET ${fields.join(", ")} WHERE id=?${binds.length}`).bind(...binds).run();
  }

  // Update tiers (title, description, tax, lines) — body.tiers = [{ id, title, description, tax_cents, lines: [...] }]
  if (Array.isArray(body.tiers)) {
    for (const t of body.tiers) {
      if (!t.id) continue;
      const tFields = []; const tBinds = [];
      for (const k of ["title","description","tax_cents"]) {
        if (t[k] !== undefined) { tFields.push(`${k}=?${tBinds.length+1}`); tBinds.push(t[k]); }
      }
      if (tFields.length) {
        tBinds.push(t.id);
        await context.env.DB.prepare(`UPDATE proposal_tiers SET ${tFields.join(", ")} WHERE id=?${tBinds.length}`).bind(...tBinds).run();
      }
      if (Array.isArray(t.lines)) {
        const mkRate = quoteMarkupRate(context.env);
        await context.env.DB.prepare(`DELETE FROM proposal_tier_lines WHERE tier_id=?1`).bind(t.id).run();
        for (let i = 0; i < t.lines.length; i++) {
          const l = t.lines[i];
          if (!l.description) continue;
          const qty = Number(l.quantity || 1);
          const unit = parseInt(l.unit_price_cents || 0, 10);
          await context.env.DB.prepare(
            `INSERT INTO proposal_tier_lines (tier_id, description, room, quantity, unit_price_cents, line_total_cents, position, product_id, width_in, height_in, color, options)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`
          ).bind(
            t.id, l.description, l.room || null, qty, unit, markupLine(Math.round(qty*unit), mkRate), i,
            l.product_id || null,
            l.width_in != null ? Number(l.width_in) : null,
            l.height_in != null ? Number(l.height_in) : null,
            l.color || null,
            l.options || null,
          ).run();
        }
        await recomputeTierTotals(context.env.DB, t.id);
      }
    }
    // Tier line items changed → push the new "best"-tier total back to the lead
    await syncLeadQuotedFromProposal(context.env.DB, id);
  }
  await recordActivity(context.env.DB, {
    entityType: "proposal", entityId: id, action: "updated",
    actorKind: "admin", actorId: auth.id, actorName: auth.email,
  });
  return json({ ok: true });
}

async function setExpiry(DB, id, expiresOn, auth) {
  const p = await DB.prepare(`SELECT id, status, valid_until, valid_until_set FROM proposals WHERE id=?1`).bind(id).first();
  if (!p) return json({ error: "Not found" }, 404);
  if (p.status === "accepted" || p.status === "declined") {
    return json({ error: `This proposal was ${p.status}; its expiration no longer applies.` }, 400);
  }
  let validUntil = null, set = 0, status = p.status;
  if (expiresOn === null || expiresOn === "") {
    // Back to the default. Only a draft can go back (its clock starts at the
    // send); a sent proposal always has a date, so it is moved, not cleared.
    if (p.status !== "draft") return json({ error: "Pick a date: a sent proposal always has one." }, 400);
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(expiresOn))) return json({ error: "Pick a valid date." }, 400);
    validUntil = endOfCentralDayUtc(String(expiresOn));
    set = 1;
    const ahead = parseValidUntil(validUntil).getTime() > Date.now();
    // Moving the date also moves the state: an expired proposal given a later
    // date opens again for the customer; a sent one given a past date expires.
    if (p.status === "expired" && ahead) status = "sent";
    if ((p.status === "sent" || p.status === "viewed") && !ahead) status = "expired";
  }
  await DB.prepare(
    `UPDATE proposals SET valid_until=?2, valid_until_set=?3, status=?4,
       expiry_reminder_sent_at=NULL, updated_at=datetime('now') WHERE id=?1`
  ).bind(id, validUntil, set, status).run();
  await recordActivity(DB, {
    entityType: "proposal", entityId: id, action: "expiry-changed",
    actorKind: "admin", actorId: auth.id, actorName: auth.email,
    details: { from: p.valid_until_set || p.status !== "draft" ? p.valid_until : null, to: validUntil, status_from: p.status, status_to: status },
  });
  return null;
}

export async function onRequestDelete(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  // Deleting a proposal also removes the contracts + invoices it generated,
  // but leaves the parent project (job) and lead in place.
  await deleteProposalDeep(context.env.DB, parseInt(context.params.id, 10));
  return json({ ok: true });
}
