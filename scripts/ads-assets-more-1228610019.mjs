#!/usr/bin/env node
/* More assets for the NCC Search campaign 24585713194 in 122-861-0019
 * (2026-11-30, Michael: "all assets are being used, as many links and images as
 * can be used"). Adds sitelinks to the site's real pages, callouts and
 * structured snippets, and widens the Garage ad's headlines to its keywords
 * (its ad strength was POOR).
 *
 *   node scripts/ads-assets-more-1228610019.mjs           # validate only
 *   node scripts/ads-assets-more-1228610019.mjs --apply
 *
 * Every line is something the site already says: no prices, no phone number
 * (Google refuses one in ad text), no claim the pages don't make. Anything
 * already on the campaign (same text) is skipped, so a rerun adds nothing.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const APPLY = process.argv.includes('--apply');
const C = 'customers/1228610019', CAMPAIGN = '24585713194', LOGIN = '1611228190', API = 'https://googleads.googleapis.com/v26';
const SITE = 'https://nationalclosetco.com';
const env = process.env;
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': LOGIN, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const raw = async (p, payload) => (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json();
const gaql = async (q) => { const r = await raw('/googleAds:search', { query: q }); if (r.error) throw new Error(JSON.stringify(r.error).slice(0, 400)); return r.results || []; };
const errs = (r) => (r.error?.details || []).flatMap((d) => d.errors || []).map((e) => `${Object.values(e.errorCode || {}).join('/')}: ${e.message}`).join(' | ') || JSON.stringify(r.error).slice(0, 300);

const SITELINKS = [
  ['Project Gallery', 'Photos of real installs', 'Closets, pantries and garages', '/gallery'],
  ['Our Work', 'Real projects, start to finish', 'Homes across Middle Tennessee', '/our-work'],
  ['Read Our Reviews', 'What homeowners say on Google', 'Real projects, real customers', '/reviews'],
  ['Custom Cabinets', 'Kitchens, vanities and islands', 'Laundry, mudroom and media walls', '/custom-cabinets-nashville'],
  ['What Sets the Price', 'Size, drawers, finish, extras', 'Exact price at your free design', '/custom-closet-cost-nashville'],
  ['Lifetime Warranty', 'Lifetime warranty on the system', 'Plus a 1-year workmanship promise', '/warranty'],
  ['About Us', 'Family-owned in Gallatin, TN', 'Not a franchise', '/about'],
];
const CALLOUTS = ['Lifetime Warranty', 'Installed by Our Own Team', '3D Design Before You Buy', 'Pay in Three Installments', 'Soft-Close Hardware', '3/4-Inch Furniture Board', 'Custom Cabinets Too'];
const SNIPPETS = [
  ['Styles', ['Shaker Doors', 'Flat-Panel Doors', 'Inset Doors', 'Glass Fronts', 'Wood-Grain Finishes', 'Painted Finishes']],
  ['Types', ['Kitchen Cabinets', 'Bathroom Vanities', 'Kitchen Islands', 'Laundry Cabinetry', 'Mudroom Cabinetry', 'Media Walls', 'Built-In Hutches']],
  ['Neighborhoods', ['Brentwood', 'Franklin', 'Gallatin', 'Hendersonville', 'Mt. Juliet', 'Murfreesboro', 'Spring Hill', 'Lebanon', 'Smyrna', 'Belle Meade']],
];
// Garage, Laundry & Wardrobes (ad group 205596925187): keyword-led headlines in
// place of five generic ones, so the ad matches what the group's keywords ask.
const GARAGE_AD = '205596925187~833217970458';
const GARAGE_HEADLINES = ['Custom Storage Nashville TN', 'Garage Cabinets & Storage', 'Custom Wardrobes & Laundry', 'Custom Garage Cabinets', 'Garage Overhead Storage Racks', 'Slatwall, Racks & Workbenches', 'Custom Laundry Room Cabinets', 'Garage Storage Installation', 'Reclaim Your Garage Floor', 'See Your Design in 3D First', 'Our Own Installers, Not Subs', 'Free In-Home 3D Design', 'Family-Owned, Not a Franchise', 'One Honest Price, Upfront', 'Book Your Free Design Today'];

for (const [t, d1, d2] of SITELINKS) if (t.length > 25 || d1.length > 35 || d2.length > 35) throw new Error('sitelink too long: ' + t);
for (const c of CALLOUTS) if (c.length > 25) throw new Error('callout too long: ' + c);
for (const [, v] of SNIPPETS) for (const x of v) if (x.length > 25) throw new Error('snippet value too long: ' + x);
for (const h of GARAGE_HEADLINES) if (h.length > 30) throw new Error('headline too long: ' + h);
const all = [...SITELINKS.flat(), ...CALLOUTS, ...SNIPPETS.flatMap(([h, v]) => [h, ...v]), ...GARAGE_HEADLINES].join(' ');
if (/\$|\d{3}[-. )]\s?\d{3}[-. ]\d{4}/.test(all)) throw new Error('a price or phone number in the copy');

const cust = (await gaql('SELECT customer.id, customer.descriptive_name FROM customer'))[0].customer;
if (cust.id !== '1228610019' || cust.descriptiveName !== 'National Closet Company') throw new Error('wrong account ' + JSON.stringify(cust));
const CAMP = `${C}/campaigns/${CAMPAIGN}`;
const linked = await gaql(`SELECT campaign.id, campaign_asset.field_type, asset.sitelink_asset.link_text, asset.callout_asset.callout_text, asset.structured_snippet_asset.header FROM campaign_asset WHERE campaign.id = ${CAMPAIGN} AND campaign_asset.status != 'REMOVED'`);
const have = new Set(linked.map((x) => x.campaignAsset.fieldType + ':' + (x.asset.sitelinkAsset?.linkText || x.asset.calloutAsset?.calloutText || x.asset.structuredSnippetAsset?.header || '')));
console.log(`${APPLY ? 'APPLY' : 'validate only'}; ${linked.length} assets on the campaign now`);

const steps = [
  ...SITELINKS.map(([t, d1, d2, p]) => ({ key: 'SITELINK:' + t, field: 'SITELINK', asset: { finalUrls: [SITE + p], sitelinkAsset: { linkText: t, description1: d1, description2: d2 } } })),
  ...CALLOUTS.map((c) => ({ key: 'CALLOUT:' + c, field: 'CALLOUT', asset: { calloutAsset: { calloutText: c } } })),
  ...SNIPPETS.map(([h, v]) => ({ key: 'STRUCTURED_SNIPPET:' + h, field: 'STRUCTURED_SNIPPET', asset: { structuredSnippetAsset: { header: h, values: v } } })),
];
let added = 0, skipped = 0, refused = 0;
for (const s of steps) {
  if (have.has(s.key)) { skipped++; console.log(`  = ${s.key} already on the campaign`); continue; }
  const tmp = `${C}/assets/-1`;
  const r = await raw('/googleAds:mutate', { validateOnly: !APPLY, mutateOperations: [
    { assetOperation: { create: { resourceName: tmp, ...s.asset } } },
    { campaignAssetOperation: { create: { campaign: CAMP, asset: tmp, fieldType: s.field } } },
  ] });
  if (r.error) { refused++; console.log(`  ✗ ${s.key}: ${errs(r)}`); } else { added++; console.log(`  ✓ ${s.key}`); }
}

// The Garage ad: replace its headlines (descriptions stay). Skipped when they already match.
const ad = (await gaql(`SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines FROM ad_group_ad WHERE ad_group_ad.resource_name = '${C}/adGroupAds/${GARAGE_AD}'`))[0];
const now = ad.adGroupAd.ad.responsiveSearchAd.headlines.map((h) => h.text);
if (now.join('|') === GARAGE_HEADLINES.join('|')) console.log('  = Garage ad headlines already set');
else {
  const r = await raw('/ads:mutate', { validateOnly: !APPLY, operations: [{ update: { resourceName: `${C}/ads/${ad.adGroupAd.ad.id}`, responsiveSearchAd: { headlines: GARAGE_HEADLINES.map((text) => ({ text })) } }, updateMask: 'responsive_search_ad.headlines' }] });
  if (r.error) { refused++; console.log(`  ✗ Garage ad headlines: ${errs(r)}`); } else { added++; console.log('  ✓ Garage ad headlines (back into review)'); }
}
console.log(`${added} ${APPLY ? 'applied' : 'valid'}, ${skipped} already there, ${refused} refused`);
if (refused) process.exitCode = 1;
