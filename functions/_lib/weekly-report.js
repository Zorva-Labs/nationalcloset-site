// The Monday status report (Terry McCarthy, 2026-12-21: "weekly reports every
// Monday morning that provide a recap of the previous week's activity …
// appointments scheduled, appointments run, sales, installs completed, revenue
// collected … ad spend from each campaign … an audit of past leads and
// appointments that need to be followed up on or permanently marked as no
// longer in the pipeline … expenses like equipment purchases, materials from
// Closet Parts").
//
// buildWeeklyReport(q, { weekStart, now }) → { subject, html, text, data }
//   q(sql, params) → rows; the same builder runs in the Pages function (env.DB)
//   and on this Mac (tools/crm/weekly-report.mjs, the D1 over the API).
//   weekStart is the Monday (YYYY-MM-DD, Central) of the week reported.
//
// Times in the D1: created_at / paid_at / bill dates are UTC ("YYYY-MM-DD HH:MM:SS"),
// appointments.start_at is naive Central, install_date and bill_date are dates,
// calls.started_at carries its own offset. Each is compared on its own terms.

import { addDays, centralAt, centralMidnightUtc } from "./dates.js";

const C = {
  ink: "#16140F", soft: "#3A362F", muted: "#6C665B", line: "#E3E1DC",
  bg: "#FAF9F6", fog: "#EDECE8", clay: "#B9542F", wash: "#F6E6DF",
  good: "#2F6B3A", warn: "#8A5A00",
};
const BRAND_SHORT = { NCC: "National Closet", NLC: "Nashville Luxury" };

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (cents) => {
  const n = Math.round(Number(cents || 0)) / 100;
  return (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const money2 = (dollars) => "$" + Number(dollars || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const utcSql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayLabel = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${MONTHS[m - 1]} ${d}`;
};
const timeLabel = (iso) => {
  const [h, mi] = (iso.split("T")[1] || "00:00").split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const centralOfUtc = (s) => centralAt(Date.parse(String(s).replace(" ", "T") + "Z")).iso; // UTC sql → naive Central
const daysAgo = (centralIso, nowCentral) =>
  Math.floor((Date.parse(nowCentral.slice(0, 10) + "T00:00:00Z") - Date.parse(centralIso.slice(0, 10) + "T00:00:00Z")) / 86_400_000);
const brandTag = (b) => (b && b !== "NCC" ? ` <span style="font-size:11px;font-weight:700;color:${C.clay}">NLC</span>` : "");

const OPEN_LEAD = ["new", "contacted", "consult", "booked", "proposal"];
const STALE_DAYS = 14;

export async function buildWeeklyReport(q, { weekStart, now = Date.now() } = {}) {
  const nowCentral = centralAt(now).iso;
  if (!weekStart) {
    // the Monday before this week's Monday
    const today = nowCentral.slice(0, 10);
    const [y, m, d] = today.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    weekStart = addDays(today, -((dow + 6) % 7) - 7);
  }
  const weekEnd = addDays(weekStart, 7);           // exclusive
  const prevStart = addDays(weekStart, -7);
  const nextEnd = addDays(weekEnd, 7);
  const U1 = utcSql(centralMidnightUtc(weekStart)); // UTC bounds for UTC columns
  const U2 = utcSql(centralMidnightUtc(weekEnd));
  const P1 = utcSql(centralMidnightUtc(prevStart));

  // ── Leads ────────────────────────────────────────────────────────────────
  const leads = await q(
    `SELECT id, name, brand, channel, interest, utm_source, gclid, status, created_at FROM leads
      WHERE created_at >= ? AND created_at < ? ORDER BY created_at`, [U1, U2]);
  const prevLeads = (await q(`SELECT count(*) n FROM leads WHERE created_at >= ? AND created_at < ?`, [P1, U1]))[0]?.n || 0;
  const channelOf = (l) => l.channel || (l.gclid ? "Google Ads" : l.utm_source ? l.utm_source : "Not recorded");

  const calls = await q(
    `SELECT id, caller_name, caller_number, answered, voicemail, agent, spam, lead_id, started_at FROM calls
      WHERE spam = 0 AND started_at IS NOT NULL ORDER BY started_at`, []);
  const inWeekOffset = (s) => { const t = Date.parse(s); return t >= centralMidnightUtc(weekStart) && t < centralMidnightUtc(weekEnd); };
  const weekCalls = calls.filter((c) => inWeekOffset(c.started_at));

  // ── Appointments ─────────────────────────────────────────────────────────
  const apptCols = `a.id, a.type, a.status, a.start_at, a.name, a.site_address, a.lead_id, a.project_id,
      COALESCE(p.brand, l.brand, 'NCC') brand,
      (SELECT group_concat(t.name, ', ') FROM assignments s JOIN team_members t ON t.id = s.team_member_id
        WHERE s.entity_type = 'appointment' AND s.entity_id = a.id) who`;
  const apptFrom = `FROM appointments a LEFT JOIN projects p ON p.id = a.project_id LEFT JOIN leads l ON l.id = a.lead_id`;
  const booked = await q(`SELECT ${apptCols}, a.created_at ${apptFrom}
      WHERE a.created_at >= ? AND a.created_at < ? AND a.type NOT IN ('unavailable') ORDER BY a.start_at`, [U1, U2]);
  const held = await q(`SELECT ${apptCols} ${apptFrom}
      WHERE a.start_at >= ? AND a.start_at < ? AND a.type NOT IN ('unavailable') ORDER BY a.start_at`,
    [weekStart + "T00:00:00", weekEnd + "T00:00:00"]);
  const ran = held.filter((a) => a.status !== "cancelled" && a.status !== "no-show");
  const cancelled = held.filter((a) => a.status === "cancelled" || a.status === "no-show");

  // ── Sales ────────────────────────────────────────────────────────────────
  const sales = await q(
    `SELECT c.number, c.total_cents, c.signed_by_customer_at, p.id pid, p.name job, p.brand, ct.name who
       FROM contracts c JOIN projects p ON p.id = c.project_id LEFT JOIN contacts ct ON ct.id = p.contact_id
      WHERE c.signed_by_customer_at >= ? AND c.signed_by_customer_at < ? AND c.status != 'voided'
      ORDER BY c.signed_by_customer_at`, [U1, U2]);
  const prevSales = (await q(`SELECT count(*) n, COALESCE(sum(total_cents),0) c FROM contracts
      WHERE signed_by_customer_at >= ? AND signed_by_customer_at < ? AND status != 'voided'`, [P1, U1]))[0] || {};
  const proposalsSent = await q(
    `SELECT pr.number, pr.sent_at, p.name job, p.brand, ct.name who,
            (SELECT max(t.total_cents) FROM proposal_tiers t WHERE t.proposal_id = pr.id) total_cents
       FROM proposals pr JOIN projects p ON p.id = pr.project_id LEFT JOIN contacts ct ON ct.id = p.contact_id
      WHERE pr.sent_at >= ? AND pr.sent_at < ? ORDER BY pr.sent_at`, [U1, U2]).catch(() => []);

  // ── Installs ─────────────────────────────────────────────────────────────
  const installs = await q(
    `SELECT p.id, p.name job, p.status, p.install_date, p.materials_installed_at, p.brand, ct.name who
       FROM projects p LEFT JOIN contacts ct ON ct.id = p.contact_id
      WHERE (p.install_date >= ? AND p.install_date < ?) OR (p.materials_installed_at >= ? AND p.materials_installed_at < ?)
      ORDER BY p.install_date`, [weekStart, weekEnd, U1, U2]);

  // ── Cash collected ───────────────────────────────────────────────────────
  const payments = await q(
    `SELECT ip.amount_cents, ip.method, ip.paid_at, i.number, i.type, p.name job, p.brand, ct.name who
       FROM invoice_payments ip JOIN invoices i ON i.id = ip.invoice_id
       LEFT JOIN projects p ON p.id = i.project_id LEFT JOIN contacts ct ON ct.id = COALESCE(i.contact_id, p.contact_id)
      WHERE ip.paid_at >= ? AND ip.paid_at < ? ORDER BY ip.paid_at`, [U1, U2]);
  const prevCash = (await q(`SELECT COALESCE(sum(amount_cents),0) c FROM invoice_payments WHERE paid_at >= ? AND paid_at < ?`, [P1, U1]))[0]?.c || 0;
  const openInvoices = await q(
    `SELECT i.number, i.amount_cents - i.amount_paid_cents - COALESCE(i.discount_cents,0) due, i.created_at, i.due_date, i.status,
            p.name job, p.brand, ct.name who
       FROM invoices i LEFT JOIN projects p ON p.id = i.project_id LEFT JOIN contacts ct ON ct.id = COALESCE(i.contact_id, p.contact_id)
      WHERE i.status = 'open' AND i.amount_cents - i.amount_paid_cents - COALESCE(i.discount_cents,0) > 0
      ORDER BY i.created_at`, []);

  // ── Ad spend ─────────────────────────────────────────────────────────────
  const ads = await q(
    `SELECT campaign_id, max(name) name, round(sum(cost), 2) cost, sum(clicks) clicks, sum(impressions) impr, round(sum(conversions), 1) conv
       FROM ads_campaigns WHERE day >= ? AND day < ? GROUP BY campaign_id ORDER BY cost DESC`, [weekStart, weekEnd]);
  const prevAds = (await q(`SELECT round(COALESCE(sum(cost),0), 2) c FROM ads_campaigns WHERE day >= ? AND day < ?`, [prevStart, weekStart]))[0]?.c || 0;
  const adsThrough = (await q(`SELECT max(day) d FROM ads_campaigns`, []))[0]?.d || "";

  // ── Expenses ─────────────────────────────────────────────────────────────
  const expenses = await q(
    `SELECT e.vendor, e.category, e.description, e.amount_cents, e.status, e.bill_date, e.source, p.name job
       FROM expenses e LEFT JOIN projects p ON p.id = e.project_id
      WHERE e.status != 'void' AND COALESCE(e.bill_date, substr(e.created_at, 1, 10)) >= ? AND COALESCE(e.bill_date, substr(e.created_at, 1, 10)) < ?
      ORDER BY e.bill_date`, [weekStart, weekEnd]);
  const materials = await q(
    `SELECT p.id, p.name job, p.brand, p.po_number, p.materials_ordered_at, ct.name who,
            COALESCE(f.materials_cents, 0) + COALESCE(f.accessories_cents, 0) + COALESCE(f.shipping_cents, 0) + COALESCE(f.tax_cents, 0) cost
       FROM projects p LEFT JOIN job_financials f ON f.project_id = p.id LEFT JOIN contacts ct ON ct.id = p.contact_id
      WHERE p.materials_ordered_at >= ? AND p.materials_ordered_at < ?
        AND NOT EXISTS (SELECT 1 FROM expenses e2 WHERE e2.project_id = p.id AND e2.status != 'void' AND e2.category = 'Materials')`, [U1, U2]);
  // A job whose Closet Parts bill is entered (Materials, linked to the job) counts once, as that bill.

  // ── Closet Parts orders ──────────────────────────────────────────────────
  // Michael, 2026-12-21: "show each order for what has come in and paid". Every
  // Closet Parts order of the last 60 days, and any older one still owed or not
  // in yet: what it cost, paid or owed, shipped (from the Closet Parts account,
  // expenses.shipped_on) and arrived (the job's materials_received_at).
  const cpOrders = await q(
    `SELECT e.description, e.amount_cents, e.amount_paid_cents, e.bill_date, e.due_date, e.shipped_on,
            e.project_id, p.materials_received_at, p.install_date
       FROM expenses e LEFT JOIN projects p ON p.id = e.project_id
      WHERE e.status != 'void' AND e.category = 'Materials'
        AND (e.vendor = 'Closet Parts' OR e.vendor_id IN (SELECT id FROM vendors WHERE company = 'Closet Parts'))
        AND e.bill_date < ?
        AND (e.bill_date >= ? OR e.amount_paid_cents < e.amount_cents OR (e.project_id IS NOT NULL AND p.materials_received_at IS NULL))
      ORDER BY e.bill_date DESC, e.id DESC`, [weekEnd, addDays(weekEnd, -60)]);

  // ── Follow-up audit ──────────────────────────────────────────────────────
  // Past visits nobody marked: still pending/confirmed after their day.
  const unmarked = await q(`SELECT ${apptCols} ${apptFrom}
      WHERE a.start_at < ? AND a.status IN ('pending', 'confirmed') AND a.type IN ('consultation', 'measure')
        AND COALESCE(l.status, (SELECT l2.status FROM leads l2 WHERE l2.id = p.lead_id), 'new') IN (${OPEN_LEAD.map(() => "?").join(",")})
        AND lower(a.name) NOT LIKE '%time off%'
        AND NOT EXISTS (SELECT 1 FROM projects p3
                         WHERE (p3.id = a.project_id OR (a.lead_id IS NOT NULL AND p3.lead_id = a.lead_id)
                                OR (a.contact_id IS NOT NULL AND p3.contact_id = a.contact_id))
                           AND (p3.status IN ('contracted', 'scheduled_install', 'installing', 'completed')
                                OR EXISTS (SELECT 1 FROM proposals pr WHERE pr.project_id = p3.id)
                                OR EXISTS (SELECT 1 FROM invoices iv WHERE iv.project_id = p3.id)))
      ORDER BY a.start_at DESC`, [nowCentral.slice(0, 10) + "T00:00:00", ...OPEN_LEAD]);
  const neverMarked = (await q(`SELECT count(*) n FROM appointments WHERE start_at < ? AND status IN ('pending', 'confirmed')
      AND type IN ('consultation', 'measure')`, [nowCentral.slice(0, 10) + "T00:00:00"]))[0]?.n || 0;
  // Open leads and their last touch (notes, logged activity, mail, a visit).
  const openLeads = await q(
    `SELECT l.id, l.name, l.status, l.brand, l.created_at, l.interest,
            max(l.updated_at,
                COALESCE((SELECT max(created_at) FROM lead_notes n WHERE n.lead_id = l.id), ''),
                COALESCE((SELECT max(created_at) FROM activity_log g WHERE g.entity_type = 'lead' AND g.entity_id = l.id), ''),
                COALESCE((SELECT max(created_at) FROM communications m WHERE m.contact_id = l.contact_id), '')) last_utc,
            (SELECT max(start_at) FROM appointments a WHERE a.lead_id = l.id AND a.status != 'cancelled') last_visit,
            (SELECT max(pr.sent_at) FROM proposals pr JOIN projects p ON p.id = pr.project_id WHERE p.lead_id = l.id) proposal_sent,
            (SELECT group_concat(DISTINCT pr.status) FROM proposals pr JOIN projects p ON p.id = pr.project_id WHERE p.lead_id = l.id) proposal_status,
            (SELECT count(*) FROM projects p JOIN contracts c ON c.project_id = p.id WHERE p.lead_id = l.id AND c.signed_by_customer_at IS NOT NULL) signed
       FROM leads l
      WHERE l.archived_at IS NULL AND l.status IN (${OPEN_LEAD.map(() => "?").join(",")})`, OPEN_LEAD);
  const stale = [];
  for (const l of openLeads) {
    if (l.signed) continue;
    const touch = [centralOfUtc(l.last_utc), l.last_visit || ""].sort().pop();
    if (touch > nowCentral) continue; // a visit still ahead: not stale
    const age = daysAgo(touch, nowCentral);
    if (age < STALE_DAYS) continue;
    const exp = String(l.proposal_status || "").includes("expired");
    stale.push({
      ...l, age, touch,
      call: age >= 45 || exp ? "close" : "follow",
      why: exp ? "proposal expired" : l.proposal_sent ? "proposal sent, not signed" : l.last_visit ? "visited, no proposal" : "never visited",
    });
  }
  stale.sort((a, b) => b.age - a.age);

  // ── Next week ────────────────────────────────────────────────────────────
  const ahead = await q(`SELECT ${apptCols} ${apptFrom}
      WHERE a.start_at >= ? AND a.start_at < ? AND a.status NOT IN ('cancelled') AND a.type NOT IN ('unavailable')
      ORDER BY a.start_at`, [weekEnd + "T00:00:00", nextEnd + "T00:00:00"]);
  const aheadInstalls = await q(
    `SELECT p.id, p.name job, p.install_date, p.brand, ct.name who, p.materials_received_at FROM projects p LEFT JOIN contacts ct ON ct.id = p.contact_id
      WHERE p.install_date >= ? AND p.install_date < ? ORDER BY p.install_date`, [weekEnd, nextEnd]);

  // ── Totals ───────────────────────────────────────────────────────────────
  const sum = (rows, k) => rows.reduce((s, r) => s + Number(r[k] || 0), 0);
  const t = {
    leads: leads.length, prevLeads,
    calls: weekCalls.length,
    booked: booked.length, ran: ran.length, cancelled: cancelled.length,
    sales: sales.length, salesCents: sum(sales, "total_cents"), prevSales,
    installs: installs.filter((i) => i.install_date < nowCentral.slice(0, 10)).length,
    cash: sum(payments, "amount_cents"), prevCash,
    adSpend: sum(ads, "cost"), prevAds, adLeads: leads.filter((l) => channelOf(l) === "Google Ads").length,
    expenses: sum(expenses, "amount_cents"), materials: sum(materials, "cost"),
    ar: sum(openInvoices, "due"),
  };
  const lastDay = addDays(weekEnd, -1);
  const range = `${MONTHS[+weekStart.slice(5, 7) - 1]} ${+weekStart.slice(8)} – ${weekStart.slice(5, 7) === lastDay.slice(5, 7) ? "" : MONTHS[+lastDay.slice(5, 7) - 1] + " "}${+lastDay.slice(8)}, ${lastDay.slice(0, 4)}`;
  const subject = `Weekly status: ${range} · ${t.leads} leads, ${t.sales} sales, ${money(t.cash)} collected`;

  // ── HTML ─────────────────────────────────────────────────────────────────
  const h2 = (s, note) => `<h2 style="font-size:17px;font-weight:800;color:${C.ink};margin:30px 0 4px;padding-top:18px;border-top:1px solid ${C.line}">${s}</h2>${note ? `<p style="font-size:13px;color:${C.muted};margin:0 0 10px;line-height:1.5">${note}</p>` : ""}`;
  const para = (s) => `<p style="font-size:14px;line-height:1.55;color:${C.soft};margin:6px 0 10px">${s}</p>`;
  const delta = (cur, prev, fmt = (x) => x) => {
    if (prev === undefined || prev === null) return "";
    const d = cur - prev;
    if (!d) return `<div style="font-size:11px;color:${C.muted}">same as prior wk</div>`;
    return `<div style="font-size:11px;color:${C.muted}">${d > 0 ? "▲" : "▼"} ${fmt(Math.abs(d))} vs prior wk</div>`;
  };
  // inline-block tiles: four across on a desktop, two across on a phone
  const tile = (label, value, sub = "") =>
    `<div style="display:inline-block;vertical-align:top;box-sizing:border-box;width:23.5%;min-width:138px;margin:0 1% 8px 0;padding:11px 10px;background:${C.bg};border:1px solid ${C.line};border-radius:6px">
       <div style="font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${C.muted}">${label}</div>
       <div style="font-size:22px;font-weight:800;color:${C.ink};margin:4px 0 2px">${value}</div>${sub}</div>`;
  const tiles = (cells) => `<div style="font-size:0;margin:0 -1% 0 0">${cells.join("")}</div>`;
  const table = (head, rows, alignRight = []) => rows.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="word-break:break-word;border-collapse:collapse;font-size:13px;margin:6px 0 4px">
        <tr>${head.map((x, i) => `<th align="${alignRight.includes(i) ? "right" : "left"}" style="padding:6px 8px;border-bottom:2px solid ${C.line};font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:${C.muted}">${x}</th>`).join("")}</tr>
        ${rows.map((r) => `<tr>${r.map((x, i) => `<td align="${alignRight.includes(i) ? "right" : "left"}" valign="top" style="padding:7px 8px;border-bottom:1px solid ${C.line};color:${C.soft}">${x}</td>`).join("")}</tr>`).join("")}
      </table>`
    : para(`<span style="color:${C.muted}">None this week.</span>`);
  const apptRow = (a) => [`${dayLabel(a.start_at.slice(0, 10))}, ${timeLabel(a.start_at)}`, esc(a.name) + brandTag(a.brand), esc(a.type), esc(a.who || "unassigned")];

  // Channel mix
  const byChannel = {};
  for (const l of leads) byChannel[channelOf(l)] = (byChannel[channelOf(l)] || 0) + 1;
  const byBrand = {};
  for (const l of leads) byBrand[l.brand || "NCC"] = (byBrand[l.brand || "NCC"] || 0) + 1;

  // Expenses by category
  const byCat = {};
  for (const e of expenses) byCat[e.category || "Uncategorized"] = (byCat[e.category || "Uncategorized"] || 0) + Number(e.amount_cents || 0);

  const totalOut = t.adSpend * 100 + t.expenses + t.materials;

  const body = `
  ${tiles([
    tile("New leads", t.leads, delta(t.leads, t.prevLeads)),
    tile("Visits booked", t.booked),
    tile("Visits run", t.ran, t.cancelled ? `<div style="font-size:11px;color:${C.muted}">${t.cancelled} cancelled</div>` : ""),
    tile("Sales signed", t.sales, `<div style="font-size:11px;color:${C.muted}">${money(t.salesCents)}</div>`),
    tile("Installs", t.installs),
    tile("Cash collected", money(t.cash), delta(t.cash, t.prevCash, money)),
    tile("Ad spend", money(t.adSpend * 100), delta(Math.round(t.adSpend), Math.round(t.prevAds), (x) => money(x * 100))),
    tile("Expenses + materials", money(t.expenses + t.materials)),
  ])}

  ${h2("The week in one paragraph")}
  ${para(summaryLine(t, { stale, unmarked, openInvoices }))}

  ${h2("Leads", `${t.leads} new (${Object.entries(byBrand).map(([b, n]) => `${BRAND_SHORT[b] || b} ${n}`).join(", ") || "none"}), ${t.calls} phone call${t.calls === 1 ? "" : "s"} (spam left out).`)}
  ${table(["Came in", "Name", "Wants", "Source", "Now"], leads.map((l) => [
    dayLabel(centralOfUtc(l.created_at).slice(0, 10)), esc(l.name) + brandTag(l.brand), esc(l.interest || "—"), esc(channelOf(l)), esc(l.status),
  ]))}
  ${Object.keys(byChannel).length ? para(`By source: ${Object.entries(byChannel).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${n}`).join(" · ")}`) : ""}

  ${h2("Appointments", "Booked = put on the calendar this week (for any date). Run = on the calendar this week and not cancelled.")}
  <div style="font-size:13px;font-weight:700;color:${C.ink};margin:10px 0 0">Booked this week (${booked.length})</div>
  ${table(["When", "Customer", "Type", "With"], booked.map(apptRow))}
  <div style="font-size:13px;font-weight:700;color:${C.ink};margin:14px 0 0">Run this week (${ran.length})</div>
  ${table(["When", "Customer", "Type", "With"], ran.map(apptRow))}
  ${cancelled.length ? para(`Cancelled or no-show: ${cancelled.map((a) => esc(a.name)).join(", ")}.`) : ""}

  ${h2("Sales", `${t.sales} contract${t.sales === 1 ? "" : "s"} signed for ${money(t.salesCents)}. Prior week: ${prevSales.n || 0} for ${money(prevSales.c || 0)}.`)}
  ${table(["Signed", "Customer", "Job", "Contract", "Amount"], sales.map((s) => [
    dayLabel(centralOfUtc(s.signed_by_customer_at).slice(0, 10)), esc(s.who) + brandTag(s.brand), esc(String(s.job).replace(/ — .*$/, "")), esc(s.number), money(s.total_cents),
  ]), [4])}
  ${proposalsSent.length ? para(`Proposals sent: ${proposalsSent.map((p) => `${esc(p.who)} (${esc(p.number)})`).join(", ")}.`) : para(`<span style="color:${C.muted}">No proposals sent.</span>`)}

  ${h2("Installs")}
  ${table(["Install day", "Customer", "Job", "Status"], installs.map((i) => [
    i.install_date ? dayLabel(i.install_date) : "—", esc(i.who) + brandTag(i.brand), esc(String(i.job).replace(/ — .*$/, "")), esc(i.status.replace(/_/g, " ")),
  ]))}

  ${h2("Cash collected", `${money(t.cash)} in ${payments.length} payment${payments.length === 1 ? "" : "s"}. Still owed on open invoices: ${money(t.ar)}.`)}
  ${table(["Paid", "Customer", "Invoice", "How", "Amount"], payments.map((p) => [
    dayLabel(centralOfUtc(p.paid_at).slice(0, 10)), esc(p.who) + brandTag(p.brand), `${esc(p.number)} · ${esc(p.type)}`, esc(p.method || "—"), money(p.amount_cents),
  ]), [4])}

  ${h2("Ad spend", `Google Ads account 122-861-0019, through ${adsThrough ? dayLabel(adsThrough) : "—"}. Meta ads are not running.`)}
  ${table(["Campaign", "Spend", "Clicks", "Cost / click", "Conversions"], ads.map((a) => [
    esc(a.name), money2(a.cost), a.clicks, a.clicks ? money2(a.cost / a.clicks) : "—", a.conv,
  ]).concat(ads.length > 1 ? [[`<strong>Total</strong>`, `<strong>${money2(t.adSpend)}</strong>`, sum(ads, "clicks"), "", Math.round(sum(ads, "conv") * 10) / 10]] : []), [1, 2, 3, 4])}
  ${para(`Leads the CRM traced to Google Ads this week: ${t.adLeads}${t.adLeads ? ` (${money2(t.adSpend / t.adLeads)} each)` : ""}. Calls from ads are counted by Google as conversions but are not all traced to a lead yet.`)}

  ${h2("Expenses", "Bills entered in the CRM dated this week, and materials ordered for jobs this week at the job's costed price.")}
  ${table(["Date", "Paid to", "Category", "For", "Amount"], expenses.map((e) => [
    e.bill_date ? dayLabel(e.bill_date) : "—", esc(e.vendor || "—"), esc(e.category || "—"), esc(e.description || e.job || "—"), money(e.amount_cents),
  ]).concat(materials.map((m) => [
    dayLabel(centralOfUtc(m.materials_ordered_at).slice(0, 10)), "Closet Parts", "Materials", `${esc(m.who)}${m.po_number ? ` · ${esc(m.po_number)}` : ""}`, money(m.cost),
  ])), [4])}
  ${Object.keys(byCat).length ? para(`By category: ${Object.entries(byCat).map(([k, c]) => `${esc(k)} ${money(c)}`).join(" · ")}${t.materials ? ` · Materials ${money(t.materials)}` : ""}`) : ""}
  ${para(`<strong>Money out this week</strong> (ads + expenses + materials): ${money(totalOut)} against ${money(t.cash)} collected.`)}

  ${h2("Closet Parts orders", "Every order from the last 60 days, and any older one still owed or not in yet. Amounts are what Closet Parts billed. Shipped is from the Closet Parts account; arrived is the day the job's materials were marked received in the CRM.")}
  ${(() => {
    const today = nowCentral.slice(0, 10);
    const md = (ymd) => `${MONTHS[+ymd.slice(5, 7) - 1]} ${+ymd.slice(8, 10)}`;
    const cents2 = (c) => money2(Number(c || 0) / 100);
    const owedOf = (o) => Number(o.amount_cents || 0) - Number(o.amount_paid_cents || 0);
    const rows = cpOrders.map((o) => {
      const owed = owedOf(o);
      const late = owed > 0 && o.due_date && o.due_date < today;
      const paid = owed <= 0 ? `<span style="color:${C.good}">Paid</span>`
        : `<span style="color:${C.warn};font-weight:700">Owes ${cents2(owed)}${late ? ", past due" : ""}</span>`;
      const arrived = !o.project_id ? "—"
        // a received date from before this order belongs to the job's first order (an add-on)
        : o.materials_received_at && centralOfUtc(o.materials_received_at).slice(0, 10) >= o.bill_date
          ? md(centralOfUtc(o.materials_received_at).slice(0, 10))
        : `<span style="color:${C.warn}">not marked</span>`;
      // two columns so it reads on a phone: the order and its dates | the amount and paid
      const num = (String(o.description || "").match(/^Order (\d+)/) || [])[1];
      const what = String(o.description || "").replace(/^Order \d+ · /, "").replace(/^CP\s*-?\s*\d+\s*-\s*/, "");
      return [
        `<strong style="color:${C.ink}">${esc(what)}</strong>${num ? ` <span style="color:${C.muted}">#${num}</span>` : ""}`
          + `<div style="font-size:12px;color:${C.muted};margin-top:2px">Ordered ${md(o.bill_date)} · shipped ${o.shipped_on ? md(o.shipped_on) : "not yet"} · arrived ${arrived}</div>`,
        `<strong style="color:${C.ink}">${cents2(o.amount_cents)}</strong><div style="font-size:12px;margin-top:2px">${paid}</div>`,
      ];
    });
    const billed = sum(cpOrders, "amount_cents"), owedAll = cpOrders.reduce((s, o) => s + Math.max(0, owedOf(o)), 0);
    return table(["Order", "Amount"], rows, [1])
      + (cpOrders.length ? para(`${cpOrders.length} order${cpOrders.length === 1 ? "" : "s"}, ${cents2(billed)} billed: ${cents2(billed - owedAll)} paid, <strong>${cents2(owedAll)} owed</strong>.`) : "");
  })()}

  ${h2("Follow-up audit", `Open leads with no contact in ${STALE_DAYS}+ days, and past visits nobody marked as run. "Close" means mark it lost so it leaves the pipeline; "Follow up" means one more call or text.`)}
  ${table(["Lead", "Stage", "Last contact", "Where it stands", "Call"], stale.map((l) => [
    esc(l.name) + brandTag(l.brand), esc(l.status), `${l.age} days ago`, esc(l.why),
    l.call === "close" ? `<strong style="color:${C.clay}">Close</strong>` : `<strong style="color:${C.warn}">Follow up</strong>`,
  ]))}
  ${unmarked.length ? `<div style="font-size:13px;font-weight:700;color:${C.ink};margin:14px 0 0">Visits past their date with no proposal (${unmarked.length})</div>
  ${para(`These consultations are still "confirmed" on the calendar. Each one either happened (start a proposal or mark it lost) or didn't (mark it no-show).`)}
  ${table(["When", "Customer", "Type", "With"], unmarked.slice(0, 15).map(apptRow))}
  ${unmarked.length > 15 ? para(`…and ${unmarked.length - 15} older.`) : ""}` : ""}
  ${openInvoices.length ? `<div style="font-size:13px;font-weight:700;color:${C.ink};margin:14px 0 0">Open invoices (${money(t.ar)})</div>
  ${table(["Invoice", "Customer", "Sent", "Owed"], openInvoices.map((i) => [
    esc(i.number), esc(i.who) + brandTag(i.brand), `${daysAgo(centralOfUtc(i.created_at), nowCentral)} days ago`, money(i.due),
  ]), [3])}` : ""}

  ${h2("Coming up this week")}
  ${table(["When", "Customer", "Type", "With"], ahead.map(apptRow).concat(aheadInstalls.map((i) => [
    dayLabel(i.install_date), esc(i.who) + brandTag(i.brand), "install", i.materials_received_at ? "materials in" : `<span style="color:${C.warn}">materials not in yet</span>`,
  ])).sort((a, b) => 0))}
  `;

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.fog};font-family:'Helvetica Neue',Arial,sans-serif;color:${C.ink}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(summaryLine(t, { stale, unmarked, openInvoices }).replace(/<[^>]+>/g, ""))}</span>
<div style="max-width:720px;margin:0 auto;padding:24px 14px">
  <div style="background:#fff;border:1px solid ${C.line};border-top:4px solid ${C.clay};border-radius:10px;padding:24px 16px">
    <div style="font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:${C.clay}">National Closet Company · Nashville Luxury Closets &amp; Cabinets</div>
    <h1 style="font-size:24px;font-weight:800;line-height:1.15;margin:8px 0 4px">Weekly status report</h1>
    <div style="font-size:14px;color:${C.muted};margin-bottom:16px">Monday ${esc(range.split(" – ")[0])} to Sunday ${esc(dayLabel(lastDay).slice(4))} · from the CRM and Google Ads</div>
    ${body}
    <p style="font-size:12px;color:${C.muted};margin:26px 0 0;line-height:1.5;border-top:1px solid ${C.line};padding-top:14px">Every figure comes from the CRM at nationalclosetco.com/crm and the Google Ads account, as they stood when this was sent. Amounts in the sales table are contract totals; cash is what was actually paid.</p>
  </div>
</div></body></html>`;

  return { subject, html, data: { weekStart, weekEnd, t, stale: stale.length, unmarked: unmarked.length } };
}

function summaryLine(t, { stale, unmarked, openInvoices }) {
  const bits = [];
  bits.push(`${t.leads} new lead${t.leads === 1 ? "" : "s"} came in${t.prevLeads !== undefined ? ` (${t.prevLeads} the week before)` : ""}`);
  bits.push(`${t.booked} visit${t.booked === 1 ? " was" : "s were"} booked and ${t.ran} ran`);
  bits.push(t.sales ? `${t.sales} contract${t.sales === 1 ? "" : "s"} signed for ${money(t.salesCents)}` : "no contracts were signed");
  let s = bits.join(", ") + ". ";
  s += t.cash ? `${money(t.cash)} was collected. ` : "No payments came in. ";
  s += `Google Ads spent ${money(t.adSpend * 100)}${t.adLeads ? ` for ${t.adLeads} traced lead${t.adLeads === 1 ? "" : "s"}` : ""}. `;
  const todo = [];
  if (stale.length) todo.push(`${stale.length} open lead${stale.length === 1 ? "" : "s"} need a call or closing out`);
  if (unmarked.length) todo.push(`${unmarked.length} past visit${unmarked.length === 1 ? "" : "s"} need marking`);
  if (openInvoices.length) todo.push(`${openInvoices.length} invoice${openInvoices.length === 1 ? " is" : "s are"} open`);
  if (todo.length) s += `To do: ${todo.join("; ")}.`;
  return s;
}
