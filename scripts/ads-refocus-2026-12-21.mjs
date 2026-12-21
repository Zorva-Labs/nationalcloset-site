#!/usr/bin/env node
/* 2026-12-21 (Michael: "remove the bathroom vanity and kitchen cabinets, lets focus on closets and high end closets. The
 * cabinets leads we are looking for are for pantries, closets, media wall and garage. Make all recommended changes"):
 *   - NLC Cabinets Search: Bathroom Vanities, Kitchen Cabinets, Home Office and Laundry & Mudroom are paused; the campaign is
 *     built-ins and media walls only. Bar and coffee bar keywords are paused, their sitelinks and snippet swapped;
 *   - every live broad keyword in both campaigns is paused and its phrase twin added (broad on Maximize Clicks bought
 *     "rooms to go" on "luxury closets" and "gas fireplace logs" on "fireplace built ins"), plus buyer-worded keywords,
 *     most of them for high-end closets;
 *   - the junk from the Nov 30 – Dec 21 search terms becomes negatives, and NCC loses its leftover cabinet snippet.
 * Nothing is deleted: a paused keyword or ad group can be switched back on. Refuses a negative that would block a live
 * keyword or a WANTED search, and refuses to break the split (each campaign's keywords stay blocked in the other).
 * Validates only unless --apply; safe to run twice. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', NCC = '24585713194', NLC = '24596025074', API = 'https://googleads.googleapis.com/v26';
const C = `customers/${CUSTOMER}`;
const PAUSE_GROUPS = ['Bathroom Vanities', 'Kitchen Cabinets', 'Home Office', 'Laundry & Mudroom'];
const PAUSE_ONLY = ['custom bar cabinets', 'custom coffee bar cabinets']; // paused in NLC with no phrase twin
const ADD = {
  [NCC]: {
    'Luxury Closets': ['luxury custom closets', 'high end custom closets', 'luxury closet designer', 'luxury closet builder', 'luxury master closet', 'luxury primary closet', 'custom dressing room closet', 'luxury closets nashville', 'custom closets brentwood', 'custom closets franklin'],
    Closets: ['custom closets nashville', 'custom closets near me', 'custom closet builder', 'custom closet designer', 'custom master closet', 'custom closet cabinets', 'built in closet'],
    Pantries: ['custom pantry design', 'custom walk in pantry', 'custom pantry builder', 'pantry installation', 'built in pantry', 'custom pantry nashville'],
    'Garage, Laundry & Wardrobes': ['custom garage storage cabinets', 'garage cabinet installers', 'garage cabinet company', 'garage storage company', 'built in garage cabinets', 'garage cabinets nashville'],
  },
  [NLC]: {
    'Built-Ins & Media Walls': ['custom media wall', 'media wall builder', 'media wall installation', 'built in media wall', 'built in entertainment center', 'built in tv wall', 'custom tv wall', 'custom entertainment wall', 'built in bookshelves', 'custom built in cabinets'],
  },
};
const NEG = {
  [NCC]: ['room design', 'design room', '3d room', 'room maker', 'room generator', 'room visualizer', 'room decorator', 'room reorganizer', 'rooms to go', 'room to go', 'room blueprint', 'plan your room', 'design my room', 'design your room', 'rearrange', 'home design', 'design home', 'house design', 'house designer', 'bedroom decoration', 'bedroom colors', 'bedroom designer', 'decorate', 'homebyme', 'ai', 'apps', 'virtual', 'apartment', 'west elm', 'world market', 'worldmarket', 'hobby lobby', 'mathis', 'houzz', 'rh interiors', 'better homes', 'hampton bay', 'lows', 'lowe', 'craftsman', 'kobalt', 'yukon', 'levrack', 'versalift', 'tool chest', 'tool chests', 'tool storage', 'tool organizer', 'tool bench', 'workbench', 'pulley', 'metal', 'lean to', 'storage container', 'hutch', 'cupboard', 'cupboards', 'hinge', 'hinges', 'glides', 'pull out', 'roll out', 'pot and pan', 'spice rack', 'microwave', 'cutting board', 'what is', 'murphy beds', 'armoires', 'ropero', 'shoe storage', 'shoe organizer', 'shoe cabinet', 'shoe racks', 'shoe closet organizer', 'clothes bar', 'clothes hanging', 'wall shelves', 'shelf hooks', 'wood shelving', 'hanging', 'wall paper', 'wallpaper', 'for sale', 'sale', 'clearance', 'kits', 'preassembled', 'unfinished', 'unpainted', 'kitchen design', 'kitchen designs', 'kitchen islands', 'kitchen sets', 'kitchen storage rack', 'kitchen coffee bar', 'open concept', 'shaker cabinets', 'primitive cabinets', 'wellborn', 'homecrest', 'northpoint', 'saber cabinets', 'knb cabinets', 'cabinets plus', 'cabinets painted', 'cabinet shelves', 'sink', 'appliance', 'end panel', 'outdoor', 'wall unit', 'wall units', 'tv wall', 'entertainment wall', 'bookshelves', 'bookcases'],
  [NLC]: ['kitchen', 'kitchens', 'bathroom', 'bathrooms', 'vanity', 'vanities', 'sink', 'sinks', 'desk', 'desks', 'office', 'library', 'laundry', 'washer', 'mudroom', 'insert', 'faux fireplace', 'ventless', 'gas', 'wood burning', 'wood stove', 'logs', 'hearth', 'mantel', 'tile', 'heatilator', 'infrared', 'tv stand', 'tv stands', 'console', 'table', 'tables', 'floating shelf', 'floating shelves', 'wall shelves', 'wine', 'bar cabinet', 'bar cabinets', 'home bar', 'joss and main', 'hampton bay', 'martha stewart', 'seville classics', 'coast to coast', 'vitsoe', 'flexispot', 'american woodmark', 'pinterest', 'images', 'clearance', 'sale', 'ready to assemble', 'cupboards', 'custom cabinets', 'custom cabinetry', 'cabinet maker', 'stone', 'painting', 'interior designers', 'murphy'],
};
const NEG_EXACT = { [NCC]: ['storage cabinet', 'home interior', 'house designs'], [NLC]: ['cabinets', 'wood cabinets', 'bookshelves', 'shelves for bedroom'] };
const WANTED = {
  [NCC]: ['ceiling storage rack', 'garage ceiling storage rack', 'best pantry storage', 'design a space', 'garage storage systems', 'garage cabinets', 'utility cabinets for garage', 'butlers pantry', 'custom pantry designs', 'kitchen pantry designs', 'built in pantry cabinet', 'walk in pantry', 'closet builder', 'cabinets for closets', 'master closet island', 'closet designs walk in', 'high end closet design', 'custom closet cost', 'national closet company'],
  [NLC]: ['media wall', 'built in media wall with fireplace', 'fireplace built ins', 'built in shelves living room', 'built in cabinets around fireplace', 'custom built in bookcase', 'custom entertainment center'],
};
const SITELINKS_OUT = ['Kitchen Cabinets', 'Bathroom Vanities', 'Home Office Cabinetry', 'Laundry & Mudroom'];
const SNIPPET = { header: 'Types', values: ['Media Walls', 'Built-Ins', 'Fireplace Built-Ins', 'Built-In Bookcases', 'Window Seats'] };

const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': MANAGER, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const call = async (p, payload) => { const r = await (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 6000)); return r; };
const gaql = async (query) => (await call('/googleAds:search', { query })).results || [];

const load = async (id) => ({
  groups: (await gaql(`SELECT campaign.id, ad_group.resource_name, ad_group.name, ad_group.status FROM ad_group WHERE campaign.id = ${id} AND ad_group.status != 'REMOVED'`)).map((r) => r.adGroup),
  kws: (await gaql(`SELECT campaign.id, ad_group.name, ad_group_criterion.resource_name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status FROM ad_group_criterion WHERE campaign.id = ${id} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => ({ group: r.adGroup.name, res: r.adGroupCriterion.resourceName, text: r.adGroupCriterion.keyword.text.toLowerCase(), match: r.adGroupCriterion.keyword.matchType, status: r.adGroupCriterion.status })),
  negs: (await gaql(`SELECT campaign.id, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${id} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`)).map((r) => [r.campaignCriterion.keyword.text.toLowerCase(), r.campaignCriterion.keyword.matchType]),
  assets: (await gaql(`SELECT campaign.id, campaign_asset.resource_name, asset.sitelink_asset.link_text, asset.structured_snippet_asset.values FROM campaign_asset WHERE campaign.id = ${id} AND campaign_asset.status = 'ENABLED'`)),
});
const acct = { [NCC]: await load(NCC), [NLC]: await load(NLC) };

// Google's negatives match the words as typed (no plurals), so the split is checked raw; a WANTED search is checked
// with plurals folded too, the stricter way round for each.
const raw = (s) => s.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
const fold = (s) => raw(s).map((w) => w.replace(/ies$/, 'y').replace(/(?<=[a-z]{3})s$/, ''));
const blocks = (neg, match, q, w) => {
  const n = w(neg), t = w(q);
  if (match === 'EXACT') return n.join(' ') === t.join(' ');
  if (match === 'PHRASE') return ` ${t.join(' ')} `.includes(` ${n.join(' ')} `);
  return n.every((x) => t.includes(x));
};

const ops = [], problems = [], live = {}, allNegs = {};
const stats = {};
for (const id of [NCC, NLC]) {
  const a = acct[id], s = (stats[id] = { paused: 0, added: 0, negs: 0, groups: 0 });
  const off = new Set(a.groups.filter((g) => g.status !== 'ENABLED').map((g) => g.name));
  if (id === NLC) for (const n of PAUSE_GROUPS) {
    const g = a.groups.find((x) => x.name === n);
    if (!g) { problems.push(`no ad group "${n}"`); continue; }
    if (g.status === 'ENABLED') { ops.push({ adGroupOperation: { update: { resourceName: g.resourceName, status: 'PAUSED' }, updateMask: 'status' } }); s.groups++; }
    off.add(n);
  }
  const want = new Map();
  for (const k of a.kws) {
    if (off.has(k.group) || k.status !== 'ENABLED') continue;
    if (k.match !== 'BROAD') { want.set(`${k.group}|${k.text}|${k.match}`, k); continue; }
    ops.push({ adGroupCriterionOperation: { update: { resourceName: k.res, status: 'PAUSED' }, updateMask: 'status' } }); s.paused++;
    if (!PAUSE_ONLY.includes(k.text)) want.set(`${k.group}|${k.text}|PHRASE`, { group: k.group, text: k.text, match: 'PHRASE' });
  }
  for (const [group, list] of Object.entries(ADD[id])) for (const text of list) if (!want.has(`${group}|${text}|PHRASE`)) want.set(`${group}|${text}|PHRASE`, { group, text, match: 'PHRASE' });
  for (const k of want.values()) {
    if (k.res) continue;
    if (a.kws.some((x) => x.group === k.group && x.text === k.text && x.match === k.match)) continue;
    const g = a.groups.find((x) => x.name === k.group);
    if (!g || off.has(k.group)) { problems.push(`ad group "${k.group}" is not live`); continue; }
    ops.push({ adGroupCriterionOperation: { create: { adGroup: g.resourceName, status: 'ENABLED', keyword: { text: k.text, matchType: k.match } } } }); s.added++;
  }
  live[id] = [...want.values()];
  const add = [...NEG[id].map((t) => [t, 'PHRASE']), ...NEG_EXACT[id].map((t) => [t, 'EXACT'])].filter(([t, m]) => !a.negs.some(([x, y]) => x === t && y === m));
  for (const [text, matchType] of add) ops.push({ campaignCriterionOperation: { create: { campaign: `${C}/campaigns/${id}`, negative: true, keyword: { text, matchType } } } });
  s.negs = add.length;
  allNegs[id] = [...a.negs, ...add];
  for (const q of [...live[id].map((k) => k.text), ...WANTED[id]]) for (const [t, m] of allNegs[id]) if (blocks(t, m, q, live[id].some((k) => k.text === q) ? raw : add.some(([x]) => x === t) ? fold : raw)) problems.push(`${id === NCC ? 'NCC' : 'NLC'}: negative "${t}" (${m}) blocks "${q}"`);
}
for (const [mine, other] of [[NCC, NLC], [NLC, NCC]]) for (const k of live[mine]) if (!allNegs[other].some(([t, m]) => blocks(t, m, k.text, raw))) problems.push(`split: "${k.text}" is not blocked in ${other === NCC ? 'NCC' : 'NLC'}`);

// extensions: the paused lines come off the ads that still run
for (const r of acct[NLC].assets) {
  if (SITELINKS_OUT.includes(r.asset.sitelinkAsset?.linkText) || r.asset.structuredSnippetAsset?.values?.includes('Kitchen Cabinets')) ops.push({ campaignAssetOperation: { remove: r.campaignAsset.resourceName } });
}
if (!acct[NLC].assets.some((r) => r.asset.structuredSnippetAsset?.values?.[0] === SNIPPET.values[0])) {
  ops.push({ assetOperation: { create: { resourceName: `${C}/assets/-1`, structuredSnippetAsset: SNIPPET } } }, { campaignAssetOperation: { create: { campaign: `${C}/campaigns/${NLC}`, asset: `${C}/assets/-1`, fieldType: 'STRUCTURED_SNIPPET' } } });
}
for (const r of acct[NCC].assets) if (r.asset.structuredSnippetAsset?.values?.includes('Kitchen Cabinets')) ops.push({ campaignAssetOperation: { remove: r.campaignAsset.resourceName } });

if (problems.length) { console.error('REFUSED:\n  ' + [...new Set(problems)].join('\n  ')); process.exit(1); }
for (const id of [NCC, NLC]) console.log(`${id === NCC ? 'NCC' : 'NLC'}: ${stats[id].groups} ad groups paused, ${stats[id].paused} broad keywords paused, ${stats[id].added} phrase keywords added (${live[id].length} live), ${stats[id].negs} negatives added (${allNegs[id].length})`);
if (!ops.length) { console.log('nothing to do'); process.exit(0); }
await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `applied ${ops.length} operations` : `valid, ${ops.length} operations; nothing changed (add --apply)`);
