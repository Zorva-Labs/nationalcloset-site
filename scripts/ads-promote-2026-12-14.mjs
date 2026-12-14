#!/usr/bin/env node
/* The 2026-12-14 Ads report's Plan, items 4 and 6 (Michael: "fix all"):
 *   - the three searches that converted through a broad keyword become keywords of their own, beside the broad ones:
 *     "ceiling storage rack" (phrase) → Garage, Laundry & Wardrobes; "best pantry storage" (phrase) → Pantries;
 *     "design a space" (exact, not phrase: as a phrase it would also buy "design a space for gaming" and the like)
 *     → Affordable Closets;
 *   - the Garage ad gets "Ceiling Storage Racks" as a headline, in place of "Garage Storage Installation" (it repeats
 *     "Custom Garage Storage" and "Installed by Our Own Team"); the garage page says overhead racks run "up along the
 *     ceiling", so the line is a claim the site makes;
 *   - the split holds: each new NCC keyword must be blocked in "NLC Cabinets Search", so the missing ones are added
 *     there as negatives ("storage rack" phrase, "design a space" exact), and none of them may block an NLC keyword.
 * Refuses a keyword that an NCC negative would block. Validates only unless --apply. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', NCC = '24585713194', NLC = '24596025074', API = 'https://googleads.googleapis.com/v26';
const C = `customers/${CUSTOMER}`;
const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': MANAGER, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const call = async (p, payload) => { const r = await (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 6000)); return r; };
const gaql = async (q) => (await call('/googleAds:search', { query: q })).results || [];

const name = (await gaql('SELECT customer.descriptive_name FROM customer'))[0].customer.descriptiveName;
if (name !== 'National Closet Company') throw new Error(`wrong account: ${name}`);

const ADD = [
  { text: 'ceiling storage rack', match: 'PHRASE', group: 'Garage, Laundry & Wardrobes' },
  { text: 'best pantry storage', match: 'PHRASE', group: 'Pantries' },
  { text: 'design a space', match: 'EXACT', group: 'Affordable Closets' },
];
const NLC_NEG = [['storage rack', 'PHRASE'], ['design a space', 'EXACT']];
const HEADLINE = { group: 'Garage, Laundry & Wardrobes', out: 'Garage Storage Installation', in: 'Ceiling Storage Racks' };

const words = (s) => s.toLowerCase().replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean).map((w) => w.replace(/(ies)$/, 'y').replace(/(?<=[a-z]{3})s$/, ''));
const blocks = (neg, match, query) => {
  const n = words(neg), q = words(query);
  if (match === 'EXACT') return n.join(' ') === q.join(' ');
  if (match === 'PHRASE') return (' ' + q.join(' ') + ' ').includes(' ' + n.join(' ') + ' ');
  return n.every((w) => q.includes(w));
};
const negsOf = async (id) => [
  ...(await gaql(`SELECT campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${id} AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.negative = TRUE`)).map((r) => [r.campaignCriterion.keyword.text, r.campaignCriterion.keyword.matchType]),
  ...(await gaql(`SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE campaign.id = ${id} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = TRUE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => [r.adGroupCriterion.keyword.text, r.adGroupCriterion.keyword.matchType]),
];
const kwsOf = async (id) => (await gaql(`SELECT ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE campaign.id = ${id} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)).map((r) => ({ group: r.adGroup.name, text: r.adGroupCriterion.keyword.text, match: r.adGroupCriterion.keyword.matchType }));

const groups = Object.fromEntries((await gaql(`SELECT ad_group.name, ad_group.resource_name, ad_group.status FROM ad_group WHERE campaign.id = ${NCC} AND ad_group.status != 'REMOVED'`)).map((r) => [r.adGroup.name, r.adGroup]));
const [nccNegs, nlcNegs, nccKws, nlcKws] = await Promise.all([negsOf(NCC), negsOf(NLC), kwsOf(NCC), kwsOf(NLC)]);

const problems = [];
const ops = [];
for (const k of ADD) {
  const g = groups[k.group];
  if (!g || g.status !== 'ENABLED') { problems.push(`ad group "${k.group}" is not enabled`); continue; }
  for (const [t, m] of nccNegs) if (blocks(t, m, k.text)) problems.push(`NCC negative "${t}" (${m}) blocks "${k.text}"`);
  if (nccKws.some((x) => x.group === k.group && x.text.toLowerCase() === k.text && x.match === k.match)) { console.log(`already there: "${k.text}" (${k.match})`); continue; }
  ops.push({ adGroupCriterionOperation: { create: { adGroup: g.resourceName, status: 'ENABLED', keyword: { text: k.text, matchType: k.match } } } });
}
const nlcAdd = NLC_NEG.filter(([t, m]) => !nlcNegs.some(([x, y]) => x.toLowerCase() === t && y === m));
for (const [t, m] of nlcAdd) for (const k of nlcKws) if (blocks(t, m, k.text)) problems.push(`new NLC negative "${t}" would block NLC keyword "${k.text}"`);
const nlcAll = [...nlcNegs, ...NLC_NEG];
for (const k of ADD) if (!nlcAll.some(([t, m]) => blocks(t, m, k.text))) problems.push(`"${k.text}" would still be open to NLC`);
for (const [text, matchType] of nlcAdd) ops.push({ campaignCriterionOperation: { create: { campaign: `${C}/campaigns/${NLC}`, negative: true, keyword: { text, matchType } } } });
if (problems.length) throw new Error('refused:\n  ' + problems.join('\n  '));

const ad = (await gaql(`SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines FROM ad_group_ad WHERE ad_group.resource_name = '${groups[HEADLINE.group].resourceName}' AND ad_group_ad.status = 'ENABLED'`))[0].adGroupAd.ad;
const H = ad.responsiveSearchAd.headlines;
let adOp = null;
if (H.some((h) => h.text === HEADLINE.in)) console.log(`headline already there: "${HEADLINE.in}"`);
else {
  const i = H.findIndex((h) => h.text === HEADLINE.out);
  if (i < 0) throw new Error(`headline "${HEADLINE.out}" not found in ad ${ad.id}`);
  if (HEADLINE.in.length > 30) throw new Error('headline over 30 characters');
  const next = H.map((h, j) => ({ text: j === i ? HEADLINE.in : h.text, ...(h.pinnedField ? { pinnedField: h.pinnedField } : {}) }));
  adOp = { update: { resourceName: `${C}/ads/${ad.id}`, responsiveSearchAd: { headlines: next } }, updateMask: 'responsive_search_ad.headlines' };
}

console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length - nlcAdd.length} NCC keywords, ${nlcAdd.length} NLC negatives, ${adOp ? 1 : 0} headline swap; checked against ${nccNegs.length} NCC and ${nlcNegs.length} NLC negatives, ${nlcKws.length} NLC keywords`);
if (ops.length) { const r = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY }); console.log(APPLY ? `criteria done: ${r.mutateOperationResponses.length}` : 'criteria valid'); }
if (adOp) { await call('/ads:mutate', { validateOnly: !APPLY, operations: [adOp] }); console.log(APPLY ? 'headline swapped' : 'headline valid'); }
if (APPLY) {
  const after = await kwsOf(NCC);
  console.log('read back:', ADD.map((k) => `${k.text} ${after.some((x) => x.group === k.group && x.text.toLowerCase() === k.text && x.match === k.match) ? 'ok' : 'MISSING'}`).join(', '));
  const h2 = (await gaql(`SELECT ad_group_ad.ad.responsive_search_ad.headlines FROM ad_group_ad WHERE ad_group_ad.ad.id = ${ad.id}`))[0].adGroupAd.ad.responsiveSearchAd.headlines.map((h) => h.text);
  console.log('garage headline:', h2.includes(HEADLINE.in) ? 'ok' : 'MISSING');
}
