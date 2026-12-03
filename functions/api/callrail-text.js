// POST /api/callrail-text — CallRail's "Text Message Received" and "Text Message
// Sent" webhooks for the National Closet Company numbers (Michael, 2026-12-03:
// texts reached only CallRail's own inbox, and two customers' texts in October
// were never seen; docs/crm.md → Texts). Calls go to /api/callrail.
//
// 1. Store first: every message, either way, into `texts` by its CallRail id
//    (migration 0097). A repeated webhook changes nothing. CallRail never
//    resends, so a 500 is only for a write that failed.
// 2. Tie it to who sent it: a known number links to its lead and client; a
//    number the CRM has never seen gets a lead in the New column (source "text"),
//    brand NLC when it came to Nashville Luxury Closets & Cabinets' number.
// 3. Tell the office: each text received goes to STAFF_EMAIL, copied to
//    CALL_ALERT_CC like the call alerts, with the last few messages of the
//    conversation, threaded under the conversation's first alert.
//
// A sent message (someone answering from CallRail's inbox) is stored only.
// Nothing here texts anyone; the owner declined SMS from this CRM, and only
// CallRail sends texts. Signed like the call webhook: an unsigned post is refused.
import { json } from "../_lib/auth.js";
import { recordActivity } from "../_lib/db.js";
import { sendStaffAlert } from "../_lib/email.js";
import { signatureOk } from "../_lib/callrail-sign.js";
import { sourceHtml, sourceTag, sourceText } from "../_lib/visit.js";
import { findCaller, lastTen, prettyPhone } from "../_lib/calls.js";

// Our CallRail numbers: NCC's (615) 488-3575 main, (615) 857-5668 old, (615) 469-2734 the agent's
// fallback; NLC's (615) 551-5868 (its own CallRail company and webhook 2731528, own signing key).
const OWN = new Set(["6154883575", "6158575668", "6154692734", "6155515868"]);
const NLC_NUMBERS = new Set(["6155515868"]);

const str = (v, n = 4000) => (v == null ? "" : String(v)).trim().slice(0, n);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function whenCentral(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return "";
  return d.toLocaleString("en-US", { timeZone: "America/Chicago", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

const mediaOf = (m) => { try { return JSON.parse(m.media_urls || "[]"); } catch { return []; } };
const bodyOf = (m) => m.content || (mediaOf(m).length ? "(a picture)" : "(empty)");

function alertFor(row, convo, who, isNewLead, base, brand) {
  const phone = prettyPhone(row.customer_number);
  const to = prettyPhone(row.tracking_number);
  const leadUrl = row.lead_id > 0 ? `${base}/crm/lead.html?id=${row.lead_id}` : `${base}/crm/leads.html`;
  const earlier = convo.filter((m) => m.id !== row.id).slice(-5);
  const pics = mediaOf(row);
  const visit = { channel: "Text message, no website visit on record" };
  const lines = [
    `Text from ${who}`,
    `Phone: ${phone}`,
    `To: ${to}`,
    `When: ${whenCentral(row.sent_at)} Central`,
    "",
    bodyOf(row),
    ...(pics.length ? ["", ...pics.map((u, i) => `Picture ${i + 1}: ${u}`)] : []),
    ...(earlier.length ? ["", "Earlier in this conversation:", ...earlier.map((m) => `${m.direction === "in" ? "Them" : "Us"} (${whenCentral(m.sent_at)}): ${bodyOf(m)}`)] : []),
    "",
    isNewLead ? `New lead made: ${leadUrl}` : `In the CRM: ${leadUrl}`,
    "Reply from CallRail's inbox or call them back; the CRM does not send texts.",
  ];
  const cell = 'style="padding:6px 12px 6px 0;color:#6C665B;vertical-align:top"';
  const link = 'style="color:#B4502A;font-weight:700"';
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1F1D1A">
<p style="margin:0 0 12px;font-weight:700">Text from ${esc(who)}${brand === "NLC" ? " to Nashville Luxury Closets &amp; Cabinets" : ""}</p>
<table style="border-collapse:collapse;font-size:15px">
<tr><td ${cell}>Phone</td><td><a href="tel:${esc(String(row.customer_number || "").replace(/[^\d+]/g, ""))}" ${link}>${esc(phone)}</a></td></tr>
<tr><td ${cell}>To</td><td>${esc(to)}</td></tr>
<tr><td ${cell}>When</td><td>${esc(whenCentral(row.sent_at))} Central</td></tr>
</table>
<p style="margin:14px 0;padding:12px 14px;background:#F4F1EC;border-radius:6px;white-space:pre-wrap">${esc(bodyOf(row))}</p>
${pics.length ? `<p style="margin:0 0 14px">${pics.map((u, i) => `<a href="${esc(u)}" ${link}>Picture ${i + 1}</a>`).join(" &nbsp;·&nbsp; ")} <span style="color:#6C665B;font-size:13px">(CallRail's links expire)</span></p>` : ""}
${earlier.length ? `<p style="margin:16px 0 6px;color:#6C665B;font-size:13px">Earlier in this conversation</p>
<table style="border-collapse:collapse;font-size:14px">${earlier.map((m) => `<tr><td ${cell}>${m.direction === "in" ? "Them" : "Us"}, ${esc(whenCentral(m.sent_at))}</td><td style="white-space:pre-wrap">${esc(bodyOf(m))}</td></tr>`).join("")}</table>` : ""}
<p style="margin:16px 0 0"><a href="${esc(leadUrl)}" ${link}>${isNewLead ? "Open the new lead in the CRM" : "Open in the CRM"}</a></p>
<p style="margin:8px 0 0;color:#6C665B;font-size:13px">Reply from CallRail's inbox or call them back; the CRM does not send texts.</p>
${sourceHtml(visit)}
</div>`;
  const snippet = bodyOf(row).replace(/\s+/g, " ").slice(0, 60);
  const subject = `${brand === "NLC" ? "[NLC] " : ""}Text from ${who}: ${snippet}${isNewLead ? " (new lead)" : ""}`;
  return { subject: (subject + sourceTag(visit)).slice(0, 180), text: `${lines.join("\n")}\n\n${sourceText(visit)}`, html };
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  // Each CallRail company signs with its own key: NCC's, or NLC's (CALLRAIL_SIGNING_KEY_NLC).
  const given = request.headers.get("signature") || "";
  const signedBy = (await signatureOk(env.CALLRAIL_SIGNING_KEY, raw, given)) ? "NCC"
    : (await signatureOk(env.CALLRAIL_SIGNING_KEY_NLC, raw, given)) ? "NLC" : null;
  if (!signedBy) {
    console.warn("[callrail-text] refused, bad or missing signature");
    return json({ ok: false, error: "signature" }, 401);
  }
  let msg = null;
  try { msg = JSON.parse(raw); } catch { /* answered below */ }
  const id = str(msg && (msg.resource_id || msg.id), 64);
  if (!id) return json({ ok: false, error: "no message id" }, 400);

  // Which way it went: our number is the destination of a received text and the source of a sent one.
  const src = lastTen(msg.source_number), dst = lastTen(msg.destination_number);
  const direction = OWN.has(src) ? "out" : OWN.has(dst) ? "in" : ("agent" in msg ? "out" : "in");
  const customer = direction === "in" ? src : dst;
  const tracking = direction === "in" ? dst : src;
  const brand = signedBy === "NLC" || NLC_NUMBERS.has(tracking) ? "NLC" : "NCC";

  const db = env.DB;
  // ---- 1. store ------------------------------------------------------------
  let row;
  try {
    await db.prepare(
      `INSERT INTO texts (callrail_id, conversation_id, direction, customer_number, tracking_number, content,
         media_urls, agent, sent_at, raw)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
       ON CONFLICT(callrail_id) DO NOTHING`
    ).bind(
      id, str(msg.conversation_id, 64) || `n:${customer}`, direction,
      customer ? `+1${customer}` : null, tracking ? `+1${tracking}` : null, str(msg.content, 2000) || null,
      JSON.stringify(Array.isArray(msg.media_urls) ? msg.media_urls.slice(0, 10) : []),
      str(msg.agent, 120) || null, str(msg.timestamp || msg.created_at, 40) || new Date().toISOString(), raw.slice(0, 20000)
    ).run();
    row = await db.prepare("SELECT * FROM texts WHERE callrail_id = ?1").bind(id).first();
    if (!row) throw new Error("row not found after insert");
  } catch (err) {
    console.error("[callrail-text] D1 write failed", err?.message || err);
    return json({ ok: false, error: "store" }, 500);
  }

  // From here the text is saved; a failure below is logged and still answers 200.
  // ---- 2. who sent it ----------------------------------------------------------
  let isNewLead = false, who = `Texter ${prettyPhone(row.customer_number)}`;
  try {
    if (row.lead_id == null && row.customer_number) {
      const { leadId, contactId } = await findCaller(db, row.customer_number);
      if (contactId) {
        await db.prepare("UPDATE texts SET contact_id = ?1 WHERE id = ?2").bind(contactId, row.id).run();
        row.contact_id = contactId;
      }
      if (leadId) {
        await db.prepare("UPDATE texts SET lead_id = ?1 WHERE id = ?2").bind(leadId, row.id).run();
        row.lead_id = leadId;
      } else if (row.direction === "in") {
        // Two webhooks at once: only the one that claims the row makes the lead.
        const claim = await db.prepare("UPDATE texts SET lead_id = 0 WHERE id = ?1 AND lead_id IS NULL").bind(row.id).run();
        if (claim.meta && claim.meta.changes) {
          try {
            const lead = await db.prepare(
              `INSERT INTO leads (name, phone, email, location, message, interest, source_page, utm_source, utm_medium, contact_id, brand)
               VALUES (?1, ?2, '', NULL, ?3, NULL, 'text', 'phone', 'text', ?4, ?5) RETURNING id`
            ).bind(who, prettyPhone(row.customer_number), `Texted ${prettyPhone(row.tracking_number)}: ${bodyOf(row)}`, row.contact_id || null, brand).first();
            await db.prepare("UPDATE texts SET lead_id = ?1 WHERE id = ?2").bind(lead.id, row.id).run();
            row.lead_id = lead.id;
            isNewLead = true;
            await recordActivity(db, { entityType: "lead", entityId: lead.id, action: "created", details: { source: "text", text: row.id } }).catch(() => {});
          } catch (err) {
            await db.prepare("UPDATE texts SET lead_id = NULL WHERE id = ?1").bind(row.id).run();
            row.lead_id = null;
            throw err;
          }
        }
      }
    }
    if (row.lead_id > 0) {
      const l = await db.prepare("SELECT name FROM leads WHERE id = ?1").bind(row.lead_id).first();
      if (l && l.name) who = l.name;
    } else if (row.contact_id) {
      const c = await db.prepare("SELECT name FROM contacts WHERE id = ?1").bind(row.contact_id).first();
      if (c && c.name) who = c.name;
    }
  } catch (err) {
    console.error("[callrail-text] lead step failed (text saved):", err?.message || err);
  }
  if (row.direction !== "in") return json({ ok: true, id: row.id, stored: "out" });

  // ---- 3. tell the office, once ------------------------------------------------
  const claim = await db.prepare("UPDATE texts SET notified = 2 WHERE id = ?1 AND notified = 0").bind(row.id).run().catch(() => null);
  if (!(claim && claim.meta && claim.meta.changes)) return json({ ok: true, id: row.id, notified: "already" });

  const { results: convo = [] } = await db.prepare(
    "SELECT * FROM texts WHERE conversation_id = ?1 AND id <= ?2 ORDER BY id"
  ).bind(row.conversation_id, row.id).all().catch(() => ({ results: [row] }));
  const first = convo.find((m) => m.mail_message_id);
  let sent = false, why = null, messageId = null;
  try {
    const res = await sendStaffAlert(env, {
      label: brand === "NLC" ? "Nashville Luxury Closets Texts" : "National Closet Co. Texts", cc: env.CALL_ALERT_CC || undefined,
      ...alertFor(row, convo, who, isNewLead, new URL(request.url).origin, brand),
      inReplyTo: first ? first.mail_message_id : undefined,
      references: first ? first.mail_message_id : undefined,
    });
    sent = !res.skipped && !res.error;
    messageId = res.messageId || null;
    if (!sent) why = String(res.reason || res.error || "unknown").slice(0, 300);
  } catch (err) {
    why = String(err?.message || err).slice(0, 300);
  }
  if (why) console.error("[callrail-text] staff alert failed (text saved):", why);
  await db.prepare("UPDATE texts SET notified = ?1, notify_error = ?2, mail_message_id = ?3 WHERE id = ?4")
    .bind(sent ? 1 : 0, why, sent ? messageId : null, row.id).run().catch(() => {});

  return json({ ok: true, id: row.id, lead_id: row.lead_id > 0 ? row.lead_id : null, notified: sent });
}

export async function onRequest() {
  return json({ error: "Method not allowed." }, 405);
}
