// GET /api/leads/:id/designs            — the designs this lead sent from the 3D studio
// GET /api/leads/:id/designs?design=ID  — one of them, with the drawing (crm/design.html)
// A sales login reaches only its own leads: requireAuth checks the path's lead id.
import { requireAuth, json } from "../../../_lib/auth.js";
import { leadDesigns } from "../../../_lib/lead-design.js";

export async function onRequestGet(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;
  const id = parseInt(context.params.id, 10);
  if (!Number.isFinite(id)) return json({ error: "Invalid id" }, 400);
  const one = new URL(context.request.url).searchParams.get("design");
  if (!one) return json({ designs: await leadDesigns(context.env.DB, id) });
  const row = await context.env.DB.prepare(
    `SELECT d.id, d.created_at, d.type, d.shape, d.summary, d.design, l.name AS lead_name
       FROM lead_designs d JOIN leads l ON l.id = d.lead_id WHERE d.id = ?1 AND d.lead_id = ?2`
  ).bind(parseInt(one, 10) || 0, id).first();
  if (!row) return json({ error: "Not found" }, 404);
  const { design, ...meta } = row;
  return json({ ...meta, file: JSON.parse(design) });
}
