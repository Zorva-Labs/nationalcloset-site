// The confirmation every party gets the moment something goes on the calendar
// (Michael, 2026-12-17: "when scheduling a meeting, install or consult send a
// confirmation email to all parties involved"):
//
//   - the customer, when the event has one with an email: the consultation
//     confirmation, or the install / repair / meeting / phone-call one, worded
//     as a new time when it moved (appointment-emails.js);
//   - everyone assigned to it: the crew brief, now, rather than only the day
//     before and the morning of (consult-brief.js). The automatic briefs still
//     go; this claims no event_notices row.
//
// Who is "involved" is who is assigned. A visit booked with nobody on it sends
// the team nothing here: the day-before sweep still sends it to the whole
// roster, and a confirmation to everyone for every booking would be noise.
//
// Only for something still ahead and still on: never for time off, a past
// date or a cancelled or completed event. Best-effort: it never throws.
import { sendAppointmentConfirmation, canConfirmToClient } from "./appointment-emails.js";
import { sendConsultBrief } from "./consult-brief.js";
import { getAssignees } from "./team.js";
import { todayCentral } from "./dates.js";
import { CLOSED_STATUSES } from "./event-notices.js";
import { loadJob, sendInstallClientNotice, sendInstallTeamBrief } from "./schedule-notices.js";

const TIME_OFF = ["vacation", "unavailable"];

const ahead = (startAt) => String(startAt || "").slice(0, 10) >= todayCentral();
const failed = (r) => !r || r.skipped || r.error || (r.status && r.status >= 400);

async function crewOf(db, entityType, id) {
  return (await getAssignees(db, entityType, id).catch(() => [])).filter((m) => m.active !== 0 && m.email);
}

// One appointment row. `customer: false` leaves the customer out (only people
// were added); `memberIds` sends the brief to those team members only.
export async function confirmAppointment(env, appt, { customer = true, memberIds = null, rescheduled = false, actor = {} } = {}) {
  const out = { client: null, team: null };
  try {
    if (!appt) return out;
    const type = (appt.type || "consultation").toLowerCase();
    if (TIME_OFF.includes(type)) return out;
    if (CLOSED_STATUSES.includes((appt.status || "").toLowerCase())) return out;
    if (!ahead(appt.start_at)) return out;

    if (customer && appt.email && canConfirmToClient(type)) {
      const r = await sendAppointmentConfirmation(env, appt, {
        leadId: appt.lead_id || null, contactId: appt.contact_id || null, rescheduled,
      }).catch((e) => ({ error: String(e) }));
      out.client = failed(r) ? { error: r?.error || r?.reason || "send_failed" } : { sent_to: appt.email };
    }

    const crew = await crewOf(env.DB, "appointment", appt.id);
    const team = memberIds ? crew.filter((m) => memberIds.includes(m.id)) : crew;
    if (team.length) {
      const r = await sendConsultBrief(env, appt, { actor, recipients: team, assigned: true, everyone: crew });
      out.team = { sent: r.sent, sent_to: r.to, failed: r.failed };
    }
  } catch (e) {
    console.error("[schedule-confirm] appointment", appt?.id, e?.message || e);
  }
  return out;
}

// A job's install day (projects.install_date). `customer` is the client's
// install note, `kind` "confirm" or "moved"; leave it false when the stage
// email ("Scheduled") already carries the date to them.
export async function confirmInstall(env, projectId, { customer = false, kind = "confirm", memberIds = null, actor = {} } = {}) {
  const out = { client: null, team: null };
  try {
    const p = await loadJob(env.DB, projectId);
    if (!p || !p.install_date || !ahead(p.install_date) || p.status === "completed") return out;
    if (customer) out.client = await sendInstallClientNotice(env, p, kind, p.install_date, actor);
    const crew = await crewOf(env.DB, "project", projectId);
    const team = memberIds ? crew.filter((m) => memberIds.includes(m.id)) : crew;
    if (team.length) {
      const r = await sendInstallTeamBrief(env, p, { kind: "admin", ...actor }, { recipients: team, everyone: crew });
      out.team = { sent: r.sent, sent_to: r.to, failed: r.failed };
    }
  } catch (e) {
    console.error("[schedule-confirm] install", projectId, e?.message || e);
  }
  return out;
}
