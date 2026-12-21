// Cloudflare Pages Function — POST /api/lead
// Receives contact-form submissions and emails the lead to hello@nationalclosetco.com
// via the shared sendEmail() wrapper (Gmail API — Google Workspace).

import { spamReason, botReason, turnstileReason, scriptlessReason } from "../_lib/spam.js";
import { sendStaffAlert } from "../_lib/email.js";
import { visitOf, sourceTag, sourceText, sourceHtml } from "../_lib/visit.js";

// Internal alert delivered to hello@, sent as hello@ via the Gmail API — an
// authenticated self-send, so Gmail delivers it to the inbox normally. Reply-To
// is set to the lead below so hitting Reply answers the customer directly.

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export async function onRequestPost({ request, env }) {
  // Parse JSON or form-encoded body
  let data = {};
  try {
    const ct = request.headers.get("content-type") || "";
    if (ct.includes("application/json")) data = await request.json();
    else {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) data[k] = v;
    }
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  // High-confidence bot gate (honeypot + too-fast submit + Turnstile). Silently
  // accept (return ok so they don't retry); all checks fail open on a missing
  // signal so a real lead is never dropped.
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const bot = scriptlessReason(data) || botReason(data) || (await turnstileReason(env, data.cf_ts, ip));
  if (bot) {
    console.warn("[lead.js] bot drop:", bot);
    // kept in lead_drops (never emailed, never in leads); a failure here never changes the answer
    try {
      await env.DB.prepare("INSERT INTO lead_drops (reason, name, email, phone, message, page, country, hp_ms, ua) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(bot, (data.name || "").toString().trim().slice(0, 120) || null, (data.email || "").toString().trim().slice(0, 200) || null,
          (data.phone || "").toString().trim().slice(0, 40) || null, (data.msg || "").toString().trim().slice(0, 4000) || null,
          (data.page || data.source || "").toString().slice(0, 300) || null, (request.cf && request.cf.country) || null,
          (data.hp_ms == null ? "" : String(data.hp_ms)).slice(0, 20) || null, (request.headers.get("user-agent") || "").slice(0, 300) || null).run();
    } catch (e) { console.error("[lead.js] drop log failed:", e?.message || e); }
    return json({ ok: true });
  }

  // Content heuristics — links / pasted markup. Silently drop.
  const spam = spamReason(data);
  if (spam) { console.warn("[lead.js] dropped spam submission:", spam); return json({ ok: true }); }

  const name = (data.name || [data.first_name, data.last_name].filter(Boolean).join(" ")).toString().trim();
  const phone = (data.phone || "").toString().trim();
  const email = (data.email || "").toString().trim();
  const project = (data.project || "").toString().trim();
  const zip = (data.zip || "").toString().trim();
  const msg = (data.msg || "").toString().trim();

  // First and last name, phone and email, as on /api/contact (Michael, 2026-12-21).
  if (name.split(/\s+/).length < 2 || !phone || !/^\S+@\S+\.\S+$/.test(email)) {
    return json({ ok: false, error: "missing_fields" }, 400);
  }

  // Where the lead came from (_lib/visit.js): this endpoint stores no row, so the
  // alert mail is the only place it lands. Staff only.
  const visit = visitOf(request);

  const rows = [
    ["Name", name],
    ["Phone / text", phone],
    ["Email", email],
    ["Project", project],
    ["ZIP", zip],
    ["Message", msg],
  ].filter(([, v]) => v);

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#16140f">
      <h2 style="margin:0 0 4px">New website lead</h2>
      <p style="color:#6c665b;margin:0 0 16px">National Closet Company — free design request</p>
      <table style="width:100%;border-collapse:collapse">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:8px 10px;border:1px solid #e3e1dc;background:#faf9f6;font-weight:bold;width:140px">${esc(
                k
              )}</td><td style="padding:8px 10px;border:1px solid #e3e1dc">${esc(v).replace(/\n/g, "<br>")}</td></tr>`
          )
          .join("")}
      </table>
      <p style="margin-top:16px">${email ? `<a href="mailto:${esc(email)}?subject=${encodeURIComponent("Re: your free design request — National Closet Company")}" style="display:inline-block;padding:10px 18px;background:#D2683F;color:#faf9f6;text-decoration:none;font-weight:700;border-radius:6px">Reply to ${esc(name)}</a>` : `<span style="color:#6c665b;font-size:12px">No email given — call or text the customer.</span>`}</p>
      ${sourceHtml(visit)}
    </div>`;

  const text =
    `New website lead — National Closet Company\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\n${sourceText(visit)}`;

  const res = await sendStaffAlert(env, {
    label: "National Closet Co. Website",
    replyTo: email || undefined,
    subject: `New website lead — ${name}${project ? " · " + project : ""}${sourceTag(visit)}`,
    html,
    text,
  });

  if (res?.skipped || res?.error) {
    return json({ ok: false, error: "send_failed", detail: res?.error || res?.reason || "unknown" }, 502);
  }
  return json({ ok: true });
}
