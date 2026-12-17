import { requireAuth, json } from "../../../_lib/auth.js";
import { recordActivity } from "../../../_lib/db.js";
import { sendAppointmentConfirmation, sendAppointmentCancellation, canConfirmToClient } from "../../../_lib/appointment-emails.js";
import { sendTeamCancelNotice, briefRecipients } from "../../../_lib/schedule-notices.js";
import { fmtPretty } from "../../../_lib/dates.js";
import { sendConsultBrief } from "../../../_lib/consult-brief.js";
import { getAssignees, setAssignees } from "../../../_lib/team.js";
import { canSeeAppointment, isInstaller } from "../../../_lib/roles.js";
import { confirmAppointment } from "../../../_lib/schedule-confirm.js";
import { CLOSED_STATUSES } from "../../../_lib/event-notices.js";

// POST /api/appointments/[id]
//   { action: "send_confirmation" } — (re)send the client the consultation /
//     measure confirmation email for an existing booking.
//     With { rescheduled: true } it is worded as a new time. Any event with a
//     customer on it (not time off) can be confirmed.
//   { action: "send_team_brief" }   — send the crew brief now, rather than
//     waiting for the sweep. Claims no event_notices row, so the automatic
//     day-before and morning-of briefs still go.
//   { action: "cancel", notify_client, notify_team } — mark it cancelled and,
//     as ticked, email the customer and the people it was assigned to.
export async function onRequestPost(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const body = await context.request.json().catch(() => ({}));
  const appt = await context.env.DB.prepare(`SELECT * FROM appointments WHERE id=?1`).bind(id).first();
  if (!appt) return json({ error: "Not found" }, 404);

  if (body.action === "send_confirmation") {
    if (!appt.email) return json({ error: "This appointment has no email on file." }, 400);
    if (!canConfirmToClient(appt.type)) return json({ error: "Time off has no customer to confirm to." }, 400);
    const rescheduled = !!body.rescheduled;
    const res = await sendAppointmentConfirmation(context.env, appt, { leadId: appt.lead_id, contactId: appt.contact_id, rescheduled });
    if (res?.skipped || res?.error) return json({ error: res.error || "Email could not be sent." }, 502);
    await recordActivity(context.env.DB, {
      entityType: "appointment", entityId: id, action: rescheduled ? "new-time-sent" : "confirmation-sent",
      actorKind: "admin", actorId: auth.id, actorName: auth.email,
    });
    return json({ ok: true, sent_to: appt.email });
  }

  if (body.action === "cancel") {
    const db = context.env.DB;
    await db.prepare(`UPDATE appointments SET status='cancelled', updated_at=datetime('now') WHERE id=?1`).bind(id).run();
    await recordActivity(db, {
      entityType: "appointment", entityId: id, action: "cancelled",
      actorKind: "admin", actorId: auth.id, actorName: auth.email,
      details: { notify_client: !!body.notify_client, notify_team: !!body.notify_team },
    });
    const out = { ok: true, client: null, team: null };
    if (body.notify_client) {
      if (!appt.email || !canConfirmToClient(appt.type)) out.client = { error: "No email on file" };
      else {
        const res = await sendAppointmentCancellation(context.env, appt, { leadId: appt.lead_id, contactId: appt.contact_id });
        out.client = (res?.skipped || res?.error) ? { error: res.error || "Email could not be sent" } : { sent_to: appt.email };
      }
    }
    if (body.notify_team) {
      const { recipients } = await briefRecipients(db, id);
      out.team = await sendTeamCancelNotice(context.env, {
        recipients, label: eventLabel(appt.type), name: appt.name || "the client",
        when: fmtPretty(appt.start_at), address: appt.site_address || "",
        crmLink: `https://nationalclosetco.com/crm/calendar.html?appt=${id}`,
        entityType: "appointment", entityId: id,
      }, { id: auth.id, name: auth.email });
    }
    return json(out);
  }

  if (body.action === "send_team_brief") {
    const r = await sendConsultBrief(context.env, appt, { actor: { kind: "admin", id: auth.id, name: auth.email } });
    if (!r.sent) {
      return json({ error: r.reason === "no_team_members" ? "No active team members to send to." : "The brief could not be sent." }, 502);
    }
    return json({ ok: true, sent: r.sent, sent_to: r.to, assigned: r.assigned });
  }

  return json({ error: "Unknown action" }, 400);
}

export async function onRequestGet(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const row = await context.env.DB.prepare(
    `SELECT a.*, COALESCE(a.project_id, (SELECT p.id FROM projects p WHERE a.lead_id IS NOT NULL AND p.lead_id = a.lead_id ORDER BY p.id DESC LIMIT 1)) AS job_id
       FROM appointments a WHERE a.id = ?1`
  ).bind(id).first();
  if (!row) return json({ error: "Not found" }, 404);
  // An installer opens only a visit they are on or one of their jobs' visits.
  if (isInstaller(auth) && !(await canSeeAppointment(context.env.DB, auth, { id: row.id, project_id: row.job_id }))) {
    return json({ error: "Not found" }, 404);
  }
  return json({ appointment: row, assignees: await getAssignees(context.env.DB, "appointment", id) });
}

export async function onRequestPatch(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const body = await context.request.json().catch(() => ({}));
  const fields = [];
  const binds = [];
  const allowed = ["status", "start_at", "end_at", "duration_min", "notes", "rooms", "site_address", "name", "phone", "email", "type", "all_day"];
  for (const k of allowed) {
    if (body[k] === undefined) continue;
    // email and name are NOT NULL; a vacation or a meeting has no email.
    const v = k === "all_day" ? (body[k] ? 1 : 0) : (k === "email" && body[k] == null) ? "" : body[k];
    fields.push(`${k} = ?${binds.length + 1}`); binds.push(v);
  }
  // Who is going out. Its own table, so it is handled apart from the column
  // updates — and a save that only changes the crew is a valid save.
  const actor = { kind: "admin", id: auth.id, name: auth.email };
  const before = await context.env.DB.prepare(`SELECT start_at, status FROM appointments WHERE id=?1`).bind(id).first();
  let assignees;
  if (Array.isArray(body.assignee_ids)) {
    assignees = await setAssignees(context.env.DB, "appointment", id, body.assignee_ids, actor);
  }

  // Confirm the change to whoever it concerns (_lib/schedule-confirm.js): a new
  // time goes to the customer and everyone on it; a save that only puts people
  // on it goes to those people. `notify: false` when the caller sends its own
  // (the client's Schedule tab, whose boxes choose who hears).
  const confirm = async () => {
    if (body.notify === false) return;
    const row = await context.env.DB.prepare(`SELECT * FROM appointments WHERE id=?1`).bind(id).first();
    if (!row) return;
    const wasClosed = CLOSED_STATUSES.includes(String(before?.status || "").toLowerCase());
    const newTime = body.start_at !== undefined && before && row.start_at !== before.start_at;
    const reopened = wasClosed && !CLOSED_STATUSES.includes(String(row.status || "").toLowerCase());
    const added = assignees?.added || [];
    let work = null;
    if (newTime || reopened) work = confirmAppointment(context.env, row, { rescheduled: newTime, actor });
    else if (added.length) work = confirmAppointment(context.env, row, { customer: false, memberIds: added, actor });
    if (work) { if (context.waitUntil) context.waitUntil(work); else await work; }
  };

  if (!fields.length) {
    if (assignees) { await confirm(); return json({ ok: true, assignees }); }
    return json({ error: "Nothing to update" }, 400);
  }
  fields.push(`updated_at = datetime('now')`);
  binds.push(id);
  await context.env.DB
    .prepare(`UPDATE appointments SET ${fields.join(", ")} WHERE id = ?${binds.length}`)
    .bind(...binds)
    .run();
  await recordActivity(context.env.DB, {
    entityType: "appointment", entityId: id, action: "updated",
    actorKind: "admin", actorId: auth.id, actorName: auth.email,
    details: body,
  });
  await confirm();
  return json({ ok: true, assignees });
}

export async function onRequestDelete(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  await context.env.DB.prepare(`UPDATE appointments SET status='cancelled', updated_at=datetime('now') WHERE id=?1`).bind(id).run();
  await recordActivity(context.env.DB, {
    entityType: "appointment", entityId: id, action: "cancelled",
    actorKind: "admin", actorId: auth.id, actorName: auth.email,
  });
  return json({ ok: true });
}

// The event's name in the team's cancel note.
function eventLabel(type) {
  const t = (type || "consultation").toLowerCase();
  return ({ consultation: "consultation", measure: "measure visit", install: "install", repair: "repair visit",
            service: "service visit", follow_up: "follow-up", phone_call: "phone call", meeting: "meeting" })[t] || t.replace(/_/g, " ");
}
