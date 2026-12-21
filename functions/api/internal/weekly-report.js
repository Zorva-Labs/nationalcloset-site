// The Monday status report (Terry McCarthy, 2026-12-21; docs/automations.md →
// The Monday status report). The cron Worker POSTs here on Monday mornings; the
// report for the week just ended goes to WEEKLY_REPORT_TO with WEEKLY_REPORT_CC
// copied, once per week (weekly_reports, migration 0100).
//
//   POST /api/internal/weekly-report                 the scheduled send: only on a
//        Monday between 7:00 and 9:59 am Central, only if this week's is not sent
//   POST /api/internal/weekly-report?preview=1[&week=YYYY-MM-DD]   the HTML, sends nothing
//   POST /api/internal/weekly-report?to=a@x.com[&week=…]           a test copy to that
//        address only; not recorded, so the Monday send still goes
//   POST /api/internal/weekly-report?now=1[&week=…]                the real send, to the
//        usual recipients, outside the Monday window; still once per week
//
// Auth: Bearer CRON_SECRET, or an admin session.
import { requireAuth, json } from "../../_lib/auth.js";
import { sendEmail } from "../../_lib/email.js";
import { centralAt } from "../../_lib/dates.js";
import { buildWeeklyReport } from "../../_lib/weekly-report.js";

async function authenticate(context) {
  const bearer = (context.request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (bearer && context.env.CRON_SECRET && bearer === context.env.CRON_SECRET) return true;
  const session = await requireAuth(context);
  return !!(session && !(session instanceof Response) && (session.role || "admin") === "admin");
}

const list = (v) => String(v || "").split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);

export async function onRequestPost(context) {
  if (!(await authenticate(context))) return json({ error: "Unauthorized" }, 401);
  const { env } = context;
  const url = new URL(context.request.url);
  const week = url.searchParams.get("week") || undefined;
  if (week && !/^\d{4}-\d{2}-\d{2}$/.test(week)) return json({ error: "week must be YYYY-MM-DD" }, 400);
  const q = async (sql, params = []) => (await env.DB.prepare(sql).bind(...params).all()).results || [];

  const preview = url.searchParams.get("preview");
  const testTo = url.searchParams.get("to");

  if (!preview && !testTo && !url.searchParams.get("now")) {
    // The scheduled send: Monday morning, Central, once a week.
    const now = centralAt(Date.now()).iso;
    const [y, m, d] = now.slice(0, 10).split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const hour = Number(now.slice(11, 13));
    if (dow !== 1 || hour < 7 || hour > 9) return json({ ok: true, skipped: "not Monday 7–10 am Central", now });
  }

  const rep = await buildWeeklyReport(q, { weekStart: week });
  if (preview) return new Response(rep.html, { headers: { "content-type": "text/html; charset=utf-8" } });

  if (!testTo) {
    const done = await q(`SELECT sent_at FROM weekly_reports WHERE week_start = ?`, [rep.data.weekStart]);
    if (done.length) return json({ ok: true, skipped: "already sent", week: rep.data.weekStart, sent_at: done[0].sent_at });
  }

  const to = testTo ? [testTo] : list(env.WEEKLY_REPORT_TO);
  const cc = testTo ? [] : list(env.WEEKLY_REPORT_CC);
  if (!to.length) return json({ error: "WEEKLY_REPORT_TO is not set" }, 500);

  // Claim the week before sending, so two overlapping ticks cannot both send.
  if (!testTo) {
    const claim = await env.DB.prepare(`INSERT OR IGNORE INTO weekly_reports (week_start, subject, recipients) VALUES (?, ?, ?)`)
      .bind(rep.data.weekStart, rep.subject, [...to, ...cc].join(", ")).run();
    if (!claim.meta?.changes) return json({ ok: true, skipped: "already sent", week: rep.data.weekStart });
  }

  const res = await sendEmail(env, {
    to, cc,
    replyTo: cc[0] || undefined,
    subject: testTo ? `[Test] ${rep.subject}` : rep.subject,
    html: rep.html,
  });
  const sent = !!(res && !res.skipped && !res.error);
  if (!testTo) {
    if (sent) {
      await env.DB.prepare(`UPDATE weekly_reports SET sent_at = datetime('now'), message_id = ?, summary = ? WHERE week_start = ?`)
        .bind(res.messageId || null, JSON.stringify(rep.data.t), rep.data.weekStart).run();
    } else {
      // Release the claim so the next tick tries again.
      await env.DB.prepare(`DELETE FROM weekly_reports WHERE week_start = ?`).bind(rep.data.weekStart).run();
    }
  }
  return json({ ok: sent, week: rep.data.weekStart, to, cc, subject: rep.subject, result: res }, sent ? 200 : 502);
}
