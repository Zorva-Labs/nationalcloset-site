// GET  /api/projects/:id/people — the team members and vendors on it, and who is on which visit (_lib/people.js)
// POST { add_members, remove_members, remove_visit_members, add_vendors, remove_vendors } — id lists
import { requireAuth, json } from "../../../_lib/auth.js";
import { getPeople, getVisits, changePeople } from "../../../_lib/people.js";

async function find(context) {
  const id = parseInt(context.params.id, 10);
  return Number.isFinite(id) ? context.env.DB.prepare("SELECT id FROM projects WHERE id=?1").bind(id).first() : null;
}

export async function onRequestGet(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const row = await find(context);
  if (!row) return json({ error: "Not found" }, 404);
  const [people, visits] = await Promise.all([getPeople(context.env.DB, "project", row.id), getVisits(context.env.DB, "project", row.id)]);
  return json({ ...people, visits });
}

export async function onRequestPost(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const row = await find(context);
  if (!row) return json({ error: "Not found" }, 404);
  const body = await context.request.json().catch(() => ({}));
  return json({ ok: true, ...(await changePeople(context, "project", row.id, body || {}, auth)) });
}
