#!/usr/bin/env node
/* Image, logo and business-name assets for the NCC Search campaign in
 * 122-861-0019 (2026-11-30, Michael: "grab the images from the site and logo
 * as well").
 *
 *   node scripts/ads-images-1228610019.mjs            # validate only
 *   node scripts/ads-images-1228610019.mjs --apply    # create and link
 *
 * The pictures are crops of real jobs on the site (the Fraleys' pantry and
 * closet, Keith & Irena's office wall, a reach-in after, a pantry after) and
 * one 3D design render, cut to Google's sizes in scripts/ads-images/. None of
 * the generated pictures (tools/images/manifest.js), no before/after collage
 * with a label on it, and not the truck (it carries a phone number) — an ad
 * image must not carry overlaid text, and generated pictures are never shown
 * as our work. The logo is img/ncc-logo.png on white.
 *
 * Each step is sent on its own so that one Google refusal (a new account may
 * not have image assets or a verified advertiser yet) does not stop the rest.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const APPLY = process.argv.includes('--apply');
const C = 'customers/1228610019', CAMPAIGN = '24585713194', LOGIN = '1611228190', API = 'https://googleads.googleapis.com/v26';
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'ads-images');
const env = process.env;
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': LOGIN, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const raw = async (p, payload) => (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json();
const gaql = async (q) => { const r = await raw('/googleAds:search', { query: q }); if (r.error) throw new Error(JSON.stringify(r.error).slice(0, 400)); return r.results || []; };
const errs = (r) => (r.error?.details || []).flatMap((d) => d.errors || []).map((e) => `${Object.values(e.errorCode || {}).join('/')}: ${e.message}`).join(' | ') || JSON.stringify(r.error).slice(0, 300);

const cust = (await gaql('SELECT customer.id, customer.descriptive_name FROM customer'))[0].customer;
if (cust.id !== '1228610019' || cust.descriptiveName !== 'National Closet Company') throw new Error('wrong account ' + JSON.stringify(cust));
const CAMP = `${C}/campaigns/${CAMPAIGN}`;

const linked = await gaql(`SELECT campaign.id, campaign_asset.field_type, asset.name, asset.text_asset.text FROM campaign_asset WHERE campaign.id = ${CAMPAIGN} AND campaign_asset.status != 'REMOVED' AND campaign_asset.field_type IN ('AD_IMAGE','BUSINESS_LOGO','BUSINESS_NAME')`);
const have = new Set(linked.map((x) => x.asset.name || x.asset.textAsset?.text));
console.log(`${APPLY ? 'APPLY' : 'validate only'}; already linked: ${linked.length}`);

const IMAGES = fs.readdirSync(DIR).filter((f) => /\.jpg$/.test(f)).sort();
const steps = [
  ...IMAGES.map((f) => ({ label: f, field: 'AD_IMAGE', name: `NCC ${f.replace(/\.jpg$/, '')}`, asset: { imageAsset: { data: fs.readFileSync(path.join(DIR, f)).toString('base64') } } })),
  { label: 'logo-square.png', field: 'BUSINESS_LOGO', name: 'NCC logo square', asset: { imageAsset: { data: fs.readFileSync(path.join(DIR, 'logo-square.png')).toString('base64') } } },
  { label: 'business name', field: 'BUSINESS_NAME', name: 'National Closet Company', asset: { textAsset: { text: 'National Closet Company' } } },
];
// Google refuses AD_IMAGE links over the API at every level (campaign, ad group,
// account: UNSUPPORTED_FIELD_TYPE, 2026-11-30), and the logo and name until the
// advertiser is verified (CUSTOMER_NOT_VERIFIED). A refused link falls back to
// putting the picture in the account's asset library, by name, so it can be
// attached in the Ads UI (Assets → + → Image → Asset library).
const lib = new Set((await gaql("SELECT asset.name FROM asset WHERE asset.type = 'IMAGE'")).map((x) => x.asset.name));
let ok = 0, library = 0, refused = 0;
for (const s of steps) {
  if (have.has(s.name)) { console.log(`  = ${s.label} already linked`); continue; }
  const tmp = `${C}/assets/-1`;
  const r = await raw('/googleAds:mutate', { validateOnly: !APPLY, mutateOperations: [
    { assetOperation: { create: { resourceName: tmp, name: s.field === 'BUSINESS_NAME' ? undefined : s.name, ...s.asset } } },
    { campaignAssetOperation: { create: { campaign: CAMP, asset: tmp, fieldType: s.field } } },
  ] });
  if (!r.error) { ok++; console.log(`  ✓ ${s.field} ${s.label} linked`); continue; }
  console.log(`  ✗ ${s.field} ${s.label}: ${errs(r)}`);
  if (!s.asset.imageAsset) { refused++; continue; }
  if (lib.has(s.name)) { library++; console.log(`    already in the asset library as "${s.name}"`); continue; }
  const r2 = await raw('/assets:mutate', { validateOnly: !APPLY, operations: [{ create: { name: s.name, ...s.asset } }] });
  if (r2.error) { refused++; console.log(`    library upload refused too: ${errs(r2)}`); }
  else { library++; console.log(`    → asset library "${s.name}"${APPLY ? ' ' + r2.results[0].resourceName : ''}`); }
}
console.log(`${ok} linked, ${library} in the asset library, ${refused} refused`);
