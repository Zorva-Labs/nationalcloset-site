#!/usr/bin/env node
/* Search-terms review, 2026-12-03: negatives for what the Custom Cabinets group bought on 12-02/12-03 (66% of the spend
 * since go-live): Spanish searches, countertops and islands, cabinet hardware, other makers and stores, research and
 * DIY phrasing, retrofit pull-out inserts, furniture; plus a few pantry and wardrobe retail searches. Adds only; refuses
 * a negative that would block a keyword or a wanted search. Validates only unless --apply. */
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

const NEG_ADD = [
  ['gabinetes', 'PHRASE'], ['cocina', 'PHRASE'], ['islas', 'PHRASE'], ['diseño', 'PHRASE'], ['countertops', 'PHRASE'],
  ['countertop', 'PHRASE'], ['onyx', 'PHRASE'], ['quartzite', 'PHRASE'], ['quartz', 'PHRASE'], ['formica', 'PHRASE'],
  ['butcher block', 'PHRASE'], ['hardware', 'PHRASE'], ['knobs', 'PHRASE'], ['handles', 'PHRASE'], ['pulls', 'PHRASE'],
  ['drawer slides', 'PHRASE'], ['sliding rails', 'PHRASE'], ['kraftmaid', 'PHRASE'], ['thermofoil', 'PHRASE'], ['masterbrand', 'PHRASE'],
  ['cabinets to go', 'PHRASE'], ['cabinotch', 'PHRASE'], ['tucks', 'PHRASE'], ['walnut ridge', 'PHRASE'], ['knox rail', 'PHRASE'],
  ['gracie oaks', 'PHRASE'], ['ashley', 'PHRASE'], ['sprintz', 'PHRASE'], ['homestyler', 'PHRASE'], ['at home store', 'PHRASE'],
  ['lighting store', 'PHRASE'], ['craigslist', 'PHRASE'], ['what color', 'PHRASE'], ['type of', 'PHRASE'], ['lipped', 'PHRASE'],
  ['overlay', 'PHRASE'], ['face frame', 'PHRASE'], ['building guide', 'PHRASE'], ['build', 'PHRASE'], ['spacing', 'PHRASE'],
  ['alternative to', 'PHRASE'], ['refacing', 'PHRASE'], ['restoration', 'PHRASE'], ['fully assembled', 'PHRASE'], ['base cabinet', 'PHRASE'],
  ['base cabinets', 'PHRASE'], ['2026', 'PHRASE'], ['decorations', 'PHRASE'], ['decor', 'PHRASE'], ['baker rack', 'PHRASE'],
  ["baker's rack", 'PHRASE'], ['bakers rack', 'PHRASE'], ['chest of drawers', 'PHRASE'], ['small chest', 'PHRASE'], ['bedroom sets', 'PHRASE'],
  ['morristown', 'PHRASE'], ['buy', 'PHRASE'], ['rbms5lbw40zd', 'PHRASE'], ['bathroom counter', 'EXACT'], ['kitchen island', 'EXACT'],
  ['kitchen island counter height', 'EXACT'], ['floating kitchen island', 'EXACT'], ['24 x 24 kitchen island', 'EXACT'], ['furniture design', 'EXACT'], ['box cabinets for kitchen', 'EXACT'],
  ['2ft cabinet', 'EXACT'], ['a1 kitchen cabinets', 'EXACT'], ['cabinet covering material', 'EXACT'], ['sorting through lifetime clutter', 'EXACT'], ['pull out drawers for cabinets', 'EXACT'],
  ['pull out drawers', 'EXACT'], ['pull out cabinet drawers', 'EXACT'], ['cabinet pull out shelves', 'EXACT'], ['cabinets organizer pull out', 'EXACT'], ['pot and pan organizer for cabinet', 'EXACT'],
  ['risers for spices', 'EXACT'], ['kitchen', 'EXACT'], ['home', 'EXACT'], ['shelves', 'EXACT'], ['cabinet hardware pulls and knobs', 'EXACT'],
  ['gray cabinets what color walls', 'EXACT'], ['type of kitchen cabinet', 'EXACT'],
];
const WANTED = ['free closet design', 'free closet consultation', 'luxury walk in closet with island', 'walk in closet island with drawers', 'closet island with drawers', 'kitchen island cabinets', 'custom kitchen island', 'custom kitchen island cabinets', 'kitchen cabinets', 'custom kitchen cabinets', 'bathroom vanity', 'custom bathroom vanity', 'bathroom vanities nashville', 'custom built in shelves', 'built in cabinets', 'custom built ins', 'custom entertainment center', 'custom cabinet maker', 'cabinet makers nashville', 'cabinet shops near me', 'custom cabinets near me', 'custom cabinets hendersonville tn', 'pantry cabinet', 'pull out pantry', 'pull out pantry shelves', 'butler pantry cabinets', 'scullery pantry', 'coffee bar cabinets', 'pantry with coffee bar', 'custom pantry shelving', 'affordable pantry shelving', 'garage overhead storage racks', 'heavy duty garage cabinets', 'custom garage cabinets', 'custom built wardrobes', 'custom laundry room cabinets', 'custom mudroom cabinets', 'closet drawers', 'custom closet cost', 'walk in closet cost', 'affordable custom closets nashville', 'luxury closets nashville', 'high end closets', 'boutique closet lighting', 'closet company near me', 'custom closets near me', 'designer closets', 'closet with glass front cabinets', 'home office built ins', 'custom home office cabinets'];
const kws = (await gaql(`SELECT ad_group_criterion.keyword.text FROM ad_group_criterion WHERE campaign.id = ${CAMPAIGN} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => r.adGroupCriterion.keyword.text);
const negs = (await gaql(`SELECT campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${CAMPAIGN} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`)).map((r) => ({ text: r.campaignCriterion.keyword.text, match: r.campaignCriterion.keyword.matchType }));
const words = (s) => s.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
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
console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length} negatives (${NEG_ADD.length - add.length} already there), checked against ${kws.length} keywords + ${WANTED.length} wanted searches: none blocked`);
if (!ops.length) { console.log('nothing to add'); process.exit(0); }
const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `done: ${r.mutateOperationResponses.length} results` : 'valid');
