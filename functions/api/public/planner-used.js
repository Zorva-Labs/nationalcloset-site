// POST /api/public/planner-used — someone started using the design studio
// (/planner/, "Design it yourself"). planner/notify.js calls it once per visit, and
// hello@ gets a staff alert (Michael, 2026-12-30).
//
// The studio asks for a name, phone and email only at "Send to a designer"
// (planner/send.js → /api/contact), so this alert can only say that it was used and
// what the visit itself shows: the source, the device, the estimated area. It never
// carries the design: the page promises that it stays on the device until it is sent.
// This is not a lead: nothing is written to `leads` and no ad tag fires.
//
// The endpoint is public and sends mail, so it is capped per network and per day
// (planner_uses, migration 0106).
import { sendStaffAlert } from "../../_lib/email.js";
import { visitOf, sourceRows, sourceTag } from "../../_lib/visit.js";
import { todayCentral } from "../../_lib/dates.js";

export const VISITOR_LIMIT = 10, DAY_LIMIT = 100;
const BOTS = /bot\b|crawl|spider|headless|lighthouse|pagespeed|nashvilleswebdesign|zorva/i;

const reply = (status, body) => new Response(body ? JSON.stringify(body) : null, {
  status, headers: { "cache-control": "no-store", ...(body ? { "content-type": "application/json; charset=utf-8" } : {}) },
});
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function visitorHash(day, ip) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`planner|${day}|${ip}`));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, "0")).join("");
}

export function plannerAlert(visit, now = new Date()) {
  const when = now.toLocaleString("en-US", { timeZone: "America/Chicago", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const rows = [["Started", `${when} Central`], ...sourceRows(visit)
    .map(([k, v]) => [k, k === "Landed on" ? v.replace(" · sent the form ", " · started designing ") : v])];
  const intro = "Someone just started a design with Design it yourself on the website.";
  const note = "The studio asks for a name, phone and email only when someone sends the design to a designer, so we can't tell who this is yet. If they send it, the lead arrives on its own with the drawing on it.";
  return {
    subject: `Design it yourself was just used${visit.geoCity ? ` — ${visit.geoCity}` : ""}${sourceTag(visit)}`,
    text: `${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${note}\n`,
    html: `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#16140F;max-width:600px;line-height:1.55">
  <h2 style="font-family:'Montserrat','Helvetica Neue',Arial,sans-serif;font-weight:400;font-size:24px;margin:0 0 8px">Design it yourself was just used</h2>
  <p style="margin:0 0 18px;color:#3A362F">${esc(intro)}</p>
  <table style="border-collapse:collapse;width:100%;margin:0 0 20px">
    ${rows.map(([k, v]) => `<tr><td style="padding:7px 12px 7px 0;color:#3A362F;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:7px 0">${esc(v)}</td></tr>`).join("\n    ")}
  </table>
  <p style="margin:0;color:#3A362F">${esc(note)}</p>
</div>`,
  };
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") {
    return reply(403, { error: "Not allowed." });
  }
  if (BOTS.test(request.headers.get("user-agent") || "")) return reply(204);

  const day = todayCentral();
  const visitor = await visitorHash(day, request.headers.get("cf-connecting-ip") || "unknown");
  let id = null;
  try {
    const r = await env.DB.prepare(
      `INSERT INTO planner_uses (day, visitor) SELECT ?1, ?2
        WHERE (SELECT COUNT(*) FROM planner_uses WHERE day = ?1) < ?3
          AND (SELECT COUNT(*) FROM planner_uses WHERE day = ?1 AND visitor = ?2) < ?4`
    ).bind(day, visitor, DAY_LIMIT, VISITOR_LIMIT).run();
    if (!r.meta.changes) return reply(204);   // over the cap: accepted, no mail
    id = r.meta.last_row_id;
    waitUntil(env.DB.prepare("DELETE FROM planner_uses WHERE day < date('now','-2 day')").run().catch(() => {}));
  } catch (e) {
    console.error("[planner-used] the cap could not be read, no alert sent:", e?.message || e);
    return reply(503, { error: "Unavailable." });
  }

  const res = await sendStaffAlert(env, { label: "National Closet Co. Website", ...plannerAlert(visitOf(request)) })
    .catch((e) => ({ error: e?.message || String(e) }));
  if (res.error || res.skipped) {
    console.error("[planner-used] alert not sent:", res.error || res.reason);
    // Give the slot back, so the page's next try can send it.
    await env.DB.prepare("DELETE FROM planner_uses WHERE id = ?1").bind(id).run().catch(() => {});
    return reply(502, { error: "Unavailable." });
  }
  return reply(204);
}
