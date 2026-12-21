// Who is on a lead or a job: team members (`assignments`) and vendors
// (`record_vendors`, migration 0103). One place for the leads and jobs lists,
// the lead and job pages, and /api/{leads,projects}/:id/people.
//
// `visit_crew` is separate: people who are on one of its visits but not on the
// lead or job itself. They are added on the visit; `remove_visit_members` takes
// someone off every visit of the lead or job.
import { getAssignees, getAssigneeMap, setAssignees } from "./team.js";
import { recordActivity } from "./db.js";
import { sqlIn } from "./roles.js";
import { confirmInstall } from "./schedule-confirm.js";

export const PEOPLE_TYPES = ["lead", "project"];
// Until it is booked, a lead's draft job follows the lead's people.
const BOOKED = `('contracted','scheduled_install','installing','completed')`;

async function all(db, sql, ...binds) {
  return (await db.prepare(sql).bind(...binds).all()).results || [];
}

const group = (rows) => {
  const out = {};
  for (const { entity_id, ...r } of rows) (out[entity_id] ||= []).push(r);
  return out;
};

// Vendors per record, as { [id]: [{id, name, company, role}] }.
async function vendorMap(db, type, ids) {
  return group(await all(db,
    `SELECT rv.entity_id, v.id, v.name, v.company, v.role
       FROM record_vendors rv JOIN vendors v ON v.id = rv.vendor_id
      WHERE rv.entity_type = ?1 AND rv.entity_id IN ${sqlIn(ids)} ORDER BY v.name`, type));
}

// Where a lead's or a job's visits come from: a job's are its own and its lead's.
const visitSource = (type) => type === "lead"
  ? { from: "appointments a", key: "a.lead_id" }
  : { from: "projects p JOIN appointments a ON a.project_id = p.id OR (p.lead_id IS NOT NULL AND a.lead_id = p.lead_id)", key: "p.id" };
const NOT_CANCELLED = `COALESCE(a.status,'') NOT IN ('cancelled','canceled')`;

async function visitCrewMap(db, type, ids) {
  const { from, key } = visitSource(type);
  return group(await all(db,
    `SELECT DISTINCT ${key} AS entity_id, t.id, t.name, t.email, t.role
       FROM ${from}
       JOIN assignments s ON s.entity_type = 'appointment' AND s.entity_id = a.id
       JOIN team_members t ON t.id = s.team_member_id AND t.active = 1
      WHERE ${key} IN ${sqlIn(ids)} AND ${NOT_CANCELLED}
      ORDER BY t.name`));
}

// Every visit of one lead or job with someone on it, one row per person:
// [{ member_id, id, type, start_at }]. The page names them before a removal.
export async function getVisits(db, type, id) {
  const { from, key } = visitSource(type);
  return all(db,
    `SELECT DISTINCT s.team_member_id AS member_id, a.id, a.type, a.start_at
       FROM ${from}
       JOIN assignments s ON s.entity_type = 'appointment' AND s.entity_id = a.id
      WHERE ${key} = ?1 AND ${NOT_CANCELLED} ORDER BY a.start_at`, id);
}

async function removeFromVisits(db, type, id, memberIds, actor) {
  const rows = await getVisits(db, type, id);
  const hit = new Set(rows.filter((r) => memberIds.includes(r.member_id)).map((r) => r.id));
  for (const apptId of hit) {
    const keep = (await getAssignees(db, "appointment", apptId)).map((m) => m.id).filter((m) => !memberIds.includes(m));
    await setAssignees(db, "appointment", apptId, keep, actor);
  }
}

// Puts assignees, vendors and visit_crew on each row of a list (rows have `id`).
export async function attachPeople(db, type, rows) {
  const ids = rows.map((r) => r.id);
  if (!ids.length) return rows;
  const safe = (p) => p.catch((e) => { console.error("[people]", type, e?.message || e); return {}; });
  const [team, vendors, visits] = await Promise.all([
    getAssigneeMap(db, type, ids), safe(vendorMap(db, type, ids)), safe(visitCrewMap(db, type, ids)),
  ]);
  for (const r of rows) {
    r.assignees = team[r.id] || [];
    r.vendors = vendors[r.id] || [];
    r.visit_crew = (visits[r.id] || []).filter((m) => !r.assignees.some((a) => a.id === m.id));
  }
  return rows;
}

export async function getPeople(db, type, id) {
  const [r] = await attachPeople(db, type, [{ id }]);
  return { assignees: r.assignees, vendors: r.vendors, visit_crew: r.visit_crew };
}

const intList = (v) => [...new Set((Array.isArray(v) ? v : []).map((n) => parseInt(n, 10)).filter((n) => n > 0))];

// What changes, not the whole list, so two people editing at once don't undo
// each other. Unknown ids are dropped. Returns the team members newly added.
async function applyChange(db, type, id, ch, actor) {
  let added = [];
  if (ch.addMembers.length || ch.removeMembers.length) {
    const now = (await getAssignees(db, type, id)).map((m) => m.id);
    const next = [...now, ...ch.addMembers].filter((m) => !ch.removeMembers.includes(m));
    added = (await setAssignees(db, type, id, next, actor)).added || [];
  }
  if (ch.addVendors.length || ch.removeVendors.length) {
    const before = (await vendorMap(db, type, [id]))[id] || [];
    if (ch.removeVendors.length) {
      await db.prepare(`DELETE FROM record_vendors WHERE entity_type=?1 AND entity_id=?2 AND vendor_id IN ${sqlIn(ch.removeVendors)}`)
        .bind(type, id).run();
    }
    if (ch.addVendors.length) {
      await db.prepare(
        `INSERT OR IGNORE INTO record_vendors (entity_type, entity_id, vendor_id, added_by)
         SELECT ?1, ?2, id, ?3 FROM vendors WHERE id IN ${sqlIn(ch.addVendors)}`
      ).bind(type, id, actor.name || null).run();
    }
    const after = (await vendorMap(db, type, [id]))[id] || [];
    const names = (l) => l.map((v) => v.name).join("|");
    if (names(before) !== names(after)) {
      await recordActivity(db, {
        entityType: type, entityId: id, action: "vendors-updated",
        actorKind: "admin", actorId: actor.id || null, actorName: actor.name || null,
        details: { vendors: after.map((v) => v.name) },
      }).catch(() => {});
    }
  }
  return added;
}

// body: { add_members, remove_members, remove_visit_members, add_vendors, remove_vendors } (id lists)
export async function changePeople(context, type, id, body, auth) {
  const db = context.env.DB;
  const actor = { kind: "admin", id: auth.id, name: auth.email };
  const ch = {
    addMembers: intList(body.add_members), removeMembers: intList(body.remove_members),
    addVendors: intList(body.add_vendors), removeVendors: intList(body.remove_vendors),
  };
  const added = await applyChange(db, type, id, ch, actor);
  const offVisits = intList(body.remove_visit_members);
  if (offVisits.length) await removeFromVisits(db, type, id, offVisits, actor);
  if (type === "lead") {
    for (const p of await all(db, `SELECT id FROM projects WHERE lead_id=?1 AND status NOT IN ${BOOKED}`, id)) {
      await applyChange(db, "project", p.id, ch, actor);
    }
  } else if (added.length) {
    // Same as the job's edit form: a person put on a job with an install day
    // still ahead gets its crew brief (_lib/schedule-confirm.js).
    const w = confirmInstall(context.env, id, { customer: false, memberIds: added, actor: { id: auth.id, name: auth.email } });
    if (context.waitUntil) context.waitUntil(w); else await w;
  }
  return getPeople(db, type, id);
}

// A lead's people go on the job made from it.
export async function copyLeadPeople(db, leadId, projectId) {
  try {
    await db.prepare(
      `INSERT OR IGNORE INTO assignments (entity_type, entity_id, team_member_id, assigned_by)
       SELECT 'project', ?2, team_member_id, assigned_by FROM assignments WHERE entity_type='lead' AND entity_id=?1`
    ).bind(leadId, projectId).run();
    await db.prepare(
      `INSERT OR IGNORE INTO record_vendors (entity_type, entity_id, vendor_id, added_by)
       SELECT 'project', ?2, vendor_id, added_by FROM record_vendors WHERE entity_type='lead' AND entity_id=?1`
    ).bind(leadId, projectId).run();
  } catch (e) { console.error("[people] copy", leadId, projectId, e?.message || e); }
}
