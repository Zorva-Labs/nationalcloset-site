// The rep's two-day follow-up (Michael, 2026-12-21; docs/automations.md → The
// rep's consult follow-up): two days after a consultation, the salesperson who
// was on it is asked how it went and where it stands, with what the CRM already
// knows beside each customer. One email per rep per morning, however many
// consults that day had. Never to the client.
//
// Who gets it: CONSULT_FOLLOWUP_TO in wrangler.toml, comma-separated addresses
// matched to the team roster. Replies go to hello@ (the default Reply-To).
import { sendEmail, brandedEmail, escapeHtml, makeMessageId, alertSender } from "./email.js";
import { recordActivity } from "./db.js";
import { centralNow, centralAt, addDays } from "./dates.js";
import { fmtDay } from "./consult-brief.js";
import { claimNotice, settleNotice, EVE_FROM_HOUR, EVE_UNTIL_HOUR } from "./event-notices.js";

const CRM = "https://nationalclosetco.com/crm";
export const NOTICE = "rep_followup";
export const DAYS_AFTER = 2;
// A consult the cron missed (an outage) is still asked about this many days late.
const CATCH_UP_DAYS = 2;

export const followupReps = (env) =>
  String(env.CONSULT_FOLLOWUP_TO || "").split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);

// D1 stamps are UTC ("2026-12-16 02:43:33"): the Central day they fall on.
const stampMs = (s) => Date.parse(String(s).replace(" ", "T").replace(/Z?$/, "Z"));
const day = (iso) => fmtDay(iso).replace(/^\w+, /, "");
const stampDay = (s) => day(centralAt(stampMs(s)).iso);

// What the CRM knows, in one or two plain sentences.
export function statusLine({ lead, proposal }, nowMs = Date.now()) {
  if (lead?.status === "lost") return "Marked lost in the CRM.";
  if (!proposal) {
    return lead?.status === "proposal"
      ? "The CRM stage is Proposal Sent, but no proposal is on file there."
      : "No proposal on file in the CRM.";
  }
  if (!proposal.sent_at) return `Proposal ${proposal.number} started, not sent.`;
  const n = Number(proposal.view_count) || 0;
  const opened = n || proposal.first_viewed_at ? (n === 2 ? "opened twice" : n > 2 ? `opened ${n} times` : "opened once") : "not opened yet";
  const lapsed = proposal.status === "expired" || (proposal.valid_until && stampMs(proposal.valid_until) < nowMs);
  const until = !proposal.valid_until ? "" : lapsed
    ? ` It expired ${stampDay(proposal.valid_until)}.` : ` It is good through ${stampDay(proposal.valid_until)}.`;
  if (proposal.status === "declined") return `Proposal ${proposal.number} sent ${stampDay(proposal.sent_at)}, declined.`;
  return `Proposal ${proposal.number} sent ${stampDay(proposal.sent_at)}, ${opened}.${until}`;
}

// The rep's consultations held between two Central moments, one row per
// customer (the latest visit), each with its lead, latest proposal and last
// note. Customers who booked are left out:
//   the sweep   a contract signed on or after the visit, or the visit's own lead booked
//               (a past customer's visit for a new space is still asked about)
//   the backlog anyone who has ever signed
// A visit during the rep's own time off is left out too: they were assigned but
// someone else went (Kelly Jordan, 2026-11-17; Michael, 2026-12-21).
// The sweep also leaves out a lead already marked lost: that is the answer.
export async function repConsults(q, memberId, { from = "0000", before, backlog = false }) {
  const rows = await q(
    `SELECT a.id, a.start_at, a.name, a.lead_id, a.project_id, a.contact_id
       FROM appointments a
       JOIN assignments s ON s.entity_type = 'appointment' AND s.entity_id = a.id AND s.team_member_id = ?1
      WHERE LOWER(COALESCE(a.type,'consultation')) = 'consultation'
        AND LOWER(COALESCE(a.status,'')) NOT IN ('canceled','cancelled','no_show','no-show')
        AND a.start_at >= ?2 AND a.start_at < ?3
        AND LOWER(a.name) NOT LIKE '%time off%'
        AND NOT EXISTS (
          SELECT 1 FROM appointments o
            JOIN assignments os ON os.entity_type = 'appointment' AND os.entity_id = o.id AND os.team_member_id = ?1
           WHERE (LOWER(o.type) IN ('unavailable','vacation') OR LOWER(o.name) LIKE '%time off%')
             AND LOWER(COALESCE(o.status,'')) NOT IN ('canceled','cancelled')
             AND o.start_at < COALESCE(a.end_at, a.start_at) AND o.end_at > a.start_at)
      ORDER BY a.start_at DESC`, [memberId, from, before]);

  const out = [], seen = new Set();
  for (const a of rows) {
    const key = a.contact_id ? `c${a.contact_id}` : a.lead_id ? `l${a.lead_id}` : `a${a.id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const lead = (await q(
      `SELECT id, status, brand FROM leads WHERE id = ?1 OR (?1 IS NULL AND contact_id = ?2)
        ORDER BY id DESC LIMIT 1`, [a.lead_id, a.contact_id]))[0] || null;
    const mine = `(p.id = ?1 OR p.lead_id = ?2 OR p.contact_id = ?3)`;
    const ids = [a.project_id, a.lead_id, a.contact_id];

    const signed = await q(
      `SELECT c.signed_by_customer_at AS at FROM contracts c JOIN projects p ON p.id = c.project_id
        WHERE ${mine} AND c.signed_by_customer_at IS NOT NULL AND c.status NOT IN ('void','voided')`, ids);
    const leadBooked = !!lead && ["booked", "installed"].includes(lead.status) && (backlog || !!a.lead_id);
    const signedSince = signed.some((c) => backlog || centralAt(stampMs(c.at)).date >= a.start_at.slice(0, 10));
    if (leadBooked || signedSince) continue;
    if (!backlog && lead?.status === "lost") continue;

    // A past customer's old proposal says nothing about this visit.
    const proposal = (await q(
      `SELECT r.number, r.status, r.sent_at, r.first_viewed_at, r.view_count, r.valid_until
         FROM proposals r JOIN projects p ON p.id = r.project_id
        WHERE ${mine} AND r.status != 'accepted' ORDER BY r.id DESC LIMIT 1`, ids))[0] || null;
    const note = (await q(
      `SELECT body, author, created_at FROM (
         SELECT body, author, created_at FROM lead_notes WHERE lead_id = ?4
         UNION ALL
         SELECT n.body, n.author, n.created_at FROM project_notes n JOIN projects p ON p.id = n.project_id WHERE ${mine})
        WHERE created_at >= ?5 ORDER BY created_at DESC LIMIT 1`,
      [...ids, lead?.id ?? null, a.start_at.slice(0, 10)]))[0] || null;
    out.push({ ...a, lead, proposal, note });
  }
  return out.reverse();
}

export function renderFollowup(member, items, { backlog = false, note = "", nowMs = Date.now() } = {}) {
  const first = String(member.name || "").trim().split(/\s+/)[0] || "there";
  const one = items.length === 1;
  const names = items.map((i) => i.name);
  const subject = backlog ? `Your consults: where does each one stand? (${items.length})`
    : one ? `How did the consult with ${names[0]} go?` : `How did your ${items.length} consults go?`;
  const intro = (note ? `${note} ` : "") + (backlog
    ? "Here is every consult you have been on that has not booked, with the status the CRM shows today."
    : one ? `You met with ${names[0]} on ${fmtDay(items[0].start_at)}. How did it go, and where does it stand?`
      : `You had ${items.length} consults on ${[...new Set(items.map((i) => fmtDay(i.start_at)))].join(" and ")}. How did they go, and where does each one stand?`);
  const ask = `Please reply with, for ${one ? "this one" : "each one"}: how it went, where it stands now, and the next step with a date. If ${one ? "it is" : "one is"} dead, say so and why, and we will close it out.`;
  const link = (i) => i.lead ? `${CRM}/lead.html?id=${i.lead.id}` : `${CRM}/calendar.html?appt=${i.id}`;
  const lines = items.map((i) => ({
    name: i.name + (i.lead?.brand === "NLC" ? " (Nashville Luxury Closets)" : ""),
    when: `Consult ${fmtDay(i.start_at)}`,
    status: statusLine(i, nowMs),
    note: i.note ? `Last note, ${stampDay(i.note.created_at)}: ${String(i.note.body).trim().slice(0, 400)}` : "",
    link: link(i),
  }));
  const text = [`Hi ${first},`, intro,
    ...lines.map((l) => [l.name, l.when, `Status: ${l.status}`, l.note, l.link].filter(Boolean).join("\n")),
    ask].join("\n\n");
  const cell = "padding:14px 0;border-bottom:1px solid #E3E1DC;font-size:15px;line-height:1.5;color:#16140F";
  const html = brandedEmail({
    title: escapeHtml(backlog ? "Where does each one stand?" : one ? `${names[0]}: how did it go?` : "How did they go?"),
    preheader: escapeHtml(names.join(", ")),
    body: `<p style="margin:0 0 14px">Hi ${escapeHtml(first)},</p>
<p style="margin:0 0 8px">${escapeHtml(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:12px 0 20px">
${lines.map((l) => `<tr><td style="${cell}"><a href="${l.link}" style="color:#A84A26;font-weight:700;text-decoration:underline">${escapeHtml(l.name)}</a><br/><span style="color:#6C665B">${escapeHtml(l.when)}</span><br/><strong>Status:</strong> ${escapeHtml(l.status)}${l.note ? `<br/><span style="color:#6C665B">${escapeHtml(l.note)}</span>` : ""}</td></tr>`).join("\n")}
</table>
<p style="margin:0">${escapeHtml(ask)}</p>`,
    signature: false,
    footer: "National Closet Company CRM · internal · do not forward to the client",
  });
  return { subject, html, text };
}

export async function sendFollowup(env, member, items, { backlog = false, note, to } = {}) {
  const { subject, html, text } = renderFollowup(member, items, { backlog, note });
  const sender = alertSender(env);
  const res = await sendEmail(env, {
    from: `National Closet Co. CRM <${sender}>`, sendAs: sender,
    to: to || `${member.name} <${member.email}>`,
    subject: to ? `[Test] ${subject}` : subject, html, text, messageId: makeMessageId(),
  });
  const sent = !(!res || res.skipped || res.error || (res.status && res.status >= 400));
  if (!sent) console.error("[consult-followup] send failed:", to || member.email, res?.error || res?.reason || res?.status);
  return { sent, subject, result: res };
}

export const dbQuery = (db) => async (sql, params = []) =>
  (await db.prepare(sql).bind(...params).all()).results || [];

export const findRep = async (q, email) =>
  (await q(`SELECT id, name, email FROM team_members WHERE LOWER(email) = ?1 AND active = 1`, [email]))[0] || null;

// Idempotent on every cron tick: 9am–8pm Central, each visit claimed in
// event_notices before the email goes, so it is asked about once per start time.
export async function sweepConsultFollowups(env, { now = centralNow() } = {}) {
  const db = env && env.DB;
  if (!db) return { asked: 0 };
  if (now.hour < EVE_FROM_HOUR || now.hour >= EVE_UNTIL_HOUR) return { asked: 0, skipped: "outside_hours" };
  const q = dbQuery(db);
  const lastDay = addDays(now.date, -DAYS_AFTER);
  let asked = 0, failed = 0;
  for (const email of followupReps(env)) {
    const member = await findRep(q, email);
    if (!member) { console.error("[consult-followup] not on the active roster:", email); continue; }
    const due = await repConsults(q, member.id, {
      from: addDays(lastDay, -CATCH_UP_DAYS), before: addDays(lastDay, 1),
    });
    const notice = `${NOTICE}:${member.id}`;
    const items = [];
    for (const a of due) if (await claimNotice(db, "appointment", a.id, notice, a.start_at)) items.push(a);
    if (!items.length) continue;
    const r = await sendFollowup(env, member, items).catch((e) => {
      console.error("[consult-followup]", e?.message || e);
      return { sent: false };
    });
    for (const a of items) {
      await settleNotice(db, "appointment", a.id, notice, a.start_at, r.sent ? "sent" : "failed");
      await recordActivity(db, {
        entityType: "appointment", entityId: a.id,
        action: r.sent ? "consult-followup-sent" : "consult-followup-failed",
        actorKind: "system", actorId: null, actorName: "auto-scheduler",
        details: { to: member.email, start_at: a.start_at },
      }).catch(() => {});
    }
    if (r.sent) asked += items.length; else failed += items.length;
  }
  return { asked, failed };
}
