// The rep's consult follow-up by hand (functions/_lib/consult-followup.js). The
// scheduled one runs on the cron through advance-jobs.
//
//   POST /api/internal/consult-followup                      the sweep, as the cron runs it
//   POST /api/internal/consult-followup?backlog=1&rep=a@x.com[&preview=1 | &to=b@y.com][&note=…]
//        every consult that rep has been on that has not booked, with its status:
//        emailed to the rep, or the HTML only (preview), or a test copy to `to`;
//        note is a sentence put before the opening line
//
// Auth: Bearer CRON_SECRET, or an admin session.
import { requireAuth, json } from "../../_lib/auth.js";
import { centralNow } from "../../_lib/dates.js";
import {
  sweepConsultFollowups, repConsults, renderFollowup, sendFollowup, findRep, dbQuery,
} from "../../_lib/consult-followup.js";

async function authenticate(context) {
  const bearer = (context.request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (bearer && context.env.CRON_SECRET && bearer === context.env.CRON_SECRET) return true;
  const session = await requireAuth(context);
  return !!(session && !(session instanceof Response) && (session.role || "admin") === "admin");
}

export async function onRequestPost(context) {
  if (!(await authenticate(context))) return json({ error: "Unauthorized" }, 401);
  const { env } = context;
  const p = new URL(context.request.url).searchParams;
  if (!p.get("backlog")) return json({ ok: true, ...(await sweepConsultFollowups(env)) });

  const q = dbQuery(env.DB);
  const member = await findRep(q, String(p.get("rep") || "").trim().toLowerCase());
  if (!member) return json({ error: "rep must be the email of someone active on the roster" }, 400);
  const items = await repConsults(q, member.id, { before: centralNow().iso, backlog: true });
  const note = (p.get("note") || "").trim();
  if (p.get("preview")) {
    return new Response(renderFollowup(member, items, { backlog: true, note }).html, { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  if (!items.length) return json({ ok: true, skipped: "nothing open" });
  const r = await sendFollowup(env, member, items, { backlog: true, note, to: p.get("to") || undefined });
  return json({ ok: r.sent, to: p.get("to") || member.email, subject: r.subject, customers: items.map((i) => i.name), result: r.result }, r.sent ? 200 : 502);
}
