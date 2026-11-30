#!/usr/bin/env node
/* Campaign 24585713194 in 122-861-0019, made to cover affordable AND luxury
 * closets and cabinets (Michael, 2026-11-30: "make sure all ads line up with the
 * closet business for affordable and luxury closets and cabinets. use negative
 * keywords that won't hurt the positive keywords. setup all conversion tracking
 * and all the landing pages as needed per ad").
 *
 *   - two new broad ad groups: Luxury Closets → /free-design, Affordable Closets
 *     → /custom-closet-cost-nashville (the page that says what sets the price);
 *     "luxury closets" moves from Closets to Luxury Closets
 *   - new RSAs for Closets, Pantries and Custom Cabinets naming both ends of the
 *     range; the old ones removed (the campaign has never served)
 *   - keywords added to Pantries, Custom Cabinets and Garage
 *   - negatives that blocked a keyword or an offer we make removed ("island",
 *     "rack", "racks", "free", "scullery", "coffee bar", "heavy duty", "stain"),
 *     with narrower ones for the freebie searches "free" used to stop
 *
 * Every word in the ads is on the site (index, about, faq, the cost guide, the
 * cabinets and pantry pages). No price and no phone number in ad text. Validates
 * only unless --apply; stops if any negative would block a keyword or a wanted search.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', CAMPAIGN = '24585713194', API = 'https://googleads.googleapis.com/v26';
const C = `customers/${CUSTOMER}`, CAMP = `${C}/campaigns/${CAMPAIGN}`, SITE = 'https://nationalclosetco.com';
const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': MANAGER, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const call = async (p, payload) => { const r = await (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 6000)); return r; };
const gaql = async (q) => (await call('/googleAds:search', { query: q })).results || [];

// ---- the ad groups as they should stand --------------------------------------------
const AD = {
  Closets: {
    url: `${SITE}/free-design`, path: ['custom-closets', 'nashville'],
    headlines: ['Custom Closets Nashville TN', 'Free In-Home 3D Closet Design', 'Affordable to Luxury Closets', 'Walk-In & Reach-In Closets', 'Closet Design & Installation', 'See Your Closet in 3D First', 'One Honest Price, Upfront', 'No Fake 40% Off Gimmicks', 'Family-Owned, Not a Franchise', 'Our Own Installers, Not Subs', 'Deeper 14″ Shelves, Standard', 'Most Closets Done in One Day', 'Rated 5.0 Stars on Google', 'Lifetime Closet Warranty', 'Book Your Free Design Today'],
    descriptions: ['A designer measures your space, shows it in 3D and quotes one honest price. Free.', 'From a simple reach-in to a walk-in with lighting and glass fronts, built to fit.', 'Deeper 14″ shelves standard, installed by our own team, most closets in a single day.', 'Family-owned since 2012. Walk-ins and reach-ins across Nashville and Middle Tennessee.'],
  },
  'Luxury Closets': {
    url: `${SITE}/free-design`, path: ['luxury-closets', 'nashville'],
    keywords: ['luxury closets', 'luxury walk in closet', 'luxury closet design', 'luxury closet company', 'high end closets', 'high end closet design', 'designer closets', 'boutique closet', 'custom dressing room', 'walk in closet with island', 'custom closet island', 'closet lighting installation'],
    headlines: ['Luxury Closets Nashville TN', 'Luxury Walk-In Closet Design', 'High-End Custom Closets', 'Boutique-Style LED Lighting', 'Glass Fronts & Closet Islands', 'Wood-Grain & Premium Finishes', 'Soft-Close Drawers & Doors', 'See Your Closet in 3D First', 'Free In-Home 3D Design', 'Designer Brings Finish Samples', 'Furniture-Grade Materials', 'Our Own Installers, Not Subs', 'Family-Owned, Not a Franchise', 'Lifetime Closet Warranty', 'Book Your Free Design Today'],
    descriptions: ['Walk-ins with islands, glass fronts, LED lighting and premium wood-grain finishes.', 'Your designer brings samples and shows the finished closet in photorealistic 3D. Free.', 'Furniture-grade 3/4-inch board and soft-close hardware, installed by our own team.', 'Luxury without the franchise markup. Family-owned in Middle Tennessee since 2012.'],
  },
  'Affordable Closets': {
    url: `${SITE}/custom-closet-cost-nashville`, path: ['closet-cost', 'nashville'],
    keywords: ['affordable custom closets', 'affordable closet company', 'affordable closet systems', 'affordable walk in closet', 'budget friendly custom closets', 'custom closet cost', 'custom closet prices', 'walk in closet cost', 'reach in closet cost'],
    headlines: ['Affordable Custom Closets', 'Custom Closets, Honest Price', 'What a Custom Closet Costs', 'Exact Price at a Free Visit', 'One Honest Price, Upfront', 'No Fake 40% Off Gimmicks', 'No Franchise Royalties', 'No Showroom Markup', 'Priced for Normal Families', 'Pay in Three Installments', 'Free In-Home 3D Design', 'Deeper 14″ Shelves, Standard', 'Family-Owned, Not a Franchise', 'Rated 5.0 Stars on Google', 'Book Your Free Design Today'],
    descriptions: ['One of the most affordable custom closet options in Middle Tennessee. No sales games.', 'Price is set by wall length, drawers vs. shelves, finish and extras. Exact quote free.', 'No franchise royalties and no showroom to fund, so your money goes into the closet.', 'Pay in three parts: half at signing, a quarter at scheduling, the rest on install day.'],
  },
  Pantries: {
    url: `${SITE}/custom-pantry-nashville`, path: ['custom-pantry', 'nashville'],
    keywords: ['luxury pantry design', 'scullery pantry', 'affordable pantry shelving'],
    headlines: ['Custom Pantries Nashville TN', 'Custom Pantry Shelving', 'Walk-In & Butler Pantries', 'Pantry Cabinets Built to Fit', 'Pull-Outs, Drawers & Shelving', 'Affordable to Luxury Pantries', 'See Your Pantry in 3D First', 'Free In-Home 3D Design', 'One Honest Price, Upfront', 'No More Sagging Wire Shelves', 'No Fake 40% Off Gimmicks', 'Family-Owned, Not a Franchise', 'Our Own Installers, Not Subs', 'Rated 5.0 Stars on Google', 'Book Your Free Design Today'],
    descriptions: ['Custom pantries with pull-outs, deep drawers and shelving, built to the inch.', 'We replace sagging builder wire with 3/4-inch furniture board that stays flat and level.', 'Open shelving or full pantry cabinets with lighting. Free in-home design, one price.', 'Walk-in, butler and kitchen pantries across Middle Tennessee. Family-owned since 2012.'],
  },
  'Custom Cabinets': {
    url: `${SITE}/custom-cabinets-nashville`, path: ['custom-cabinets', 'nashville'],
    keywords: ['luxury kitchen cabinets', 'high end kitchen cabinets', 'high end custom cabinets', 'affordable custom cabinets', 'custom kitchen island', 'custom coffee bar cabinets', 'custom mudroom cabinets'],
    headlines: ['Custom Cabinets Nashville TN', 'Kitchen Cabinets & Islands', 'Custom Bathroom Vanities', 'Built-Ins & Media Walls', 'Laundry & Mudroom Cabinets', 'Cabinets Built to Your Walls', 'Affordable to Luxury Cabinets', 'Inset, Shaker & Wood-Grain', 'See Your Room in 3D First', 'Free In-Home 3D Design', 'One Honest Price, Upfront', 'Installed by Our Own Team', 'Family-Owned, Not a Franchise', 'Lifetime Cabinet Warranty', 'Book Your Free Design Today'],
    descriptions: ['Kitchens, vanities, laundry rooms and built-ins drawn to your walls, not stock widths.', 'Shaker, inset or flat-panel doors, painted or wood-grain, soft-close throughout.', 'A designer measures in person and shows the room in 3D with one exact written price.', 'Free in-home design across Nashville and Middle Tennessee. Family-owned since 2012.'],
  },
  'Garage, Laundry & Wardrobes': {
    keywords: ['garage overhead storage', 'custom garage storage', 'heavy duty garage cabinets'],
  },
};
const MOVE = { 'luxury closets': { from: 'Closets', to: 'Luxury Closets' } };
const NEG_REMOVE = ['island', 'rack', 'racks', 'free', 'scullery', 'coffee bar', 'heavy duty', 'stain'];
const NEG_ADD = [['for free', 'PHRASE'], ['free printable', 'PHRASE'], ['printable', 'BROAD'], ['download', 'BROAD'], ['giveaway', 'BROAD'], ['free shelving', 'PHRASE']];
// searches we want to win: no negative may block any of them
const WANTED = ['free closet design', 'free in home closet design', 'free closet consultation', 'luxury walk in closet with island', 'kitchen island cabinets', 'custom kitchen island', 'closet island with drawers', 'garage overhead storage racks', 'heavy duty garage cabinets', 'scullery pantry', 'coffee bar cabinets', 'stained kitchen cabinets', 'affordable custom closets nashville', 'luxury closets nashville', 'high end closets', 'boutique closet lighting', 'custom closet cost', 'walk in closet cost', 'custom cabinets near me', 'built in cabinets', 'butler pantry cabinets', 'custom laundry room cabinets', 'custom mudroom cabinets', 'designer closets', 'closet company near me', 'custom closets near me', 'closet with glass front cabinets'];

// Google's limits and our rules
for (const [name, g] of Object.entries(AD)) {
  if (!g.headlines) continue;
  const bad = [];
  if (g.headlines.length !== 15 || g.descriptions.length !== 4) bad.push('counts');
  for (const h of g.headlines) if ([...h].length > 30 || /!/.test(h)) bad.push(`headline (${[...h].length}): ${h}`);
  for (const d of g.descriptions) if ([...d].length > 90) bad.push(`description (${[...d].length}): ${d}`);
  for (const p of g.path) if (p.length > 15) bad.push('path: ' + p);
  for (const t of [...g.headlines, ...g.descriptions]) if (/\$|\d{3}[-. )]\d{3}|\bfrom \d/i.test(t)) bad.push('price/phone: ' + t);
  if (new Set(g.headlines).size !== 15) bad.push('duplicate headline');
  if (bad.length) throw new Error(name + ' → ' + bad.join(' | '));
}

// ---- what is there now -----------------------------------------------------------------
const groups = Object.fromEntries((await gaql(`SELECT ad_group.resource_name, ad_group.name FROM ad_group WHERE campaign.id = ${CAMPAIGN} AND ad_group.status != 'REMOVED'`)).map((r) => [r.adGroup.name, r.adGroup.resourceName]));
for (const n of ['Closets', 'Pantries', 'Custom Cabinets', 'Garage, Laundry & Wardrobes']) if (!groups[n]) throw new Error('missing ad group ' + n);
if (groups['Luxury Closets'] || groups['Affordable Closets']) throw new Error('new groups already exist; already applied?');
const kws = (await gaql(`SELECT ad_group.name, ad_group_criterion.resource_name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE campaign.id = ${CAMPAIGN} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => ({ group: r.adGroup.name, rn: r.adGroupCriterion.resourceName, text: r.adGroupCriterion.keyword.text }));
const ads = (await gaql(`SELECT ad_group.name, ad_group_ad.resource_name FROM ad_group_ad WHERE campaign.id = ${CAMPAIGN} AND ad_group_ad.status != 'REMOVED'`)).map((r) => ({ group: r.adGroup.name, rn: r.adGroupAd.resourceName }));
const negs = (await gaql(`SELECT campaign_criterion.resource_name, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${CAMPAIGN} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`)).map((r) => ({ rn: r.campaignCriterion.resourceName, text: r.campaignCriterion.keyword.text, match: r.campaignCriterion.keyword.matchType }));

// ---- the negative check: Google matches negatives without close variants -----------
const words = (s) => s.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
const blocks = (neg, match, query) => {
  const n = words(neg), q = words(query);
  if (match === 'EXACT') return n.join(' ') === q.join(' ');
  if (match === 'PHRASE') return (' ' + q.join(' ') + ' ').includes(' ' + n.join(' ') + ' ');
  return n.every((w) => q.includes(w));
};
const finalNegs = [...negs.filter((n) => !NEG_REMOVE.includes(n.text)), ...NEG_ADD.map(([text, match]) => ({ text, match }))];
const positives = [...kws.map((k) => k.text), ...Object.values(AD).flatMap((g) => g.keywords || [])];
const hits = [];
for (const q of [...positives, ...WANTED]) for (const n of finalNegs) if (blocks(n.text, n.match, q)) hits.push(`"${n.text}" (${n.match}) blocks "${q}"`);
if (hits.length) throw new Error('negatives would still block:\n  ' + hits.join('\n  '));
const removed = negs.filter((n) => NEG_REMOVE.includes(n.text));
if (removed.length !== NEG_REMOVE.length) throw new Error('expected to find every negative to remove; found ' + removed.map((n) => n.text));

// ---- the batch -------------------------------------------------------------------------
const ops = [];
let tmp = -1;
const rsa = (ag, g) => ({ adGroupAdOperation: { create: { adGroup: ag, status: 'ENABLED', ad: { finalUrls: [g.url], responsiveSearchAd: { headlines: g.headlines.map((text) => ({ text })), descriptions: g.descriptions.map((text) => ({ text })), path1: g.path[0], path2: g.path[1] } } } } });
const kw = (ag, text) => ({ adGroupCriterionOperation: { create: { adGroup: ag, status: 'ENABLED', keyword: { text, matchType: 'BROAD' } } } });
for (const name of ['Luxury Closets', 'Affordable Closets']) {
  const ag = `${C}/adGroups/${tmp--}`; groups[name] = ag;
  ops.push({ adGroupOperation: { create: { resourceName: ag, campaign: CAMP, name, status: 'ENABLED', type: 'SEARCH_STANDARD', cpcBidMicros: '10000' } } });
  for (const k of AD[name].keywords.filter((t) => !MOVE[t])) ops.push(kw(ag, k));
  ops.push(rsa(ag, AD[name]));
}
for (const [text, m] of Object.entries(MOVE)) {
  const k = kws.find((x) => x.text === text && x.group === m.from);
  if (!k) throw new Error(`"${text}" not in ${m.from}`);
  ops.push({ adGroupCriterionOperation: { remove: k.rn } }, kw(groups[m.to], text));
}
for (const name of ['Pantries', 'Custom Cabinets', 'Garage, Laundry & Wardrobes']) for (const k of AD[name].keywords) if (!kws.some((x) => x.text === k)) ops.push(kw(groups[name], k));
for (const name of ['Closets', 'Pantries', 'Custom Cabinets']) {
  for (const a of ads.filter((x) => x.group === name)) ops.push({ adGroupAdOperation: { remove: a.rn } });
  ops.push(rsa(groups[name], AD[name]));
}
for (const n of removed) ops.push({ campaignCriterionOperation: { remove: n.rn } });
for (const [text, matchType] of NEG_ADD) ops.push({ campaignCriterionOperation: { create: { campaign: CAMP, negative: true, keyword: { text, matchType } } } });

console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length} operations`);
console.log(`  new groups: Luxury Closets → /free-design (${AD['Luxury Closets'].keywords.length} kw), Affordable Closets → /custom-closet-cost-nashville (${AD['Affordable Closets'].keywords.length} kw)`);
console.log(`  new RSAs: Closets, Pantries, Custom Cabinets (old ones removed); keywords added: ${['Pantries', 'Custom Cabinets', 'Garage, Laundry & Wardrobes'].map((n) => `${n} +${AD[n].keywords.length}`).join(', ')}`);
console.log(`  negatives: removed ${removed.map((n) => n.text).join(', ')}; added ${NEG_ADD.map(([t, m]) => `${t} (${m.toLowerCase()})`).join(', ')}; ${finalNegs.length} after`);
console.log(`  checked: ${finalNegs.length} negatives × ${positives.length + WANTED.length} keywords and wanted searches, none blocked`);
const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `done: ${r.mutateOperationResponses.length} results` : 'valid');
