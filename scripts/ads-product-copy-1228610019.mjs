#!/usr/bin/env node
/* Product-led copy for the six responsive search ads of campaign 24585713194 in
 * 122-861-0019 (2026-11-30, Michael: "change all of the ads to be more like ads
 * from california closets. more about the products, closets, pantries,
 * cabinets, luxury and affordable options").
 *
 *   node scripts/ads-product-copy-1228610019.mjs           # validate only
 *   node scripts/ads-product-copy-1228610019.mjs --apply
 *
 * The style is a national closet brand's: what goes in the space (islands,
 * glass fronts, lighting, drawers, pull-outs), the finishes and hardware, the
 * range from affordable to luxury, the free in-home design. The words are ours
 * and every claim is one the site makes; no competitor's name or wording, no
 * prices, no phone number, no "!" in a headline. Paths and final URLs stay.
 * Each ad is updated in place (headlines and descriptions) and goes back
 * through Google's review.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const APPLY = process.argv.includes('--apply');
const C = 'customers/1228610019', LOGIN = '1611228190', API = 'https://googleads.googleapis.com/v26';
const env = process.env;
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': LOGIN, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const raw = async (p, payload) => (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json();
const gaql = async (q) => { const r = await raw('/googleAds:search', { query: q }); if (r.error) throw new Error(JSON.stringify(r.error).slice(0, 400)); return r.results || []; };
const errs = (r) => (r.error?.details || []).flatMap((d) => d.errors || []).map((e) => `${Object.values(e.errorCode || {}).join('/')}: ${e.message}${e.trigger?.stringValue ? ' [' + e.trigger.stringValue + ']' : ''}`).join(' | ') || JSON.stringify(r.error).slice(0, 300);

// ad id → { group, H (15, ≤30), D (4, ≤90) }
const ADS = {
  '833353452710': { group: 'Luxury Closets', H: [
    'Luxury Closets in Nashville', 'Luxury Walk-In Closet Design', 'Designer Closets, Made to Fit', 'Closet Islands With Drawers', 'Glass-Front Doors & Lighting',
    'Wood-Grain & Premium Finishes', 'Brass, Black & Bronze Hardware', 'Jewelry & Valet Drawers', 'Dedicated Shoe Walls', 'Boutique Closet Lighting',
    'Your Dressing Room, Designed', 'See Your Closet in 3D First', 'Free In-Home Design Visit', 'Lifetime Warranty on Systems', 'Book Your Free Design Visit'],
    D: [
    'Walk-in closets with islands, glass fronts, LED lighting and premium wood-grain finishes.',
    'Jewelry drawers, valet rods, shoe walls and hampers, each placed where you reach for it.',
    'Your designer brings finish samples and shows the finished closet in photorealistic 3D.',
    'Furniture-grade 3/4-inch board and soft-close drawers, installed by our own team.'] },
  '833272161517': { group: 'Affordable Closets', H: [
    'Affordable Custom Closets', 'Custom Closets, Fairly Priced', 'Reach-In Closet Systems', 'Walk-In Closet Systems', 'Double-Hang, Shelves & Drawers',
    'Shoe Shelves & Hampers', 'Classic White or Wood-Grain', 'Soft-Close Drawer Hardware', 'Deeper 14″ Shelves, Standard', 'What Sets a Closet\'s Price',
    'Exact Price at a Free Visit', 'Pay in Three Installments', 'Free In-Home 3D Design', 'Lifetime Warranty on Systems', 'Book Your Free Design Visit'],
    D: [
    'Reach-in and walk-in closet systems with hanging, shelves and drawers, built to fit.',
    'Price follows the wall length, the drawers, the finish and extras. Exact quote, free.',
    'Classic white or wood-grain finishes on 3/4-inch furniture board, not wire shelving.',
    'Pay in three parts: half at signing, a quarter at scheduling, the rest on install day.'] },
  '833353452842': { group: 'Pantries', H: [
    'Custom Pantries in Nashville', 'Walk-In Pantry Design', 'Butler\'s Pantry Cabinets', 'Custom Pantry Shelving', 'Pull-Out Drawers & Baskets',
    'Spice Pull-Outs & Deep Drawers', 'Open Shelves or Full Cabinets', 'Pantry Lighting Built In', 'Shelves That Stay Level', 'Affordable to Luxury Pantries',
    'See Your Pantry in 3D First', 'Free In-Home Design Visit', 'Installed by Our Own Team', 'Lifetime Warranty on Systems', 'Book Your Free Design Visit'],
    D: [
    'Walk-in, butler\'s and kitchen pantries with pull-outs, deep drawers and shelving.',
    'Open pantry shelving or full pantry cabinets, with lighting, baskets and spice pull-outs.',
    '3/4-inch furniture board that stays flat and level under a full load. Free 3D design.',
    'Designed free in your home, built to the inch and installed by our own team.'] },
  '833353452719': { group: 'Closets', H: [
    'Custom Closets in Nashville', 'Custom Closet Design', 'Walk-In & Reach-In Closets', 'Custom Closet Systems', 'Closet Design & Installation',
    'Affordable to Luxury Closets', 'Double-Hang, Drawers & Shoes', 'Islands, Lighting & Glass', 'Dozens of Colors & Finishes', 'Deeper 14″ Shelves, Standard',
    'See Your Closet in 3D First', 'Most Closets Done in One Day', 'Installed by Our Own Team', 'Lifetime Warranty on Systems', 'Book Your Free Design Visit'],
    D: [
    'Walk-in and reach-in closets with hanging, drawers, shoe shelves and hampers, made to fit.',
    'Dozens of colors and finishes, from crisp whites to warm wood-grains, with soft-close.',
    'A designer measures your space and shows your closet in 3D, with one price. Free.',
    'From a simple reach-in to a walk-in with an island and lighting. Most installs in a day.'] },
  '833353452845': { group: 'Custom Cabinets', H: [
    'Custom Cabinets in Nashville', 'Custom Kitchen Cabinets', 'Custom Kitchen Islands', 'Custom Bathroom Vanities', 'Built-Ins & Media Walls',
    'Laundry & Mudroom Cabinets', 'Coffee Bars & Hutches', 'Shaker, Inset & Flat-Panel', 'Painted or Wood-Grain Finishes', 'Brass, Black & Nickel Hardware',
    'Pull-Out Trash & Pot Drawers', 'Affordable to Luxury Cabinets', 'See Your Room in 3D First', 'Soft-Close Doors & Drawers', 'Book Your Free Design Visit'],
    D: [
    'Kitchens, islands, vanities and built-ins drawn to your walls, not stock widths.',
    'Shaker, inset or flat-panel doors, painted or wood-grain, with brass, black or nickel.',
    'Deep pot drawers, pull-out trash, spice pull-outs and soft-close doors throughout.',
    'A designer measures in person and shows your room in 3D with one exact written price.'] },
  '833217970458': { group: 'Garage, Laundry & Wardrobes', H: [
    'Custom Garage Storage', 'Custom Garage Cabinets', 'Garage Storage Cabinets', 'Overhead Garage Storage Racks', 'Slatwall, Racks & Workbenches',
    'Custom Laundry Room Cabinets', 'Mudroom & Laundry Storage', 'Custom Built-In Wardrobes', 'Garage Storage Installation', 'Reclaim Your Garage Floor',
    'Tall Cabinets & Wall Cabinets', 'See Your Design in 3D First', 'Installed by Our Own Team', 'Free In-Home Design Visit', 'Book Your Free Design Visit'],
    D: [
    'Garage cabinets, overhead racks, slatwall and workbenches that reclaim the garage floor.',
    'Tall cabinets, wall cabinets and workbench bases made to fit your garage, not stock sizes.',
    'Laundry rooms, mudrooms and built-in wardrobes designed to your walls and your routine.',
    'Designed free in your home, shown in 3D, installed by our own team across Middle TN.'] },
};

const bad = [];
for (const [id, a] of Object.entries(ADS)) {
  if (a.H.length !== 15 || a.D.length !== 4) bad.push(`${a.group}: ${a.H.length} headlines, ${a.D.length} descriptions`);
  if (new Set(a.H).size !== 15) bad.push(`${a.group}: duplicate headline`);
  for (const h of a.H) { if (h.length > 30) bad.push(`${a.group} H ${h.length}: ${h}`); if (h.includes('!')) bad.push(`${a.group} H has !: ${h}`); }
  for (const d of a.D) if (d.length > 90) bad.push(`${a.group} D ${d.length}: ${d}`);
  const t = [...a.H, ...a.D].join(' ');
  if (/\$|\d{3}[-. )]\s?\d{3}[-. ]\d{4}/.test(t)) bad.push(`${a.group}: a price or phone number`);
  if (/california|closet factory|closets by design|container store|elfa|inspired closets|tailored living|closetmaid/i.test(t)) bad.push(`${a.group}: a competitor's name`);
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }

const cust = (await gaql('SELECT customer.id, customer.descriptive_name FROM customer'))[0].customer;
if (cust.id !== '1228610019' || cust.descriptiveName !== 'National Closet Company') throw new Error('wrong account ' + JSON.stringify(cust));
console.log(APPLY ? 'APPLY' : 'validate only');
let ok = 0, failed = 0;
for (const [id, a] of Object.entries(ADS)) {
  const cur = (await gaql(`SELECT ad_group.name, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE ad_group_ad.ad.id = ${id} AND ad_group_ad.status != 'REMOVED'`))[0];
  if (!cur || cur.adGroup.name !== a.group) { failed++; console.log(`  ✗ ad ${id} is not in "${a.group}" (${cur?.adGroup.name})`); continue; }
  const r0 = cur.adGroupAd.ad.responsiveSearchAd;
  if (r0.headlines.map((h) => h.text).join('|') === a.H.join('|') && r0.descriptions.map((d) => d.text).join('|') === a.D.join('|')) { console.log(`  = ${a.group} already has this copy`); continue; }
  const r = await raw('/ads:mutate', { validateOnly: !APPLY, operations: [{ update: { resourceName: `${C}/ads/${id}`, responsiveSearchAd: { headlines: a.H.map((text) => ({ text })), descriptions: a.D.map((text) => ({ text })) } }, updateMask: 'responsive_search_ad.headlines,responsive_search_ad.descriptions' }] });
  if (r.error) { failed++; console.log(`  ✗ ${a.group}: ${errs(r)}`); } else { ok++; console.log(`  ✓ ${a.group}`); }
}
console.log(`${ok} ${APPLY ? 'updated' : 'valid'}, ${failed} refused`);
if (failed) process.exitCode = 1;
