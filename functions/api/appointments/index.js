// /api/appointments — admin list + admin manual create
import { requireAuth, json } from "../../_lib/auth.js";
import { genToken } from "../../_lib/tokens.js";
import { recordActivity, upsertContact } from "../../_lib/db.js";
import { bumpLeadStatusForward } from "../../_lib/lifecycle.js";
import { sendAppointmentConfirmation, isClientVisit } from "../../_lib/appointment-emails.js";
import { getAssigneeMap, setAssignees } from "../../_lib/team.js";
import { wallPaintSql } from "../../_lib/painter.js";
import { isInstaller, assignedProjectIds, salesScope } from "../../_lib/roles.js";

export async function onRequestGet(context) {
  const auth = await requireAuth(context);
  if (auth instanceof Response) return auth;
  const { DB } = context.env;
  const url = new URL(context.request.url);
  const from = url.searchParams.get("from") || "1900-01-01";
  const to = url.searchParams.get("to") || "2999-12-31";
  const status = url.searchParams.get("status");

  // ?lead_id= or ?project_id= — one client's events, any date: the Schedule tab
  // on the lead and the job pages (crm-app.js → mountSchedule).
  const leadQ = parseInt(url.searchParams.get("lead_id") || "", 10);
  const projectQ = parseInt(url.searchParams.get("project_id") || "", 10);
  if (Number.isFinite(leadQ) || Number.isFinite(projectQ)) {
    const all = await clientEvents(DB, { leadId: Number.isFinite(leadQ) ? leadQ : null, projectId: Number.isFinite(projectQ) ? projectQ : null });
    return json({ appointments: await scopeToInstaller(DB, auth, all) });
  }

  // Everything that overlaps the window, so a week's vacation that began last
  // month still shows on this month's days.
  let sql = `SELECT a.*, c.name AS contact_name FROM appointments a
             LEFT JOIN contacts c ON c.id = a.contact_id
             WHERE a.start_at <= ?2 AND COALESCE(a.end_at, a.start_at) >= ?1`;
  const binds = [from + "T00:00:00", to + "T23:59:59"];
  if (status) { sql += ` AND a.status = ?3`; binds.push(status); }
  sql += ` ORDER BY a.start_at ASC LIMIT 500`;
  const rows = (await DB.prepare(sql).bind(...binds).all()).results || [];

  // Installs aren't appointment rows — they live as projects.install_date. Surface
  // them here so the calendar shows them alongside consultations. Synthetic,
  // read-only events (string id "install-<n>"); the calendar links them to the
  // job rather than the appointment editor. Skipped when a status filter is set,
  // since projects use a different status vocabulary than appointments.
  let installEvents = [];
  if (!status) {
    const installs = (await DB.prepare(
      `SELECT p.id, p.name AS project_name, p.install_date, p.status, c.name AS contact_name,
              ${wallPaintSql("p")} AS wall_paint, p.painter_booked_at
         FROM projects p LEFT JOIN contacts c ON c.id = p.contact_id
        WHERE p.install_date IS NOT NULL AND p.install_date >= ?1 AND p.install_date <= ?2`
    ).bind(from, to).all().catch(() => ({ results: [] }))).results || [];
    installEvents = installs.map((p) => ({
      id: `install-${p.id}`,
      project_id: p.id,
      is_install: true,
      type: "install",
      status: p.status,
      // install_date is a plain date; give it a working-day span so it sorts
      // sensibly and reads as all-day-ish on the calendar.
      start_at: `${p.install_date}T08:00:00`,
      end_at: `${p.install_date}T17:00:00`,
      name: p.contact_name || p.project_name || "Install",
      project_name: p.project_name || null,
      wall_paint: p.wall_paint, painter_booked_at: p.painter_booked_at,
    }));
  }

  // Who is going. One query for the whole window rather than one per row, so
  // the month view can show initials without 40 round-trips.
  const apptCrew = await getAssigneeMap(DB, "appointment", rows.map((r) => r.id));
  const jobCrew = await getAssigneeMap(DB, "project", installEvents.map((e) => e.project_id));
  for (const r of rows) r.assignees = apptCrew[r.id] || [];
  for (const e of installEvents) e.assignees = jobCrew[e.project_id] || [];

  const all = [...rows, ...installEvents].sort((a, b) => (a.start_at || "").localeCompare(b.start_at || ""));
  return json({ appointments: await scopeToInstaller(DB, auth, all) });
}

// An installer's calendar is their jobs only: those jobs' installs, the
// visits on those jobs (by job, or by the lead the job came from), and any
// visit they are on themselves (_lib/roles.js).
async function scopeToInstaller(DB, auth, all) {
  // A sales login's calendar is its own book: its visits, the visits on its
  // leads and jobs, and those jobs' installs (_lib/roles.js → salesScope).
  const sc = await salesScope(DB, auth);
  if (sc) {
    return all.filter((e) => e.is_install
      ? sc.projects.includes(Number(e.project_id))
      : sc.appointments.includes(Number(e.id)));
  }
  if (isInstaller(auth)) {
    const mine = await assignedProjectIds(DB, auth);
    const leadIds = mine.length ? ((await DB.prepare(
      `SELECT lead_id FROM projects WHERE lead_id IS NOT NULL AND id IN (${mine.map(() => "?").join(",")})`
    ).bind(...mine).all()).results || []).map((r) => r.lead_id) : [];
    all = all.filter((e) => e.is_install
      ? mine.includes(e.project_id)
      : (mine.includes(e.project_id) || (e.lead_id && leadIds.includes(e.lead_id))
         || (e.assignees || []).some((m) => m.id === auth.teamMemberId)));
  }
  return all;
}

// One client's events: the appointments on the lead, on its jobs, or on the
// same contact, and each job's install day. A job page passes its job; the
// lead it came from widens it to the visits booked before the job existed.
async function clientEvents(DB, { leadId, projectId }) {
  let contactId = null;
  if (projectId) {
    const p = await DB.prepare(`SELECT lead_id, contact_id FROM projects WHERE id=?1`).bind(projectId).first();
    if (!p) return [];
    leadId = leadId || p.lead_id || null;
    contactId = p.contact_id || null;
  }
  if (leadId && !contactId) {
    const l = await DB.prepare(`SELECT contact_id FROM leads WHERE id=?1`).bind(leadId).first().catch(() => null);
    contactId = l?.contact_id || null;
  }
  const jobs = ((await DB.prepare(
    `SELECT p.id, p.name AS project_name, p.install_date, p.status, p.site_address, c.name AS contact_name,
            c.email AS contact_email, c.phone AS contact_phone,
            ${wallPaintSql("p")} AS wall_paint, p.painter_booked_at
       FROM projects p LEFT JOIN contacts c ON c.id = p.contact_id
      WHERE p.id = ?1 OR (?2 IS NOT NULL AND p.lead_id = ?2)`
  ).bind(projectId || 0, leadId).all().catch(() => ({ results: [] }))).results) || [];
  const jobIds = jobs.map((j) => j.id);
  const rows = ((await DB.prepare(
    `SELECT a.*, c.name AS contact_name FROM appointments a
       LEFT JOIN contacts c ON c.id = a.contact_id
      WHERE (?1 IS NOT NULL AND a.lead_id = ?1)
         OR (?2 IS NOT NULL AND a.contact_id = ?2)
         ${jobIds.length ? `OR a.project_id IN (${jobIds.map((_, i) => `?${i + 3}`).join(",")})` : ""}
      ORDER BY a.start_at ASC LIMIT 200`
  ).bind(leadId, contactId, ...jobIds).all()).results) || [];
  const installs = jobs.filter((p) => p.install_date).map((p) => ({
    id: `install-${p.id}`, project_id: p.id, is_install: true, type: "install", status: p.status,
    start_at: `${p.install_date}T08:00:00`, end_at: `${p.install_date}T17:00:00`,
    name: p.contact_name || p.project_name || "Install", project_name: p.project_name || null,
    email: p.contact_email || "", phone: p.contact_phone || null, site_address: p.site_address || null,
    wall_paint: p.wall_paint, painter_booked_at: p.painter_booked_at,
  }));
  const apptCrew = await getAssigneeMap(DB, "appointment", rows.map((r) => r.id));
  const jobCrew = await getAssigneeMap(DB, "project", installs.map((e) => e.project_id));
  for (const r of rows) r.assignees = apptCrew[r.id] || [];
  for (const e of installs) e.assignees = jobCrew[e.project_id] || [];
  return [...rows, ...installs].sort((a, b) => (a.start_at || "").localeCompare(b.start_at || ""));
}

export async function onRequestPost(context) {
  const auth = await requireAuth(context);
  if (auth instanceof Response) return auth;
  const { DB } = context.env;
  const body = await context.request.json().catch(() => ({}));
  // A vacation, a meeting or a phone call has no customer email; only a visit
  // that sends the customer a confirmation needs one.
  const type = body.type || "consultation";
  const required = ["start_at", "end_at", "name", ...(isClientVisit(type) ? ["email"] : [])];
  for (const k of required) {
    if (!body[k]) return json({ error: `Missing ${k}` }, 400);
  }
  const contactId = body.email
    ? await upsertContact(DB, { name: body.name, email: body.email, phone: body.phone, address: body.address || null })
    : (body.contact_id || null);
  const cancelToken = genToken(16);
  const r = await DB
    .prepare(
      `INSERT INTO appointments (contact_id, lead_id, project_id, type, start_at, end_at, duration_min, status, source,
        name, email, phone, site_address, rooms, notes, cancel_token, all_day)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)
       RETURNING id`
    )
    .bind(
      contactId,
      body.lead_id || null,
      body.project_id || null,
      type,
      body.start_at,
      body.end_at,
      body.duration_min || 60,
      body.status || "confirmed",
      body.source || "admin",
      body.name,
      body.email || "",
      body.phone || null,
      body.site_address || null,
      body.rooms || null,
      body.notes || null,
      cancelToken,
      body.all_day ? 1 : 0,
    )
    .first();
  // Auto-advance any lead this appointment is for to "consult". Two ways the
  // caller may identify the lead: body.lead_id (preferred — passed when
  // booking from the lead page) or a match on body.email (so anyone scheduling
  // a consult by email still bumps the right lead even without explicit FK).
  let leadIdForBump = body.lead_id || null;
  if (!leadIdForBump && body.email) {
    const lead = await DB.prepare(`SELECT id FROM leads WHERE LOWER(email)=?1 ORDER BY id DESC LIMIT 1`).bind(body.email.toLowerCase()).first().catch(() => null);
    if (lead) leadIdForBump = lead.id;
  }
  if (leadIdForBump && type === "consultation") {
    await bumpLeadStatusForward(DB, leadIdForBump, "consult", { actor: { kind: "admin", id: auth.id, name: auth.email } });
  }

  // Who is going out on this one. Saved before the response so the CRM never
  // shows a booking that briefly has nobody on it.
  // A visit a sales rep books with nobody on it is theirs, so it stays in their book.
  if (auth.role === "sales" && auth.teamMemberId && !(Array.isArray(body.assignee_ids) && body.assignee_ids.length)) {
    body.assignee_ids = [auth.teamMemberId];
  }
  if (Array.isArray(body.assignee_ids)) {
    await setAssignees(DB, "appointment", r.id, body.assignee_ids, { kind: "admin", id: auth.id, name: auth.email })
      .catch((e) => console.error("[appointments] assign failed:", e?.message || e));
  }

  await recordActivity(DB, {
    entityType: "appointment", entityId: r.id, action: "created",
    actorKind: "admin", actorId: auth.id, actorName: auth.email,
    details: { lead_id: leadIdForBump, type },
  });

  // Email the client their appointment details (consultation / measure visits).
  // Best-effort — never blocks the booking response. Logged to the client's CRM
  // timeline so the conversation is captured from the first touch.
  if (isClientVisit(type) && body.email) {
    const appt = {
      id: r.id, type, start_at: body.start_at, end_at: body.end_at,
      name: body.name, email: body.email, site_address: body.site_address, rooms: body.rooms, notes: body.notes,
      cancel_token: cancelToken,
    };
    const work = sendAppointmentConfirmation(context.env, appt, { leadId: leadIdForBump, contactId })
      .catch((e) => console.error("[appointments] confirm email failed:", e?.message || e));
    if (context.waitUntil) context.waitUntil(work); else await work;
  }

  return json({ id: r.id, cancel_token: cancelToken });
}
