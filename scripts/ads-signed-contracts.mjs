#!/usr/bin/env node
/* Send signed contracts to Google Ads, with their value, via GA4 (2026-12-21, Michael: "Make all recommended changes").
 *
 *   node scripts/ads-signed-contracts.mjs            # send anything new
 *   node scripts/ads-signed-contracts.mjs --dry-run  # show what would go
 *
 * The same road as ads-offline-conversions.mjs (which sends the booked visits): a Measurement Protocol event for the
 * lead's own GA4 client id, here `close_convert_lead`, a GA4 key event that Google Ads imports as conversion action
 * 7924324222. That action is secondary: it is reported beside each campaign and keyword and never bid on, so one sale is
 * not counted as three conversions. Only the lead's browser id, our ids and the contract total are sent, no personal data.
 *
 * GA4 takes back-dated events for 72 hours, so this runs daily (~/bin/ncc-ads-conversions.sh) and looks back 70. NCC
 * leads only: an NLC lead's client id belongs to that site's own GA4 property. Ledger: D1 ads_contract_uploads (0102). */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dry = process.argv.includes('--dry-run');
const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n')
  .filter((l) => /^(NCC_GA4_MP_SECRET|CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
if (!env.NCC_GA4_MP_SECRET) { console.error('NCC_GA4_MP_SECRET missing from ~/.env'); process.exit(2); }
const childEnv = { ...process.env, CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID };
delete childEnv.CLOUDFLARE_API_KEY; delete childEnv.CLOUDFLARE_EMAIL;
const d1 = (sql) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'nationalcloset-crm', '--remote', '--json', '--command', sql],
  { cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), encoding: 'utf8', env: childEnv, stdio: ['ignore', 'pipe', 'ignore'] }))[0].results;

const rows = d1(`SELECT c.id AS contract_id, c.total_cents, c.signed_by_customer_at AS signed_at, l.id AS lead_id, l.ga_client_id, l.gclid
  FROM contracts c JOIN projects p ON p.id = c.project_id JOIN leads l ON l.id = p.lead_id
  WHERE c.signed_by_customer_at >= datetime('now', '-70 hours') AND c.status NOT IN ('void', 'voided')
    AND l.brand = 'NCC' AND l.ga_client_id IS NOT NULL AND l.ga_client_id != ''
    AND c.id NOT IN (SELECT contract_id FROM ads_contract_uploads)
  ORDER BY c.signed_by_customer_at`);
if (!rows.length) { console.log('signed contracts: nothing new to send'); process.exit(0); }
for (const r of rows) console.log(`signed contract ${r.contract_id} lead ${r.lead_id} $${r.total_cents / 100} signed ${r.signed_at} ${r.gclid ? '(ad click)' : '(no click id)'}`);
if (dry) process.exit(0);

const url = (debug) => `https://www.google-analytics.com/${debug ? 'debug/' : ''}mp/collect?measurement_id=G-EJEDXZZWJN&api_secret=${encodeURIComponent(env.NCC_GA4_MP_SECRET)}`;
for (const r of rows) {
  const body = JSON.stringify({ client_id: r.ga_client_id, timestamp_micros: Date.parse(r.signed_at.replace(' ', 'T') + 'Z') * 1000, non_personalized_ads: false,
    events: [{ name: 'close_convert_lead', params: { engagement_time_msec: 100, contract_id: String(r.contract_id), lead_id: String(r.lead_id), value: r.total_cents / 100, currency: 'USD' } }] });
  const check = await (await fetch(url(true), { method: 'POST', body })).json().catch(() => ({}));
  const problems = (check.validationMessages || []).map((m) => m.description);
  if (problems.length) { console.log(`  contract ${r.contract_id}: REJECTED — ${problems.join('; ')}`); continue; }
  const res = await fetch(url(false), { method: 'POST', body });
  if (!res.ok) { console.log(`  contract ${r.contract_id}: FAILED http ${res.status}`); continue; }
  d1(`INSERT INTO ads_contract_uploads (contract_id, lead_id, value_cents, signed_at, result) VALUES (${r.contract_id}, ${r.lead_id}, ${r.total_cents}, '${r.signed_at}', '{"http":${res.status}}')`);
  console.log(`  contract ${r.contract_id}: sent`);
}
