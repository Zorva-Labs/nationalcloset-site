// POST /api/contact-design — a visitor who already sent a design from the 3D
// studio changed it and sends the new version. It goes on the same lead as
// another row of `lead_designs`, so a change is never a second lead (and never a
// second conversion). The key is the token that browser got with its first send;
// a lead id is never accepted.
import { sendStaffAlert } from "../_lib/email.js";
import { cleanDesign, saveLeadDesign, designUrl } from "../_lib/lead-design.js";

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "unavailable" }, 503);
  let data;
  try { data = await request.json(); } catch { return json({ error: "bad request" }, 400); }
  const token = String(data?.token || "").trim();
  if (token.length < 16) return json({ error: "not found" }, 404);
  const design = cleanDesign(data.design);
  if (!design) return json({ error: "We couldn't read that design." }, 400);

  let lead;
  try {
    lead = await env.DB.prepare(
      `SELECT l.id, l.name, l.email,
              (SELECT x.design FROM lead_designs x WHERE x.lead_id = l.id ORDER BY x.id DESC LIMIT 1) AS latest
         FROM lead_designs d JOIN leads l ON l.id = d.lead_id
        WHERE d.send_token = ?1 AND d.created_at > datetime('now', '-60 days') LIMIT 1`
    ).bind(token).first();
  } catch (e) {
    console.error("[contact-design] lookup failed:", e?.message || e);
    return json({ error: "unavailable" }, 503);
  }
  if (!lead) return json({ error: "not found" }, 404);
  // The same drawing again: we already have it, so no second copy and no second email.
  if (lead.latest === design.json) return json({ success: true });

  const saved = await saveLeadDesign(env.DB, lead.id, design, token);
  if (!saved) return json({ error: "not saved" }, 409);

  const url = designUrl(lead.id, saved.id);
  await sendStaffAlert(env, {
    label: "National Closet Co. Website",
    replyTo: lead.email || undefined,
    subject: `${lead.name} sent an updated 3D design`,
    text: `${lead.name} changed their design in the studio and sent the new version.\n\n${design.summary}\n\nOpen the design: ${url}\n`,
    html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#16140F;max-width:600px;line-height:1.55"><p>${esc(lead.name)} changed their design in the studio and sent the new version.</p><p>${esc(design.summary)}</p><p><a href="${esc(url)}" style="display:inline-block;padding:10px 18px;background:#16140F;color:#FAF9F6;text-decoration:none;font-size:13px;font-weight:700;border-radius:6px">Open the design</a></p></div>`,
  }).catch((e) => console.error("[contact-design] alert failed:", e?.message || e));
  return json({ success: true });
}
