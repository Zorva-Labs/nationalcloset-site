// First-party outcomes for a cohort of CRM inquiries. No contact details or identifiers returned.
import { addDays, centralMidnightUtc } from './dates.js';

export const FUNNEL_SQL = `WITH cohort AS (
  SELECT id, brand FROM leads
  WHERE brand IN ('NCC','NLC') AND archived_at IS NULL AND COALESCE(status,'') != 'spam'
    AND created_at >= ?1 AND created_at < ?2
    AND (channel='Google Ads' OR COALESCE(gclid,'')<>'' OR
      (lower(utm_source)='google' AND lower(utm_medium) IN ('cpc','ppc','paidsearch')))
),
visits AS (
  SELECT a.lead_id,
    MAX(CASE WHEN a.status IN ('confirmed','completed') THEN 1 ELSE 0 END) AS consult_booked,
    MAX(CASE WHEN a.status='completed' THEN 1 ELSE 0 END) AS consult_completed
  FROM appointments a JOIN cohort l ON l.id=a.lead_id
  WHERE a.type='consultation'
  GROUP BY a.lead_id
),
sales AS (
  SELECT p.lead_id, COUNT(DISTINCT c.id) AS signed_contracts, SUM(c.total_cents) AS signed_value_cents
  FROM contracts c JOIN projects p ON p.id=c.project_id JOIN cohort l ON l.id=p.lead_id
  WHERE c.signed_by_customer_at IS NOT NULL AND c.signed_by_customer_at<>'' AND c.status NOT IN ('void','voided')
  GROUP BY p.lead_id
)
SELECT l.brand, COUNT(*) AS inquiries,
  SUM(COALESCE(v.consult_booked,0)) AS booked_consultations,
  SUM(COALESCE(v.consult_completed,0)) AS completed_consultations,
  SUM(CASE WHEN v.consult_completed=1 OR s.signed_contracts>0 THEN 1 ELSE 0 END) AS progressed_leads,
  SUM(CASE WHEN s.signed_contracts>0 THEN 1 ELSE 0 END) AS signed_leads,
  SUM(COALESCE(s.signed_contracts,0)) AS signed_contracts,
  SUM(COALESCE(s.signed_value_cents,0)) AS signed_value_cents
FROM cohort l LEFT JOIN visits v ON v.lead_id=l.id LEFT JOIN sales s ON s.lead_id=l.id
GROUP BY l.brand ORDER BY l.brand`;
export function funnelBounds(start,end) {
  const sqlDate = d => new Date(centralMidnightUtc(d)).toISOString().slice(0,19).replace('T',' ');
  return [sqlDate(start),sqlDate(addDays(end,1))];
}
export async function adsFunnel(db,start,end) {
  const rows=(await db.prepare(FUNNEL_SQL).bind(...funnelBounds(start,end)).all()).results||[];
  const columns=['inquiries','booked_consultations','completed_consultations','progressed_leads','signed_leads','signed_contracts','signed_value_cents'];
  return {start,end,rows:['NCC','NLC'].map(brand=>{
    const row=rows.find(r=>r.brand===brand)||{};
    return {brand,...Object.fromEntries(columns.map(k=>[k,Number(row[k])||0]))};
  })};
}
