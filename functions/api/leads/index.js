import { requireAuth, json } from "../../_lib/auth.js";
import { attachPeople } from "../../_lib/people.js";
import { upsertContact, recordActivity } from "../../_lib/db.js";
import { BRANDS } from "../../_lib/brands.js";
import { salesScope, sqlIn } from "../../_lib/roles.js";

const ALLOWED_STATUSES = new Set([
  "new",
  "replied",
  "consult",
  "proposal",
  "booked",
  "installed",
  "lost",
]);

export async function onRequestGet(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;

  const url = new URL(context.request.url);
  const status = url.searchParams.get("status");
  const search = (url.searchParams.get("q") || "").trim();
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "200", 10), 500);

  const where = [];
  const binds = [];
  if (status && ALLOWED_STATUSES.has(status)) {
    where.push(`status = ?${binds.length + 1}`);
    binds.push(status);
  } else {
    // Default view hides terminal statuses — 'booked'/'installed' (the lead is
    // now a Job on /crm/project.html) and 'lost' (dead). The rows stay in D1
    // for history/attribution but are filtered out of the active Leads list and
    // Pipeline kanban by default. Caller can still see them via ?status=lost /
    // ?status=booked or ?include_archived=1.
    const includeArchived = url.searchParams.get("include_archived") === "1";
    if (!includeArchived) {
      where.push(`status NOT IN ('booked', 'installed', 'lost')`);
    }
  }
  // ?brand=NCC|NLC — which company the lead came to (migration 0081)
  const brand = (url.searchParams.get("brand") || "").toUpperCase();
  if (BRANDS.has(brand)) {
    where.push(`brand = ?${binds.length + 1}`);
    binds.push(brand);
  }
  // A sales login sees only its own leads (_lib/roles.js).
  const sc = await salesScope(context.env.DB, guard);
  if (sc) where.push(`id IN ${sqlIn(sc.leads)}`);
  if (search) {
    const like = `%${search}%`;
    const i = binds.length + 1;
    where.push(`(name LIKE ?${i} OR email LIKE ?${i + 1} OR phone LIKE ?${i + 2} OR location LIKE ?${i + 3})`);
    binds.push(like, like, like, like);
  }

  const sql = `
    SELECT id, created_at, updated_at, name, phone, email,
           address_street, address_city, address_state, address_zip, location,
           interest, message, source_page, status, assigned_to, quoted_amount_cents,
           utm_source, utm_medium, utm_campaign, gclid, referrer, brand
    FROM leads
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY datetime(created_at) DESC
    LIMIT ${limit}
  `;
  const stmt = binds.length ? context.env.DB.prepare(sql).bind(...binds) : context.env.DB.prepare(sql);
  const { results } = await stmt.all();

  await attachPeople(context.env.DB, "lead", results);

  // Quick counts by status for the sidebar
  const counts = await context.env.DB.prepare(
    `SELECT status, COUNT(*) AS n FROM leads ${sc ? `WHERE id IN ${sqlIn(sc.leads)}` : ""} GROUP BY status`
  ).all();
  const byStatus = Object.fromEntries((counts.results || []).map((r) => [r.status, r.n]));

  return json({ leads: results, counts: byStatus });
}

// POST /api/leads — admin manually adds a lead (phone call, walk-in, referral).
// Name and phone are required; email and the rest are optional. When an email is given
// we also upsert a contact so the lead ties into the customer record.
export async function onRequestPost(context) {
  const guard = await requireAuth(context);
  if (guard instanceof Response) return guard;
  const { DB } = context.env;
  const b = await context.request.json().catch(() => ({}));

  const name = (b.name || "").toString().trim();
  if (!name) return json({ error: "Name is required" }, 400);
  // Name and phone, the same two the site's form asks for (Michael, 2026-12-02).
  if (!(b.phone || "").toString().trim()) return json({ error: "Phone is required" }, 400);
  const email = (b.email || "").toString().trim() || null;
  const phone = (b.phone || "").toString().trim() || null;
  const location = (b.location || "").toString().trim() || null;
  const addressStreet = (b.address_street || "").toString().trim() || null;
  const addressCity = (b.address_city || "").toString().trim() || null;
  const addressState = (b.address_state || "").toString().trim() || null;
  const addressZip = (b.address_zip || "").toString().trim() || null;
  const interest = (b.interest || "").toString().trim() || null;
  const message = (b.message || "").toString().trim() || null;
  const status = ALLOWED_STATUSES.has(b.status) ? b.status : "new";

  let contactId = null;
  if (email) {
    try { contactId = await upsertContact(DB, { name, email, phone }); } catch { /* non-fatal */ }
  }

  const r = await DB.prepare(
    `INSERT INTO leads (name, phone, email, location, interest, message, status, source_page, contact_id,
                        address_street, address_city, address_state, address_zip)
     VALUES (?1,?2,?3,?4,?5,?6,?7,'crm-manual',?8,?9,?10,?11,?12) RETURNING id`
  ).bind(name, phone, email || "", location, interest, message, status, contactId,
         addressStreet, addressCity, addressState, addressZip).first();

  // A lead a sales rep adds is theirs (`assignments`),
  // so it stays in their book (_lib/roles.js → salesScope).
  if (guard.role === "sales" && guard.teamMemberId) {
    await DB.prepare(
      `INSERT OR IGNORE INTO assignments (entity_type, entity_id, team_member_id, assigned_by) VALUES ('lead', ?1, ?2, ?3)`
    ).bind(r.id, guard.teamMemberId, guard.email).run().catch(() => {});
  }

  await recordActivity(DB, {
    entityType: "lead", entityId: r.id, action: "created",
    actorKind: "admin", actorId: guard.id, actorName: guard.email,
    details: { source: "crm-manual", status },
  }).catch(() => {});

  return json({ id: r.id });
}
