// GET /api/dashboard — aggregator for the home screen
import { requireAuth, json } from "../_lib/auth.js";
import { painterNeededSql } from "../_lib/painter.js";
import { salesScope, sqlIn, activityScopeSql } from "../_lib/roles.js";

export async function onRequestGet(context) {
  const auth = await requireAuth(context); if (auth instanceof Response) return auth;
  const { DB } = context.env;
  const today = new Date().toISOString().slice(0, 10);
  const weekAhead = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);
  const monthStart = today.slice(0, 7) + "-01";
  // A sales login's dashboard counts only its own book (_lib/roles.js): ` AND …`
  // fragments that are empty for everyone else.
  const sc = await salesScope(DB, auth);
  const onJobs = sc ? ` AND project_id IN ${sqlIn(sc.projects)}` : "";
  const onLeads = sc ? ` AND id IN ${sqlIn(sc.leads)}` : "";
  const onProjects = sc ? ` AND id IN ${sqlIn(sc.projects)}` : "";
  const onVisits = sc ? ` AND a.id IN ${sqlIn(sc.appointments)}` : "";
  const onInvoices = sc ? ` AND (project_id IN ${sqlIn(sc.projects)} OR (project_id IS NULL AND contact_id IN ${sqlIn(sc.contacts)}))` : "";
  const onActivity = sc ? ` WHERE ${activityScopeSql(sc)}` : "";

  // Pipeline value: sum of open estimates, proposals (selected tier), and contracts not lost
  const pipelineRow = await DB.prepare(`
    SELECT
      (SELECT COALESCE(SUM(total_cents), 0) FROM estimates WHERE status IN ('sent','viewed','approved')${onJobs}) AS estimate_pipeline,
      (SELECT COALESCE(SUM(COALESCE(selected_total_cents, 0)), 0) FROM proposals WHERE status IN ('sent','viewed','tier_selected','accepted')${onJobs}) AS proposal_pipeline,
      (SELECT COALESCE(SUM(total_cents), 0) FROM contracts WHERE status IN ('sent','signed_by_customer','fully_executed') AND deposit_paid = 0${onJobs}) AS contract_pipeline,
      (SELECT COALESCE(SUM(total_cents), 0) FROM contracts WHERE status = 'fully_executed' AND deposit_paid = 1${onJobs}) AS booked_value_total
  `).first();

  // This-month booked (fully_executed contracts created this month)
  const monthRow = await DB.prepare(`
    SELECT
      (SELECT COUNT(*) FROM leads WHERE created_at >= ?1 AND status != 'lost'${onLeads}) AS leads_this_month,
      (SELECT COUNT(*) FROM contracts WHERE counter_signed_at >= ?1${onJobs}) AS booked_this_month,
      (SELECT COALESCE(SUM(total_cents), 0) FROM contracts WHERE counter_signed_at >= ?1${onJobs}) AS booked_revenue_this_month
  `).bind(monthStart + "T00:00:00").first();

  // Upcoming appointments (next 7 days). job_id is the job each one opens on
  // the dashboard: bookings carry the lead, and the job hangs off the lead.
  const upcoming = (await DB.prepare(`
    SELECT a.id, a.start_at, a.end_at, a.type, a.status, a.name, a.site_address, a.rooms, c.id AS contact_id, a.lead_id,
           COALESCE(a.project_id, (SELECT p.id FROM projects p WHERE a.lead_id IS NOT NULL AND p.lead_id = a.lead_id ORDER BY p.id DESC LIMIT 1)) AS job_id
    FROM appointments a
    LEFT JOIN contacts c ON c.id = a.contact_id
    WHERE a.start_at >= ?1 AND a.start_at < ?2 AND a.status IN ('pending','confirmed')
      AND COALESCE(a.type, '') NOT IN ('vacation', 'unavailable')   -- time off, not a visit
      ${onVisits}
    ORDER BY a.start_at ASC LIMIT 10
  `).bind(today + "T00:00:00", weekAhead + "T23:59:59").all()).results || [];

  // Recent activity
  const activity = (await DB.prepare(`
    SELECT * FROM activity_log${onActivity} ORDER BY created_at DESC LIMIT 12
  `).all()).results || [];

  // Pipeline distribution (count by project status)
  const dist = (await DB.prepare(`
    SELECT status, COUNT(*) AS n FROM projects WHERE 1=1${onProjects} GROUP BY status
  `).all()).results || [];

  // Lead sources, last 30 days — computed straight from each lead's stored
  // attribution, so it's accurate regardless of GA/Ads filters, blockers or
  // reporting lag. The CRM is the source of truth. Same precedence as the
  // leads-list "Source" column: UTM source → gclid (Google Ads) → referrer
  // host → Direct (self-referrals collapse to Direct).
  const srcRows = (await DB.prepare(
    `SELECT utm_source, utm_medium, gclid, referrer FROM leads WHERE created_at >= datetime('now','-30 day')${onLeads}`
  ).all()).results || [];
  const srcCounts = {};
  for (const r of srcRows) {
    let label;
    if (r.utm_source) label = r.utm_source + (r.utm_medium ? " / " + r.utm_medium : "");
    else if (r.gclid) label = "Google Ads";
    else if (r.referrer) {
      try { label = new URL(r.referrer).hostname.replace(/^www\./, ""); } catch { label = "Referral"; }
      if (label === "nationalclosetco.com") label = "Direct";
    } else label = "Direct";
    srcCounts[label] = (srcCounts[label] || 0) + 1;
  }
  const lead_sources = Object.entries(srcCounts)
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count);

  // Needs-attention buckets
  const attention = await DB.prepare(`
    SELECT
      (SELECT COUNT(*) FROM estimates WHERE status = 'sent' AND view_count = 0 AND sent_at < datetime('now', '-3 days')${onJobs}) AS unviewed_estimates,
      (SELECT COUNT(*) FROM contracts WHERE status = 'signed_by_customer'${onJobs}) AS awaiting_countersign,
      (SELECT COUNT(*) FROM proposals WHERE status IN ('sent','viewed') AND sent_at < datetime('now', '-5 days')${onJobs}) AS stale_proposals,
      (SELECT COUNT(*) FROM proposals WHERE status = 'draft' AND created_at < datetime('now', '-1 day')${onJobs}) AS draft_proposals,
      (SELECT COUNT(*) FROM invoices WHERE status = 'open' AND ((due_date IS NOT NULL AND due_date < date('now')) OR (due_date IS NULL AND created_at < datetime('now', '-7 days')))${onInvoices}) AS overdue_invoices,
      (SELECT COUNT(*) FROM leads WHERE status = 'new' AND created_at < datetime('now', '-1 day')${onLeads}) AS untouched_leads,
      (SELECT COUNT(*) FROM projects p WHERE ${painterNeededSql("p")}${sc ? ` AND p.id IN ${sqlIn(sc.projects)}` : ""}) AS painter_needed
  `).first();

  return json({
    pipeline: {
      estimate_pipeline: pipelineRow.estimate_pipeline || 0,
      proposal_pipeline: pipelineRow.proposal_pipeline || 0,
      contract_pipeline: pipelineRow.contract_pipeline || 0,
      booked_value_total: pipelineRow.booked_value_total || 0,
      total: (pipelineRow.estimate_pipeline || 0) + (pipelineRow.proposal_pipeline || 0) + (pipelineRow.contract_pipeline || 0),
    },
    month: monthRow,
    distribution: dist,
    lead_sources,
    upcoming,
    activity,
    attention,
  });
}
