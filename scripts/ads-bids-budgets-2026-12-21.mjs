#!/usr/bin/env node
/* 2026-12-21 (Michael: "set them to auto for cost per click instead of the $14 limit … Shift the budget to $130 a day
 * for closets and $70 a day for cabinets"):
 *   - both live campaigns stay on Maximize Clicks and lose the $14 CPC ceiling, so Google sets every bid;
 *   - NCC Search Campaign (closets, pantries, garage) $100 → $130/day; NLC Cabinets Search $100 → $70/day.
 * Later the same day (Michael: "Move it now"), once NLC was down to media walls: NCC $170/day, NLC $30/day.
 * ads-guard.mjs holds the bidding the same way daily. Validates only unless --apply; reads the settings back. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', API = 'https://googleads.googleapis.com/v26';
const C = `customers/${CUSTOMER}`;
const WANT = [
  { id: '24585713194', name: 'NCC Search Campaign', budget: '16132125351', micros: '170000000' },
  { id: '24596025074', name: 'NLC Cabinets Search', budget: '16142774105', micros: '30000000' },
];
const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const headers = { authorization: `Bearer ${tok}`, 'login-customer-id': MANAGER, 'content-type': 'application/json', ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) };
const call = async (p, payload) => { const r = await (await fetch(`${API}/${C}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 4000)); return r; };
const read = async () => (await call('/googleAds:search', { query: `SELECT campaign.id, campaign.name, campaign.status, campaign.bidding_strategy_type, campaign.target_spend.cpc_bid_ceiling_micros, campaign_budget.id, campaign_budget.amount_micros, campaign_budget.explicitly_shared FROM campaign WHERE campaign.id IN (${WANT.map((w) => w.id).join(',')})` })).results || [];
const show = (rows) => rows.forEach((r) => { const cap = r.campaign.targetSpend?.cpcBidCeilingMicros; console.log(`  ${r.campaign.name}: ${r.campaign.status}, ${r.campaign.biddingStrategyType}, ceiling ${cap ? '$' + cap / 1e6 : 'none'}, $${r.campaignBudget.amountMicros / 1e6}/day`); });

const before = await read();
console.log('before'); show(before);
for (const w of WANT) {
  const r = before.find((x) => x.campaign.id === w.id);
  if (!r || r.campaign.name !== w.name || r.campaignBudget.id !== w.budget || r.campaignBudget.explicitlyShared || r.campaign.biddingStrategyType !== 'TARGET_SPEND') throw new Error(`${w.name} is not as expected; nothing changed`);
}
// A masked field left out of the update is cleared: that is what takes the ceiling off.
const mutateOperations = WANT.flatMap((w) => [
  { campaignOperation: { update: { resourceName: `${C}/campaigns/${w.id}`, targetSpend: {} }, updateMask: 'target_spend.cpc_bid_ceiling_micros' } },
  { campaignBudgetOperation: { update: { resourceName: `${C}/campaignBudgets/${w.budget}`, amountMicros: w.micros }, updateMask: 'amount_micros' } },
]);
await call('/googleAds:mutate', { mutateOperations, validateOnly: !APPLY });
if (!APPLY) { console.log('valid; nothing changed (add --apply)'); process.exit(0); }
console.log('after'); show(await read());
