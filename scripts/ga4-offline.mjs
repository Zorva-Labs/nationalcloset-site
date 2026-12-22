// Shared runner for the existing NCC GA4 offline secondary measurement events.
// Never ships contact fields, CRM primary keys, or click ids; inherit corresponding online consent.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
export const BOOKED_SQL=`WITH eligible AS (
  SELECT a.id AS appointment_id,a.lead_id,a.created_at,l.ga_client_id,l.ga_session_id,
    ROW_NUMBER() OVER (PARTITION BY a.lead_id ORDER BY a.created_at,a.id) AS rn
  FROM appointments a JOIN leads l ON l.id=a.lead_id
  WHERE a.type='consultation' AND a.status IN ('confirmed','completed')
      AND COALESCE(a.source,'')!='web' AND l.brand='NCC' AND l.archived_at IS NULL
      AND COALESCE(l.status,'')!='spam' AND COALESCE(l.ga_client_id,'')<>''
)
SELECT appointment_id,lead_id,created_at,ga_client_id,ga_session_id FROM eligible e
WHERE rn=1 AND created_at>=datetime('now','-70 hours') AND created_at<=datetime('now')
  AND NOT EXISTS(SELECT 1 FROM ads_conversion_uploads u WHERE u.lead_id=e.lead_id OR u.appointment_id=e.appointment_id)
ORDER BY created_at,appointment_id`;
export const SIGNED_SQL=`SELECT c.id AS contract_id,c.total_cents,c.signed_by_customer_at AS signed_at,l.id AS lead_id,l.ga_client_id,l.ga_session_id
  FROM contracts c JOIN projects p ON p.id=c.project_id JOIN leads l ON l.id=p.lead_id
  WHERE c.signed_by_customer_at>=datetime('now','-70 hours') AND c.signed_by_customer_at<=datetime('now')
    AND c.status NOT IN ('void','voided') AND l.brand='NCC' AND l.archived_at IS NULL
    AND COALESCE(l.status,'')!='spam' AND COALESCE(l.ga_client_id,'')<>''
    AND c.total_cents>=0
    AND NOT EXISTS(SELECT 1 FROM ads_contract_uploads u WHERE u.contract_id=c.id)
  ORDER BY c.signed_by_customer_at,c.id`;

const safeInt = n => { n=Number(n); if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid internal numeric ID or money'); return n; };
const literal = s => "'"+String(s).replaceAll("'","''")+"'";
export function payload(kind,r) {
  if (!/^\d+\.\d+$/.test(r.ga_client_id||'')) return null;
  const at=kind==='booked'?r.created_at:r.signed_at;
  const ms=Date.parse(String(at||'').replace(' ','T')+'Z');
  if(!Number.isFinite(ms)||ms>Date.now()||Date.now()-ms>70*3600000)return null;
  const params={engagement_time_msec:100,value:kind==='booked'?1:safeInt(r.total_cents)/100,currency:'USD'};
  if (/^\d+$/.test(r.ga_session_id||'')) params.session_id=Number(r.ga_session_id);
  // GA4 inherits the consent of corresponding online interactions if absent; do not force an opt-in.
  return {client_id:r.ga_client_id,timestamp_micros:ms*1000,events:[{name:kind==='booked'?'booked_consultation':'close_convert_lead',params}]};
}
export function reservation(kind,r) {
  const lead=safeInt(r.lead_id);
  if(kind==='booked'){
    const id=safeInt(r.appointment_id);
    // Atomic reservation per lead as well as appointment; a replacement visit cannot send twice.
    return `INSERT OR IGNORE INTO ads_conversion_uploads(appointment_id,lead_id,click_id,click_id_kind,conversion_time,result)
      SELECT ${id},${lead},'','ga4-mp',${literal(r.created_at)},'{"state":"reserved"}'
      WHERE NOT EXISTS (SELECT 1 FROM ads_conversion_uploads WHERE lead_id=${lead} OR appointment_id=${id})
      RETURNING appointment_id`;
  }
  const id=safeInt(r.contract_id);
  return `INSERT OR IGNORE INTO ads_contract_uploads(contract_id,lead_id,value_cents,signed_at,result)
    VALUES (${id},${lead},${safeInt(r.total_cents)},${literal(r.signed_at)},'{"state":"reserved"}') RETURNING contract_id`;
}
export function outcome(kind,r,result) {
  const table=kind==='booked'?'ads_conversion_uploads':'ads_contract_uploads';
  const key=kind==='booked'?'appointment_id':'contract_id';
  return `UPDATE ${table} SET result=${literal(JSON.stringify(result))} WHERE ${key}=${safeInt(r[key])}`;
}
export async function execute(kind,{d1,send,dry=false,log=console.log}) {
  const rows=d1(kind==='booked'?BOOKED_SQL:SIGNED_SQL);
  const stats={eligible:rows.length,invalid:0,accepted:0,duplicate:0,review:0,validationBlocked:0};
  for(const r of rows){
    let body;
    try{body=payload(kind,r)}catch{body=null}
    if(!body){stats.invalid++;continue}
    if(dry)continue;
    // Debug endpoint must return an explicit empty validationMessages array and successful HTTP.
    let debug;
    try{debug=await send(true,{...body,validation_behavior:'ENFORCE_RECOMMENDATIONS'})}catch{stats.validationBlocked++;continue}
    if(!debug?.ok || !Array.isArray(debug.messages) || debug.messages.length!==0){stats.validationBlocked++;continue}
    if(!d1(reservation(kind,r)).length){stats.duplicate++;continue}
    // Only one attempt. Timeout, ambiguous/non-2xx response, or ledger write failure is left for review
    // instead of retrying blindly and inflating the report.
    let result;
    try{const res=await send(false,body);result=res.ok?{state:'accepted',http:res.status}:{state:'review',http:res.status}}catch{result={state:'review',reason:'transport'}}
    d1(outcome(kind,r,result));
    if(result.state==='accepted')stats.accepted++;else stats.review++;
  }
  log(JSON.stringify({stage:kind,dry,...stats}));
  return stats;
}
export async function main(kind) {
  // No secrets or per-person identifiers in output (including errors from external responses).
  const names=new Set(['NCC_GA4_MP_SECRET','CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_API_KEY','CLOUDFLARE_EMAIL']);
  const env={...process.env};
  for(const line of fs.readFileSync(path.join(os.homedir(),'.env'),'utf8').split('\n')){
    const i=line.indexOf('=');if(i>=0&&names.has(line.slice(0,i)))env[line.slice(0,i)]=line.slice(i+1).replace(/^"|"$/g,'');
  }
  if(!env.NCC_GA4_MP_SECRET)throw Error('NCC GA4 measurement secret is unavailable');
  if(env.CLOUDFLARE_API_TOKEN){delete env.CLOUDFLARE_API_KEY;delete env.CLOUDFLARE_EMAIL;}
  const d1=sql=>JSON.parse(execFileSync('npx',['wrangler','d1','execute','nationalcloset-crm','--remote','--json','--command',sql],{cwd:root,encoding:'utf8',env,stdio:['ignore','pipe','ignore']}))[0].results||[];
  const send=async(debug,body)=>{
    const url='https://www.google-analytics.com/'+(debug?'debug/':'')+'mp/collect?measurement_id=G-EJEDXZZWJN&api_secret='+encodeURIComponent(env.NCC_GA4_MP_SECRET);
    const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
    return debug?{ok:r.ok,messages:(await r.json()).validationMessages}:{ok:r.ok,status:r.status};
  };
  const stats=await execute(kind,{d1,send,dry:process.argv.includes('--dry-run')});
  const table=kind==='booked'?'ads_conversion_uploads':'ads_contract_uploads';
  const unresolved=Number(d1(`SELECT COUNT(*) AS n FROM ${table} WHERE CASE WHEN json_valid(result) THEN json_extract(result,'$.state') IN ('reserved','review') ELSE 0 END`)[0]?.n)||0;
  if(unresolved)console.log(JSON.stringify({stage:kind,unresolved,action:'review ledger before retrying'}));
  if(stats.review||stats.validationBlocked||unresolved)process.exitCode=1;
}
