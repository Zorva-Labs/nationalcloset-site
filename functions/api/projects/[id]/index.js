import { leadDesigns } from "../../../_lib/lead-design.js";
import { requireAuth, json } from "../../../_lib/auth.js";
import { sendStageEmail, STAGE_EMAIL_KIND } from "../../../_lib/stage-emails.js";
import { createInvoice, billOnCompletion, getProjectBilling } from "../../../_lib/invoices.js";
import { deleteProjectCascade } from "../../../_lib/cascade.js";
import { todayCentral } from "../../../_lib/dates.js";
import { getAssigneeMap, setAssignees } from "../../../_lib/team.js";
import { getPeople } from "../../../_lib/people.js";
import { wallPaintSql } from "../../../_lib/painter.js";
import { confirmInstall } from "../../../_lib/schedule-confirm.js";

export async function onRequestGet(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const project = await context.env.DB
    .prepare(`SELECT p.*, c.name AS contact_name, c.email AS contact_email, c.phone AS contact_phone,
                    ${wallPaintSql("p")} AS wall_paint
              FROM projects p JOIN contacts c ON c.id=p.contact_id WHERE p.id=?1`)
    .bind(id).first();
  if (!project) return json({ error: "Not found" }, 404);
  // Join product info so the print worksheet + windows tab can show product
  // name + retail price without a second round-trip.
  const windows = (await context.env.DB.prepare(
    `SELECT w.*,
            pr.name           AS product_name,
            pr.sku            AS product_sku,
            pr.base_price_cents AS product_price_cents,
            pr.category       AS product_category
       FROM windows w
       LEFT JOIN products pr ON pr.id = w.product_id
      WHERE w.project_id = ?1
      ORDER BY w.position, w.id`
  ).bind(id).all()).results || [];
  const estimates = (await context.env.DB.prepare(`SELECT id, number, status, total_cents, valid_until, created_at FROM estimates WHERE project_id=?1 ORDER BY created_at DESC`).bind(id).all()).results || [];
  const proposals = (await context.env.DB.prepare(`SELECT id, number, status, view_token, selected_tier, selected_total_cents, job_notes, drawings_initials, drawings_confirmed_at, accepted_by_name, created_at FROM proposals WHERE project_id=?1 ORDER BY created_at DESC`).bind(id).all()).results || [];
  // Job-drawing PDFs follow the client into the job folder (linked by project_id).
  const drawings = (await context.env.DB.prepare(`SELECT id, proposal_id, filename, size_bytes, created_at FROM proposal_attachments WHERE project_id=?1 ORDER BY created_at`).bind(id).all()).results || [];
  const contracts = (await context.env.DB.prepare(`SELECT id, number, status, total_cents, deposit_cents, deposit_paid, contract_type, view_token, signed_by_customer_at, counter_signed_at, sent_at, created_at FROM contracts WHERE project_id=?1 ORDER BY created_at DESC`).bind(id).all()).results || [];

  // Appointments — directly linked to this project OR matching the contact's
  // email (legacy bookings that pre-date the project_id wiring still attribute
  // via email match). Newest first.
  const appointments = (await context.env.DB.prepare(
    `SELECT id, type, start_at, end_at, duration_min, status, source, name, email, phone, site_address, rooms, notes, created_at
       FROM appointments
      WHERE project_id = ?1
         OR (LOWER(email) = LOWER(?2) AND project_id IS NULL)
      ORDER BY start_at DESC`
  ).bind(id, project.contact_email || "").all()).results || [];

  // Original lead context (interest, message, source, UTM) if this project
  // came from a website inquiry. The lead row stays in D1 even after the
  // job is booked — the Job page is now the surface where it shows up.
  let lead = null;
  let leadNotes = [];
  if (project.lead_id) {
    lead = await context.env.DB.prepare(
      `SELECT id, name, email, phone, interest, message, source_page, utm_source, utm_medium,
              utm_campaign, referrer, created_at, status
         FROM leads WHERE id = ?1`
    ).bind(project.lead_id).first();
    // Admin's hand-typed notes on the lead carry through to the job —
    // the job page surfaces them so nothing the admin captured before
    // contract signing gets lost when the record transitions.
    leadNotes = (await context.env.DB.prepare(
      `SELECT id, body, author, created_at FROM lead_notes WHERE lead_id = ?1 ORDER BY datetime(created_at) DESC`
    ).bind(project.lead_id).all()).results || [];
  }

  // Quick email counts — full thread is on the Messages tab.
  const emailCount = await context.env.DB.prepare(
    `SELECT
       SUM(CASE WHEN direction='out' THEN 1 ELSE 0 END) AS sent,
       SUM(CASE WHEN direction='in'  THEN 1 ELSE 0 END) AS received,
       MAX(created_at) AS last_at
       FROM email_messages WHERE project_id = ?1`
  ).bind(id).first();

  // Job notes promised to the client — prefer the accepted proposal, else the latest with notes.
  const notedProposal = proposals.find((p) => p.status === "accepted" && p.job_notes) || proposals.find((p) => p.job_notes) || null;
  const jobNotes = notedProposal ? notedProposal.job_notes : null;

  // Internal staff notes on this job (never customer-facing — distinct from
  // job_notes above, which IS shown to the client on the proposal).
  const projectNotes = (await context.env.DB.prepare(
    `SELECT id, body, author, created_at FROM project_notes
      WHERE project_id = ?1 ORDER BY datetime(created_at) DESC`
  ).bind(id).all().catch(() => ({ results: [] }))).results || [];

  // Billing summary so the UI can say "paid in full" instead of leaning on the
  // deposit flag once the whole job has been collected.
  const billInfo = await getProjectBilling(context.env.DB, id).catch(() => null);
  const paidRow = await context.env.DB.prepare(
    `SELECT COALESCE(SUM(amount_paid_cents), 0) AS paid FROM invoices WHERE project_id=?1`
  ).bind(id).first().catch(() => null);
  const billTotal = billInfo?.totalCents || 0;
  const billPaid = paidRow?.paid || 0;
  const billing = {
    total_cents: billTotal, paid_cents: billPaid,
    balance_cents: Math.max(0, billTotal - billPaid),
    paid_in_full: billTotal > 0 && billPaid >= billTotal,
  };

  // Who is on this job — and who is on each of its consults, so the Visits
  // list can say who went out without a request per row.
  const people = await getPeople(context.env.DB, "project", id);
  const apptCrew = await getAssigneeMap(context.env.DB, "appointment", appointments.map((a) => a.id));
  for (const a of appointments) a.assignees = apptCrew[a.id] || [];

  return json({ project, windows, estimates, proposals, contracts, appointments, lead, lead_notes: leadNotes, email_count: emailCount, drawings, job_notes: jobNotes, lead_designs: await leadDesigns(context.env.DB, project.lead_id), notes: projectNotes, billing, ...people });
}

export async function onRequestPatch(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const body = await context.request.json().catch(() => ({}));
  const fields = [];
  const binds = [];
  const allowed = ["name","description","site_address","status","install_date","po_number"];
  for (const k of allowed) {
    if (body[k] !== undefined) { fields.push(`${k}=?${binds.length+1}`); binds.push(body[k] === "" ? null : body[k]); }
  }
  // Materials tracking toggles: a checked box stamps the current time, unchecking
  // clears it. Keys are fixed (no user SQL), so the literal expression is safe.
  const stampCols = { materials_ordered: "materials_ordered_at", materials_received: "materials_received_at",
                      materials_damaged: "materials_damaged_at", materials_missing: "materials_missing_at",
                      materials_installed: "materials_installed_at",
                      painter_booked: "painter_booked_at" };   // Option 2 jobs (_lib/painter.js)
  for (const [k, col] of Object.entries(stampCols)) {
    if (body[k] !== undefined) fields.push(`${col}=${body[k] ? "datetime('now')" : "NULL"}`);
  }
  // Who is on the job. Its own table, so it is saved apart from the columns —
  // and changing only the crew is a valid save.
  let assignees;
  if (Array.isArray(body.assignee_ids)) {
    assignees = await setAssignees(context.env.DB, "project", id, body.assignee_ids,
      { kind: "admin", id: auth.id, name: auth.email });
  }
  // People just put on a job that has an install day get its crew brief now
  // (_lib/schedule-confirm.js). Set below when the date itself changes instead.
  let installConfirm = (assignees?.added || []).length
    ? { customer: false, memberIds: assignees.added } : null;
  const runInstallConfirm = async () => {
    if (!installConfirm) return;
    const w = confirmInstall(context.env, id, { ...installConfirm, actor: { id: auth.id, name: auth.email } });
    if (context.waitUntil) context.waitUntil(w); else await w;
  };

  if (!fields.length) {
    if (assignees) { await runInstallConfirm(); return json({ ok: true, assignees }); }
    return json({ error: "Nothing to update" }, 400);
  }

  // Capture the previous status + install date so the stage email and the
  // milestone invoices only fire on a real transition (not a no-op re-save).
  let prevStatus = null, prevInstallDate = null;
  if (body.status !== undefined || body.install_date !== undefined) {
    const cur = await context.env.DB.prepare(`SELECT status, install_date FROM projects WHERE id=?1`).bind(id).first();
    prevStatus = cur?.status || null;
    prevInstallDate = cur?.install_date || null;
  }

  // Marking a job installing/completed means the materials went in — stamp it
  // now rather than waiting for the nightly sweep. COALESCE keeps the first
  // stamp if one already exists.
  // ...unless the request also toggled the box explicitly, which already set
  // this column above — assigning it twice in one UPDATE would be ambiguous.
  if ((body.status === "installing" || body.status === "completed") && body.materials_installed === undefined) {
    fields.push(`materials_installed_at = COALESCE(materials_installed_at, install_date || ' 12:00:00', datetime('now'))`);
  }
  fields.push(`updated_at=datetime('now')`);
  binds.push(id);
  await context.env.DB.prepare(`UPDATE projects SET ${fields.join(", ")} WHERE id=?${binds.length}`).bind(...binds).run();

  // Notify the client of the new stage (Booked / Scheduled / Installing /
  // Completed) and log it to Messages. Best-effort; runs after the response
  // commits so the CRM stays snappy.
  if (body.status !== undefined && body.status !== prevStatus && STAGE_EMAIL_KIND[body.status]) {
    const p = sendStageEmail(context.env, body.status, id, { id: auth.id, name: auth.email });
    if (context.waitUntil) context.waitUntil(p); else await p;
  }

  // The install day is set or moved: confirm it to everyone involved
  // (2026-12-17) — the client and the job's crew. A first date that moves the
  // job to Scheduled or Installing already tells the client in that stage
  // email, so theirs is not sent twice. `notify: false` when the caller sends
  // its own (the client's Schedule tab, whose boxes choose who hears).
  if (body.install_date && String(body.install_date) !== String(prevInstallDate || "") && body.notify !== false) {
    const stageMail = body.status !== undefined && body.status !== prevStatus && ["scheduled_install", "installing"].includes(body.status);
    installConfirm = prevInstallDate
      ? { customer: true, kind: "moved" }
      : { customer: !stageMail, kind: "confirm" };
  } else if (body.install_date && body.notify === false) {
    installConfirm = null;
  }
  await runInstallConfirm();

  // Milestone invoices (50% deposit at signing / 25% at scheduling / 25% on
  // install day). createInvoice dedups per type per project, so a reschedule or
  // an installing→completed hop can't double-bill, and each amount is figured
  // from what's still uninvoiced — a customer who paid in full gets neither.
  const milestones = [];
  let billEarly = false;
  // Setting the install date for the first time = the install is scheduled.
  if (body.install_date !== undefined && body.install_date && !prevInstallDate) {
    /* ...unless that date is today or already gone: then `balance`, which
       (since 2026-11-20, Michael: 50/25/25 always) raises the 25% scheduling
       invoice first and bills the last 25% itself, so the customer gets the two
       payments as two invoices, never one for 50%. It dedups against the
       invoice the installing/completed hop below would otherwise raise, so a
       same-day install that also starts in this PATCH bills each once. */
    // slice(0,10): the column holds a plain YYYY-MM-DD, and a value that ever
    // arrived with a time on it would sort AFTER the bare date and read as
    // future — billing 25% on the morning of the install.
    const arrived = String(body.install_date).slice(0, 10) <= todayCentral();
    // "Invoice the full remaining balance" ticked beside the date: one invoice
    // for everything still owed now, in place of the 25% scheduling payment.
    if (body.bill_balance === true && !arrived) billEarly = true;
    milestones.push(arrived || billEarly ? "balance" : "scheduling");
  }
  // The final payment is due the day of installation — fire it when the crew is
  // marked on site. Completion is a backstop for jobs that skip 'installing'.
  if ((body.status === "installing" || body.status === "completed") && body.status !== prevStatus) {
    milestones.push("balance");
  }
  // Completion bills whatever is still owed and re-sends an unpaid final invoice
  // (billOnCompletion), rather than going quiet because the balance exists.
  const completing = body.status === "completed" && prevStatus !== "completed";
  if (milestones.length) {
    // Strictly sequential: each amount is derived from what's already invoiced,
    // so running scheduling and balance concurrently (one PATCH that both sets
    // the date and starts the install) would let both claim the same money.
    const chain = (async () => {
      for (const type of new Set(milestones)) {
        const actor = { id: auth.id, name: auth.email };
        await (type === "balance" && completing
          ? billOnCompletion(context.env, id, actor)
          : createInvoice(context.env, { projectId: id, type, actor, early: type === "balance" && billEarly }))
          .catch((e) => console.error(`[invoice/${type}]`, String(e)));
      }
    })();
    if (context.waitUntil) context.waitUntil(chain); else await chain;
  }
  return json({ ok: true, assignees });
}

// DELETE /api/projects/[id]?purge=1
//
// Default behaviour wipes the project + everything FK-cascade auto-cleans
// (windows, estimates, proposals + their tiers/lines/comments, contracts +
// their lines). Appointments and email_messages have ON DELETE SET NULL, so
// without ?purge they'd stay around as orphans pointing to nothing.
//
// With ?purge=1 we do a "nuke everything related" sweep — appointments,
// email_messages, activity_log entries for the project + descendant
// proposals/contracts, AND the originating lead (with its lead_notes) when
// no other project references it. The contact row is preserved (they may
// have other jobs / be a future repeat customer); the response surfaces a
// counts summary so the UI can show what was actually deleted.
export async function onRequestDelete(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  // Deleting a job purges EVERYTHING tied to it — its full subtree plus emails,
  // appointments, and the originating lead (if no other job references it).
  const purge = true;
  const { DB } = context.env;

  // Pull the project's lead_id + contact_id BEFORE we delete it, so we can
  // walk the lead/lead_notes chain after the cascade runs.
  const proj = await DB.prepare(
    `SELECT id, lead_id, contact_id FROM projects WHERE id = ?1`
  ).bind(id).first();
  if (!proj) return json({ error: "Not found" }, 404);

  // Count what we're about to remove for the response summary.
  const summary = {
    windows:       (await DB.prepare(`SELECT COUNT(*) AS n FROM windows WHERE project_id=?1`).bind(id).first())?.n || 0,
    estimates:     (await DB.prepare(`SELECT COUNT(*) AS n FROM estimates WHERE project_id=?1`).bind(id).first())?.n || 0,
    proposals:     (await DB.prepare(`SELECT COUNT(*) AS n FROM proposals WHERE project_id=?1`).bind(id).first())?.n || 0,
    contracts:     (await DB.prepare(`SELECT COUNT(*) AS n FROM contracts WHERE project_id=?1`).bind(id).first())?.n || 0,
    invoices:      (await DB.prepare(`SELECT COUNT(*) AS n FROM invoices WHERE project_id=?1`).bind(id).first())?.n || 0,
    appointments:  (await DB.prepare(`SELECT COUNT(*) AS n FROM appointments WHERE project_id=?1`).bind(id).first())?.n || 0,
    emails:        purge ? (await DB.prepare(`SELECT COUNT(*) AS n FROM email_messages WHERE project_id=?1${proj.lead_id ? " OR lead_id=?2" : ""}`).bind(...(proj.lead_id ? [id, proj.lead_id] : [id])).first())?.n || 0 : 0,
    lead_notes:    0,
    lead_removed:  false,
  };

  // Remove the project and its ENTIRE subtree (contracts+lines, estimates+lines,
  // proposals+tiers/lines/comments, invoices+lines, windows, documents,
  // communications). D1 doesn't enforce FK cascades, so this is explicit.
  await deleteProjectCascade(DB, id, { purge });

  // On a full purge, also remove the originating lead — but only if no OTHER
  // project still references it.
  if (purge && proj.lead_id) {
    const other = await DB.prepare(`SELECT COUNT(*) AS n FROM projects WHERE lead_id=?1`).bind(proj.lead_id).first();
    if (!other?.n) {
      summary.lead_notes = (await DB.prepare(`SELECT COUNT(*) AS n FROM lead_notes WHERE lead_id=?1`).bind(proj.lead_id).first())?.n || 0;
      await DB.prepare(`DELETE FROM activity_log WHERE entity_type='lead' AND entity_id=?1`).bind(proj.lead_id).run();
      await DB.prepare(`DELETE FROM lead_notes WHERE lead_id=?1`).bind(proj.lead_id).run();
      await DB.prepare(`DELETE FROM lead_designs WHERE lead_id=?1`).bind(proj.lead_id).run();
      await DB.prepare(`DELETE FROM email_messages WHERE lead_id=?1`).bind(proj.lead_id).run();
      await DB.prepare(`DELETE FROM leads WHERE id=?1`).bind(proj.lead_id).run();
      summary.lead_removed = true;
    }
  }

  return json({ ok: true, purge, summary });
}
