#!/usr/bin/env node
/* The closet/cabinet split, 2026-12-04 (Michael: "do the split and set the budget to $100 per day for both"; Terry:
 * Nashville Luxury Closets & Cabinets for the cabinet searches, National Closet Company for closets, pantries and
 * garages). Run once "NLC Cabinets Search" (nashvilleluxuryclosets-site/scripts/ads-cabinets-campaign-2026-12-04.mjs)
 * is live in this account, so the cabinet searches never go dark. On "NCC Search Campaign" it:
 *   - sets the budget to $100/day;
 *   - pauses the Custom Cabinets ad group and the "custom laundry room cabinets" keyword (laundry and mudroom
 *     cabinets are NLC's now; the Garage, Laundry & Wardrobes group keeps garage and wardrobes);
 *   - adds the cabinet words as phrase negatives, so the closet, pantry and garage keywords' broad match never takes a
 *     cabinet search from NLC; refuses one that blocks an enabled NCC keyword or a wanted search, and refuses to run
 *     unless every NLC keyword is blocked here and every NCC keyword is blocked by NLC's negatives;
 *   - unlinks the "Custom Cabinets" sitelink and the "Custom Cabinets Too" callout from the campaign.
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

const NLC_CAMPAIGN_NAME = 'NLC Cabinets Search';
const NEG_ADD = ['kitchen cabinets', 'kitchen cabinet', 'kitchen cabinetry', 'kitchen island', 'bathroom vanity', 'bathroom vanities',
  'vanity', 'vanities', 'built ins', 'built in cabinets', 'built in bookcase', 'built in bookcases', 'built in desk', 'built in shelves',
  'entertainment center', 'media wall', 'custom cabinetry', 'custom cabinets', 'cabinet maker', 'cabinet makers', 'cabinetmaker',
  'mudroom', 'mud room', 'laundry room cabinets', 'laundry cabinets', 'home office', 'coffee bar cabinets', 'bar cabinets', 'wet bar',
  'fireplace', 'home library', 'cabinet installation'].map((t) => [t, 'PHRASE']);
const WANTED = ['free closet design', 'free closet consultation', 'luxury walk in closet with island', 'walk in closet island with drawers', 'closet island with drawers', 'pantry cabinet', 'pull out pantry', 'pull out pantry shelves', 'butler pantry cabinets', 'scullery pantry', 'pantry with coffee bar', 'custom pantry shelving', 'affordable pantry shelving', 'garage overhead storage racks', 'heavy duty garage cabinets', 'custom garage cabinets', 'garage storage cabinets', 'custom built wardrobes', 'custom built in wardrobe', 'closet drawers', 'custom closet cost', 'walk in closet cost', 'affordable custom closets nashville', 'luxury closets nashville', 'high end closets', 'boutique closet lighting', 'closet company near me', 'custom closets near me', 'designer closets', 'closet with glass front cabinets', 'pantry with spice pull outs', 'small closet design', 'small walk in closet', 'small pantry shelving', 'garage storage shelves'];
const CAB_GROUP = '205596925147', LAUNDRY_KW = 'custom laundry room cabinets', BUDGET = '16132125351';
const UNLINK = [['444418757996', 'SITELINK'], ['444418759292', 'CALLOUT']];
const NLC_NEG_EXTRA = ['closet', 'closets', 'pantry', 'pantries', 'garage', 'wardrobe', 'wardrobes', 'dressing room'];

const nlc = (await gaql(`SELECT campaign.id, campaign.status FROM campaign WHERE campaign.name = '${NLC_CAMPAIGN_NAME}' AND campaign.status != 'REMOVED'`))[0]?.campaign;
if (!nlc || nlc.status !== 'ENABLED') throw new Error(`"${NLC_CAMPAIGN_NAME}" is not live in this account: build it first, or the cabinet searches go dark`);
const nlcKws = (await gaql(`SELECT ad_group_criterion.keyword.text FROM ad_group_criterion WHERE campaign.id = ${nlc.id} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status = 'ENABLED'`)).map((r) => r.adGroupCriterion.keyword.text);
const nccKwRows = await gaql(`SELECT ad_group.id, ad_group_criterion.resource_name, ad_group_criterion.status, ad_group_criterion.keyword.text FROM ad_group_criterion WHERE campaign.id = ${CAMPAIGN} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`);
const kws = nccKwRows.filter((r) => r.adGroup.id !== CAB_GROUP && r.adGroupCriterion.keyword.text !== LAUNDRY_KW).map((r) => r.adGroupCriterion.keyword.text);
const laundry = nccKwRows.find((r) => r.adGroupCriterion.keyword.text === LAUNDRY_KW && r.adGroup.id !== CAB_GROUP);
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
const allNegs = [...negs.map((n) => [n.text, n.match]), ...add];
const open = nlcKws.filter((k) => !allNegs.some(([t, m]) => blocks(t, m, k)));
if (open.length) throw new Error('NLC keywords this campaign could still bid on: ' + open.join(', '));
const open2 = kws.filter((k) => !NLC_NEG_EXTRA.some((t) => blocks(t, 'PHRASE', k)));
if (open2.length) throw new Error('NCC keywords NLC could still bid on: ' + open2.join(', '));
const ops = [
  { campaignBudgetOperation: { update: { resourceName: `${C}/campaignBudgets/${BUDGET}`, amountMicros: '100000000' }, updateMask: 'amount_micros' } },
  { adGroupOperation: { update: { resourceName: `${C}/adGroups/${CAB_GROUP}`, status: 'PAUSED' }, updateMask: 'status' } },
  ...(laundry && laundry.adGroupCriterion.status === 'ENABLED' ? [{ adGroupCriterionOperation: { update: { resourceName: laundry.adGroupCriterion.resourceName, status: 'PAUSED' }, updateMask: 'status' } }] : []),
  ...add.map(([text, matchType]) => ({ campaignCriterionOperation: { create: { campaign: CAMP, negative: true, keyword: { text, matchType } } } })),
];
const linked = new Set((await gaql(`SELECT campaign.id, asset.id, campaign_asset.field_type FROM campaign_asset WHERE campaign.id = ${CAMPAIGN} AND campaign_asset.status = 'ENABLED'`)).map((r) => r.asset.id + '~' + r.campaignAsset.fieldType));
for (const [a, f] of UNLINK) if (linked.has(a + '~' + f)) ops.push({ campaignAssetOperation: { remove: `${C}/campaignAssets/${CAMPAIGN}~${a}~${f}` } });
console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length} operations, ${add.length} negatives (${NEG_ADD.length - add.length} already there), checked against ${kws.length} NCC keywords + ${WANTED.length} wanted searches: none blocked; all ${nlcKws.length} NLC keywords blocked here, all NCC keywords blocked by NLC`);

const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
console.log(APPLY ? `done: ${r.mutateOperationResponses.length} results` : 'valid');
