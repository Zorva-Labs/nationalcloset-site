// POST /api/projects/[id]/install — the install day on a job, from the
// client's Schedule tab (crm/crm-app.js → mountSchedule).
//
//   { action: "send_client", kind: "confirm" | "moved" } — email the client the
//       install date (or its new date). Logged to the job's Messages.
//   { action: "send_team" } — the crew brief for the install now: the job's
//       crew, or the whole roster when nobody is on it.
//   { action: "cancel", notify_client, notify_team } — take the date off the
//       job. A Scheduled job goes back to Booked, written here directly so the
//       "Booked" stage email does not go out again. Invoices already raised
//       stay as they are. Not once the install has started.
//
// Moving the date is the job's own PATCH { install_date }: once a job has a
// date, a new one bills nothing (functions/api/projects/[id]/index.js).
import { requireAuth, json } from "../../../_lib/auth.js";
import { recordActivity } from "../../../_lib/db.js";
import {
  loadJob, sendInstallClientNotice, sendInstallTeamBrief, sendTeamCancelNotice, jobCrew, fmtInstallDay,
} from "../../../_lib/schedule-notices.js";

export async function onRequestPost(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const id = parseInt(context.params.id, 10);
  const body = await context.request.json().catch(() => ({}));
  const db = context.env.DB;
  const p = await loadJob(db, id);
  if (!p) return json({ error: "Not found" }, 404);
  const actor = { id: auth.id, name: auth.email };

  if (body.action === "send_client") {
    const kind = body.kind === "moved" ? "moved" : "confirm";
    const r = await sendInstallClientNotice(context.env, p, kind, p.install_date, actor);
    return r.error ? json({ error: r.error }, r.error.includes("no ") ? 400 : 502) : json(r);
  }

  if (body.action === "send_team") {
    if (!p.install_date) return json({ error: "This job has no install date." }, 400);
    const r = await sendInstallTeamBrief(context.env, p, { kind: "admin", ...actor });
    if (!r.sent) return json({ error: r.reason === "no_team_members" ? "No active team members to send to." : "The brief could not be sent." }, 502);
    return json({ ok: true, sent: r.sent, sent_to: r.to, assigned: r.assigned });
  }

  if (body.action === "cancel") {
    if (!p.install_date) return json({ error: "This job has no install date." }, 400);
    if (p.status === "installing" || p.status === "completed") {
      return json({ error: "The install has started; change the date on the job instead." }, 409);
    }
    const day = p.install_date;
    await db.prepare(
      `UPDATE projects SET install_date = NULL,
              status = CASE WHEN status = 'scheduled_install' THEN 'contracted' ELSE status END,
              updated_at = datetime('now')
        WHERE id = ?1`
    ).bind(id).run();
    await recordActivity(db, {
      entityType: "project", entityId: id, action: "install-cancelled",
      actorKind: "admin", actorId: auth.id, actorName: auth.email,
      details: { install_date: day, notify_client: !!body.notify_client, notify_team: !!body.notify_team },
    });
    const out = { ok: true, client: null, team: null };
    if (body.notify_client) out.client = await sendInstallClientNotice(context.env, p, "cancelled", day, actor);
    if (body.notify_team) {
      const { recipients } = await jobCrew(db, id);
      out.team = await sendTeamCancelNotice(context.env, {
        recipients, label: "install", name: p.contact_name || p.name || "the client",
        when: fmtInstallDay(day), address: p.site_address || "",
        crmLink: `https://nationalclosetco.com/crm/project.html?id=${id}#tab=schedule`,
        entityType: "project", entityId: id,
      }, actor);
    }
    return json(out);
  }

  return json({ error: "Unknown action" }, 400);
}
