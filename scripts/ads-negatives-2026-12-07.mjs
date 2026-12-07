#!/usr/bin/env node
/* Search-terms review, 2026-12-07 (Michael: "Yes, block them"): negatives for "NCC Search Campaign" from the searches
 * bought 12-04 to 12-07: furniture stores and brands (furniture, pottery barn, ballard designs, room store, harbor
 * freight), room- and house-planning software (grabsketch, home by me, floorplanner, room planner, room designer,
 * space planner, design your own), other companies (prestige remodeling), and off-target products (chests of
 * drawers, floating shelves, tool grid, pilasters, inset or movable cabinets, pots and pans, storage units, Murphy
 * beds). Left alone: "national closet company" (our own name), closet and shoe organizer searches, and anything with
 * "storage cabinet" or "storage rack" (close variants would catch the garage keywords).
 * Adds only; refuses a negative that would block a keyword or a wanted search (plurals folded, as Google's close
 * variants do). Validates only unless --apply. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', CAMPAIGN = '24585713194', API = 'https://googleads.googleapis.com/v26';
const C = `customers/${CUSTOMER}`, CAMP = `${C}/campaigns/${CAMPAIGN}`;
const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': MANAGER, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const call = async (p, payload) => { const r = await (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 6000)); return r; };
const gaql = async (q) => (await call('/googleAds:search', { query: q })).results || [];

const NEG_ADD = [
  ['furniture', 'PHRASE'], ['pottery barn', 'PHRASE'], ['ballard designs', 'PHRASE'], ['room store', 'PHRASE'],
  ['harbor freight', 'PHRASE'], ['harborfreight', 'PHRASE'], ['prestige remodeling', 'PHRASE'],
  ['grabsketch', 'PHRASE'], ['home by me', 'PHRASE'], ['floorplanner', 'PHRASE'], ['room planner', 'PHRASE'],
  ['room designer', 'PHRASE'], ['space planner', 'PHRASE'], ['design your own', 'PHRASE'], ['house designs', 'PHRASE'],
  ['design house', 'EXACT'], ['interior design', 'PHRASE'], ['home interior', 'EXACT'], ['stuff for homes', 'EXACT'],
  ['at home', 'EXACT'], ['chests of drawers', 'PHRASE'], ['chest of drawers', 'PHRASE'], ['floating shelf', 'PHRASE'],
  ['floating shelves', 'PHRASE'], ['shelves for wall', 'EXACT'], ['tool grid', 'PHRASE'], ['pilaster', 'PHRASE'],
  ['inset cabinets', 'PHRASE'], ['movable', 'PHRASE'], ['cabinet accessories', 'PHRASE'], ['counter height', 'PHRASE'],
  ['seasoning cabinet', 'PHRASE'], ['pots and pans', 'PHRASE'], ['gray cabinets', 'PHRASE'], ['storage unit', 'PHRASE'],
  ['garage builder', 'PHRASE'], ['murphy bed', 'PHRASE'],
];
const WANTED = ['free closet design', 'free closet consultation', 'luxury walk in closet with island', 'walk in closet island with drawers', 'closet island with drawers', 'pantry cabinet', 'pull out pantry', 'pull out pantry shelves', 'butler pantry cabinets', 'scullery pantry', 'coffee bar cabinets', 'pantry with coffee bar', 'custom pantry shelving', 'affordable pantry shelving', 'walk in pantry', 'walk in pantry shelving', 'kitchen pantry cabinet', 'garage overhead storage racks', 'heavy duty garage cabinets', 'custom garage cabinets', 'garage storage cabinets', 'metal garage cabinets', 'garage storage systems', 'garage ceiling storage', 'slat wall garage', 'custom built wardrobes', 'wardrobe closet', 'closet drawers', 'custom closet cost', 'walk in closet cost', 'affordable custom closets nashville', 'luxury closets nashville', 'high end closets', 'boutique closet lighting', 'closet company near me', 'custom closets near me', 'designer closets', 'closet designers', 'closet design', 'custom closet design', 'closet with glass front cabinets', 'small closet design', 'small walk in closet', 'small pantry shelving', 'garage storage shelves', 'shoe storage', 'closet shelving', 'best closet organizers near me', 'closet organizers', 'modern closet', 'national closet company', 'custom dressing room', 'home closet design', 'closet design near me'];
const kws = (await gaql(`SELECT ad_group_criterion.keyword.text FROM ad_group_criterion WHERE campaign.id = ${CAMPAIGN} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => r.adGroupCriterion.keyword.text);
const negs = (await gaql(`SELECT campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${CAMPAIGN} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`)).map((r) => ({ text: r.campaignCriterion.keyword.text, match: r.campaignCriterion.keyword.matchType }));
const words = (s) => s.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean).map((w) => w.replace(/(ies)$/, 'y').replace(/(?<=[a-z]{3})s$/, ''));
const blocks = (neg, match, query) => {
  const n = words(neg), q = words(query);
  if (match === 'EXACT') return n.join(' ') === q.join(' ');
  if (match === 'PHRASE') return (' ' + q.join(' ') + ' ').includes(' ' + n.join(' ') + ' ');
  return n.every((w) => q.includes(w));
};
const have = new Set(negs.map((n) => n.text.toLowerCase() + '|' + n.match));
const add = NEG_ADD.filter(([t, m]) => !have.has(t + '|' + m));
const hits = [];
for (const q of [...kws, ...WANTED]) for (const [text, match] of add) if (blocks(text, match, q)) hits.push(`"${text}" (${match}) blocks "${q}"`);
if (hits.length) throw new Error('would block:\n  ' + hits.join('\n  '));
const ops = add.map(([text, matchType]) => ({ campaignCriterionOperation: { create: { campaign: CAMP, negative: true, keyword: { text, matchType } } } }));
console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length} negatives (${NEG_ADD.length - add.length} already there: ${NEG_ADD.filter((x) => !add.includes(x)).map(([t]) => t).join(', ') || 'none'}), checked against ${kws.length} keywords + ${WANTED.length} wanted searches: none blocked`);
if (!ops.length) { console.log('nothing to add'); process.exit(0); }
const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `done: ${r.mutateOperationResponses.length} results` : 'valid');
if (APPLY) { const after = await gaql(`SELECT campaign_criterion.keyword.text FROM campaign_criterion WHERE campaign.id = ${CAMPAIGN} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`); const t = new Set(after.map((r) => r.campaignCriterion.keyword.text.toLowerCase())); console.log(`read back: ${add.filter(([x]) => t.has(x)).length}/${add.length} present, ${after.length} campaign negatives now`); }
