import { requireAuth, json } from "../../../_lib/auth.js";
import { getPeople } from "../../../_lib/people.js";
import { deleteLeadCascade } from "../../../_lib/cascade.js";
import { leadDesigns } from "../../../_lib/lead-design.js";
import { upsertContact } from "../../../_lib/db.js";

const ALLOWED_STATUSES = new Set([
  "new",
  "contacted",
  "replied",
  "consult",
  "proposal",
  "booked",
  "installed",
  "lost",
]);
const PATCHABLE = new Set([
  "status", "assigned_to", "quoted_amount_cents",
  "name", "phone", "email",
  "interest", "message",
  "location",
  "address_street", "address_city", "address_state", "address_zip",
]);
const NOT_NULL = new Set(["name", "phone", "email"]);

export async function onRequestGet(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;
  const id = parseInt(context.params.id, 10);
  if (!Number.isFinite(id)) return json({ error: "Invalid id" }, 400);

  const lead = await context.env.DB.prepare(`SELECT * FROM leads WHERE id = ?1`).bind(id).first();
  if (!lead) return json({ error: "Not found" }, 404);

  const { results: notes } = await context.env.DB.prepare(
    `SELECT id, body, author, created_at FROM lead_notes WHERE lead_id = ?1 ORDER BY datetime(created_at) DESC`
  )
    .bind(id)
    .all();

  return json({ lead, notes, designs: await leadDesigns(context.env.DB, id), ...(await getPeople(context.env.DB, "lead", id)) });
}

export async function onRequestPatch(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;
  const id = parseInt(context.params.id, 10);
  if (!Number.isFinite(id)) return json({ error: "Invalid id" }, 400);

  let patch;
  try {
    patch = await context.request.json();
  } catch (_) {
    return json({ error: "Invalid JSON" }, 400);
  }

  const sets = [];
  const binds = [];
  for (const [k, v] of Object.entries(patch)) {
    if (!PATCHABLE.has(k)) continue;
    if (k === "status" && !ALLOWED_STATUSES.has(v)) {
      return json({ error: "Invalid status" }, 400);
    }
    // name, phone and email are NOT NULL on leads. The lead page sends null for
    // an empty box, and a lead from the two-field form has no email, so a null
    // here failed the constraint and every save on that lead was a 500
    // (2026-11-27, adding an address). Store an empty one as "".
    const val = NOT_NULL.has(k) && (v === null || v === undefined) ? "" : v;
    if (k === "name" && !String(val).trim()) return json({ error: "Name is required." }, 400);
    if (k === "phone" && !String(val).trim()) return json({ error: "Phone is required." }, 400);
    sets.push(`${k} = ?${binds.length + 1}`);
    binds.push(val);
  }
  if (!sets.length) return json({ error: "No valid fields to update." }, 400);

  sets.push(`updated_at = datetime('now')`);
  binds.push(id);
  try {
    await context.env.DB.prepare(
      `UPDATE leads SET ${sets.join(", ")} WHERE id = ?${binds.length}`
    )
      .bind(...binds)
      .run();
  } catch (e) {
    console.error("[lead patch] update failed:", e?.message || e);
    return json({ error: "Could not save the lead: " + (e?.message || "database error") }, 500);
  }

  // A lead captured by the two-field form arrives without an email, so it has
  // no contact row yet. The moment staff add one, create and link the contact
  // so proposals, bookings and the timeline all work as usual.
  if (patch.email) {
    try {
      const cur = await context.env.DB.prepare(`SELECT id, contact_id, name, phone, email FROM leads WHERE id = ?1`).bind(id).first();
      if (cur && !cur.contact_id && cur.email) {
        const cid = await upsertContact(context.env.DB, { name: cur.name, email: cur.email, phone: cur.phone, address: null });
        await context.env.DB.prepare(`UPDATE leads SET contact_id = ?1 WHERE id = ?2`).bind(cid, id).run();
      }
    } catch (e) { console.error("[lead patch] contact link failed:", e?.message || e); }
  }

  const lead = await context.env.DB.prepare(`SELECT * FROM leads WHERE id = ?1`).bind(id).first();
  return json({ lead });
}

export async function onRequestDelete(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;
  const id = parseInt(context.params.id, 10);
  if (!Number.isFinite(id)) return json({ error: "Invalid id" }, 400);
  // Deleting a lead purges EVERYTHING tied to it — its projects/jobs and their
  // full subtrees (contracts, invoices, proposals, estimates…), plus emails and
  // appointments. (D1 doesn't enforce FK cascades, so this is explicit.)
  await deleteLeadCascade(context.env.DB, id, { purge: true });
  return json({ ok: true });
}
