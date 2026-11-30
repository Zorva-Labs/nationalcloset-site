#!/usr/bin/env node
/* Final URLs for two ad groups of campaign 24585713194 in 122-861-0019
 * (2026-11-30, Michael: "fix everything" — the Garage and Luxury groups landed
 * on the generic /free-design page; each now has a page of its own with the form).
 *
 *   node scripts/ads-landing-pages-1228610019.mjs           # validate only
 *   node scripts/ads-landing-pages-1228610019.mjs --apply
 *
 * Refuses to run unless each new page answers 200 on the live domain, so an ad
 * is never sent to a page that is not deployed. Updates the RSA's final_urls in
 * place (the ad goes back through Google's review); paths, text and the other
 * four groups stay as they are.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const APPLY = process.argv.includes('--apply');
const C = 'customers/1228610019', CAMPAIGN = '24585713194', LOGIN = '1611228190', API = 'https://googleads.googleapis.com/v26';
const MOVES = {
  'Garage, Laundry & Wardrobes': 'https://nationalclosetco.com/custom-garage-storage-nashville',
  'Luxury Closets': 'https://nationalclosetco.com/luxury-closets-nashville',
};
const env = process.env;
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': LOGIN, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const raw = async (p, payload) => (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json();
const gaql = async (q) => { const r = await raw('/googleAds:search', { query: q }); if (r.error) throw new Error(JSON.stringify(r.error).slice(0, 400)); return r.results || []; };
const errs = (r) => (r.error?.details || []).flatMap((d) => d.errors || []).map((e) => `${Object.values(e.errorCode || {}).join('/')}: ${e.message}`).join(' | ') || JSON.stringify(r.error).slice(0, 300);

for (const url of Object.values(MOVES)) {
  const s = (await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'NashvillesWebDesignCheck/1.0' } })).status;
  if (s !== 200) { console.log(`${url} answers ${s}, not 200 — deploy the page first`); process.exit(1); }
}
const cust = (await gaql('SELECT customer.id, customer.descriptive_name FROM customer'))[0].customer;
if (cust.id !== '1228610019' || cust.descriptiveName !== 'National Closet Company') throw new Error('wrong account ' + JSON.stringify(cust));
console.log(APPLY ? 'APPLY' : 'validate only');
const ads = await gaql(`SELECT campaign.id, ad_group.name, ad_group_ad.ad.id, ad_group_ad.ad.final_urls FROM ad_group_ad WHERE campaign.id = ${CAMPAIGN} AND ad_group_ad.status != 'REMOVED' AND ad_group_ad.ad.type = 'RESPONSIVE_SEARCH_AD'`);
let ok = 0, failed = 0;
for (const [group, url] of Object.entries(MOVES)) {
  const mine = ads.filter((a) => a.adGroup.name === group);
  if (!mine.length) { failed++; console.log(`  ✗ no RSA in "${group}"`); continue; }
  for (const a of mine) {
    const now = a.adGroupAd.ad.finalUrls || [];
    if (now.length === 1 && now[0] === url) { console.log(`  = ${group} already lands on ${url}`); continue; }
    const r = await raw('/ads:mutate', { validateOnly: !APPLY, operations: [{ update: { resourceName: `${C}/ads/${a.adGroupAd.ad.id}`, finalUrls: [url] }, updateMask: 'final_urls' }] });
    if (r.error) { failed++; console.log(`  ✗ ${group}: ${errs(r)}`); } else { ok++; console.log(`  ✓ ${group}: ${now.join(', ')} → ${url}`); }
  }
}
console.log(`${ok} ${APPLY ? 'updated' : 'valid'}, ${failed} refused`);
if (failed) process.exitCode = 1;
