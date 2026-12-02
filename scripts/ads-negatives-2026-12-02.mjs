#!/usr/bin/env node
/* Search-terms review, 2026-12-02: negatives for the first terms the new campaign 24585713194 (122-861-0019)
 * matched: other cabinet makers by name, steel and hoosier cabinets, pull-down hardware, retrofit pull-out shelf
 * inserts and two nonsense terms. Adds only; refuses a negative that would block a keyword or a wanted search.
 * Validates only unless --apply. */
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
  ['walzcraft', 'PHRASE'], ['kabinart', 'PHRASE'], ['procraft', 'PHRASE'], ['woodstone', 'PHRASE'], ['kino', 'PHRASE'],
  ['hoosier', 'PHRASE'], ['steel', 'PHRASE'], ['zeukmxoo', 'PHRASE'], ['geitin', 'PHRASE'], ['pull down', 'PHRASE'],
  ['cabinets empire', 'EXACT'], ['cabinets by design', 'EXACT'], ['old country cabinets', 'EXACT'], ['cabinet styles', 'EXACT'],
  ['sliding shelf for cabinet', 'EXACT'], ['base cabinet pull out shelf', 'EXACT'], ['base cabinet pullout shelves', 'EXACT'],
  ['in cabinet sliding shelves', 'EXACT'], ['pull out cabinet shelves', 'EXACT'], ['spice shelves for cabinets', 'EXACT'], ['kitchen organizers', 'EXACT'],
];
const WANTED = ['free closet design', 'free in home closet design', 'free closet consultation', 'luxury walk in closet with island', 'kitchen island cabinets', 'custom kitchen island', 'closet island with drawers', 'garage overhead storage racks', 'heavy duty garage cabinets', 'scullery pantry', 'coffee bar cabinets', 'stained kitchen cabinets', 'affordable custom closets nashville', 'luxury closets nashville', 'high end closets', 'boutique closet lighting', 'custom closet cost', 'walk in closet cost', 'custom cabinets near me', 'built in cabinets', 'butler pantry cabinets', 'custom laundry room cabinets', 'custom mudroom cabinets', 'designer closets', 'closet company near me', 'custom closets near me', 'closet with glass front cabinets'];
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
const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `done: ${r.mutateOperationResponses.length} results` : 'valid');
