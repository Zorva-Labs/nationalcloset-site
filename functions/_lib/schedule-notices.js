// What the client's Schedule tab sends by hand (crm/crm-app.js → mountSchedule):
// the install day on a job, to the client and to the crew, and the note to the
// team that an event is off. The appointment-row emails (confirm, new time,
// cancelled) are in appointment-emails.js; the crew brief is consult-brief.js.
//
// An install day is projects.install_date, a plain date with no time, so the
// client's note names the day only. The crew brief uses the calendar's 8:00 AM
// start for it, the same as the calendar and the phone feed.
import { sendEmail, brandedEmail, escapeHtml, makeMessageId, alertSender } from "./email.js";
import { logOutboundEmail } from "./email-log.js";
import { recordActivity } from "./db.js";
import { getAssignees, listTeam } from "./team.js";
import { sendConsultBrief, briefRecipients } from "./consult-brief.js";

const SITE_URL = "https://nationalclosetco.com";
const PHONE = "615-488-3575";
const PHONE_HREF = "tel:+16154883575";

// "2026-12-03" → "Thursday, December 3, 2026" (UTC both ways, so no day shift).
export function fmtInstallDay(iso) {
  const [y, m, d] = String(iso || "").slice(0, 10).split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return String(iso || "");
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

export async function loadJob(db, projectId) {
  return db.prepare(
    `SELECT p.id, p.name, p.install_date, p.status, p.site_address, p.lead_id, p.contact_id,
            c.name AS contact_name, c.email AS contact_email, c.phone AS contact_phone,
            c.address_street, c.address_city, c.address_state, c.address_zip
       FROM projects p LEFT JOIN contacts c ON c.id = p.contact_id WHERE p.id = ?1`
  ).bind(projectId).first();
}

function jobAddress(p) {
  if (p.site_address) return p.site_address;
  const cityState = [p.address_city, p.address_state].filter(Boolean).join(", ");
  return [p.address_street, cityState, p.address_zip].filter(Boolean).join(", ");
}

// kind: "confirm" (the day is set), "moved" (a new day), "cancelled" (off the
// schedule; `day` is the date that was dropped).
export function renderInstallNotice(p, kind, day) {
  const first = (p.contact_name || "there").trim().split(/\s+/)[0];
  const when = fmtInstallDay(day);
  const address = jobAddress(p);
  const prep = `<p>Before the crew arrives, please clear the space and the area around it, and make sure there is a clear way in for us.</p>`;
  const change = `<p>If anything has changed, reply to this email or call/text us at <a href="${PHONE_HREF}">${PHONE}</a>.</p>`;
  let subject, title, body, text;
  if (kind === "cancelled") {
    subject = `Your install on ${when} is off the schedule`;
    title = "Your install date is cancelled.";
    body = `<p>Your install with National Closet Company on <strong>${escapeHtml(when)}</strong> is off the schedule.</p>
      <p>We'll be in touch to set a new date. If you'd like to pick one now, reply to this email or call/text us at <a href="${PHONE_HREF}">${PHONE}</a>.</p>`;
    text = `Your install with National Closet Company on ${when} is off the schedule.\n\n` +
      `We'll be in touch to set a new date. To pick one now, reply to this email or call/text ${PHONE}.\n`;
  } else {
    const moved = kind === "moved";
    subject = moved ? `Your install has moved to ${when}` : `Your install date is set: ${when}`;
    title = moved ? "Your install has a new date." : "Your install date is set.";
    body = `<p>${moved ? "Your install with National Closet Company has moved to:" : "Your install with National Closet Company is set for:"}</p>
      <p style="font-size:18px;color:#16140F;font-weight:600;margin:14px 0">${escapeHtml(when)}</p>
      ${address ? `<p>We'll come to:<br/><strong>${escapeHtml(address)}</strong></p>` : ""}
      ${prep}${change}`;
    text = `${moved ? "Your install with National Closet Company has moved to" : "Your install with National Closet Company is set for"} ${when}.\n\n` +
      (address ? `We'll come to:\n${address}\n\n` : "") +
      `Please clear the space and the area around it before the crew arrives.\n\n` +
      `If anything has changed, reply to this email or call/text ${PHONE}.\n`;
  }
  const html = brandedEmail({
    title, preheader: subject,
    body: `<p>Hi ${escapeHtml(first)},</p>${body}<p style="margin-top:24px">Thank you,<br/>— National Closet Company</p>`,
  });
  return { subject, html, text };
}

export async function sendInstallClientNotice(env, p, kind, day, actor = {}) {
  if (!p.contact_email) return { error: "This job's contact has no email on file." };
  if (!day) return { error: "This job has no install date." };
  const { subject, html, text } = renderInstallNotice(p, kind, day);
  const to = p.contact_name ? `${p.contact_name} <${p.contact_email}>` : p.contact_email;
  const messageId = makeMessageId();
  const res = await sendEmail(env, { to, subject, html, text, messageId }).catch((e) => ({ error: String(e) }));
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to: p.contact_email, subject, html, text, messageId,
    projectId: p.id, contactId: p.contact_id, leadId: p.lead_id || null,
    templateKind: `install_${kind}`, status: failed ? "failed" : "sent",
  }).catch(() => {});
  await recordActivity(env.DB, {
    entityType: "project", entityId: p.id, action: failed ? `install-${kind}-failed` : `install-${kind}-sent`,
    actorKind: "admin", actorId: actor.id || null, actorName: actor.name || null,
    details: { to: p.contact_email, install_date: day },
  }).catch(() => {});
  return failed ? { error: res?.error || "The email could not be sent." } : { ok: true, sent_to: p.contact_email };
}

// The job's crew, or the whole roster when nobody is on it yet — the same rule
// as a visit's brief.
async function jobCrew(db, projectId) {
  const assigned = (await getAssignees(db, "project", projectId)).filter((m) => m.active !== 0);
  if (assigned.length) return { recipients: assigned, assigned: true };
  return { recipients: await listTeam(db), assigned: false };
}

// The crew brief for an install day, built as a visit so it reads like every
// other brief (template kind 'consult_brief').
// `opts.recipients` sends it to those people only (the crew just put on the
// job), with `opts.everyone` still named as who is going.
export async function sendInstallTeamBrief(env, p, actor = {}, opts = {}) {
  if (!p.install_date) return { sent: 0, reason: "no_date" };
  const { recipients, assigned } = opts.recipients
    ? { recipients: opts.recipients, assigned: true }
    : await jobCrew(env.DB, p.id);
  if (!recipients.length) return { sent: 0, reason: "no_team_members" };
  const appt = {
    id: null, type: "install",
    start_at: `${p.install_date}T08:00:00`, end_at: `${p.install_date}T17:00:00`, duration_min: 540,
    name: p.contact_name || p.name, phone: p.contact_phone, email: p.contact_email,
    site_address: jobAddress(p), rooms: p.name || null, notes: null, contact_id: p.contact_id,
  };
  return sendConsultBrief(env, appt, {
    actor, recipients, assigned, everyone: opts.everyone,
    crmLink: `${SITE_URL}/crm/project.html?id=${p.id}#tab=schedule`,
    entityType: "project", entityId: p.id,
  });
}

// "Cancelled: …" to whoever would have been briefed. Internal; never logged to
// the client's Messages.
export async function sendTeamCancelNotice(env, { recipients, label, name, when, address, crmLink, entityType, entityId }, actor = {}) {
  if (!recipients.length) return { sent: 0, reason: "no_team_members" };
  const sender = alertSender(env);
  const subject = `Cancelled: ${label} with ${name} — ${when}`;
  let sent = 0;
  const to = [];
  for (const m of recipients) {
    const firstName = String(m.name || "").trim().split(/\s+/)[0] || "team";
    const html = brandedEmail({
      title: `Cancelled · ${name}`,
      preheader: subject,
      body: `<p>Hi ${escapeHtml(firstName)},</p>
        <p>The <strong>${escapeHtml(label)}</strong> with <strong>${escapeHtml(name)}</strong> on <strong>${escapeHtml(when)}</strong> is cancelled. It is off the calendar.</p>
        ${address ? `<p style="color:#6C665B">${escapeHtml(address)}</p>` : ""}
        <p><a href="${crmLink}" style="color:#D2683F;text-decoration:none">Open in the CRM &rarr;</a></p>`,
      signature: false,
      footer: "National Closet Company CRM · internal note · do not forward to the client",
    });
    const text = `Hi ${firstName},\n\nThe ${label} with ${name} on ${when} is cancelled. It is off the calendar.\n\n${address ? address + "\n\n" : ""}${crmLink}\n`;
    const res = await sendEmail(env, {
      from: `National Closet Co. CRM <${sender}>`, sendAs: sender,
      to: m.name ? `${m.name} <${m.email}>` : m.email,
      subject, html, text, messageId: makeMessageId(),
    }).catch((e) => ({ error: String(e) }));
    if (!(res?.skipped || res?.error || (res?.status && res.status >= 400))) { sent++; to.push(m.email); }
  }
  await recordActivity(env.DB, {
    entityType, entityId, action: sent ? "team-cancel-sent" : "team-cancel-failed",
    actorKind: "admin", actorId: actor.id || null, actorName: actor.name || null, details: { to },
  }).catch(() => {});
  return { sent, sent_to: to };
}

export { briefRecipients, jobCrew };
