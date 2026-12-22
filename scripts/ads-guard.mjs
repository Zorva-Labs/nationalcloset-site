#!/usr/bin/env node
/* Daily watchdog for the NCC Search campaigns (runs from
 * ~/bin/ncc-ads-conversions.sh). On 2026-09-11 Google's "Recommendations
 * Auto-Apply" silently removed the $14 CPC ceiling and put the campaign back on
 * Maximize Conversions; average CPC had been $27 under that strategy and $10
 * under Maximize Clicks with the cap. This script re-asserts the settings the
 * owner approved and reports anything that drifted, in each account:
 *
 *   - bidding: NCC new campaign MAXIMIZE_CONVERSIONS with no target CPA since
 *     2026-12-22 (Michael approved the saved-lead optimization test); NLC
 *     TARGET_SPEND without a CPC ceiling; the old account keeps its $14.00
 *   - the MAXIMIZE_CONVERSIONS_OPT_IN auto-apply subscription stays PAUSED
 *   - the campaign stays on Search only (no partners, no Display)
 *   - (old account) the original "Ad group 1" (205288786704) stays PAUSED
 *
 * Since 2026-11-30 the live campaign is 24585713194 in 122-861-0019 (under the
 * NWD manager, ~/.ads-nwd-creds.json); 24052252978 in 896-812-2786 stays
 * paused. The guard never changes a campaign's status: if both campaigns are
 * ENABLED at once it only warns, because they bid on the same terms.
 *
 * Everything is idempotent; a clean run prints one line per check.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const env = process.env;
const CAP_MICROS = { nlc: null, old: '14000000' }; // null = no ceiling, Google sets every bid
const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const token = async (id, secret, refresh) => (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' }) })).json()).access_token;

const nwd = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const ACCOUNTS = [
  { label: 'new', customer: '1228610019', login: '1611228190', campaign: '24585713194', api: 'https://googleads.googleapis.com/v26',
    auth: async () => ({ authorization: `Bearer ${await token(nwd.client_id, nwd.client_secret, nwd.refresh_token)}`, ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) }) },
  // Nashville Luxury Closets & Cabinets' cabinet campaign, in the same account since 2026-12-04 (the split: NLC takes
  // the cabinet searches, NCC closets, pantries and garages). Found by name, so it needs no id here.
  { label: 'nlc', customer: '1228610019', login: '1611228190', campaignName: 'NLC Cabinets Search', api: 'https://googleads.googleapis.com/v26',
    auth: async () => ({ authorization: `Bearer ${await token(nwd.client_id, nwd.client_secret, nwd.refresh_token)}`, ...(env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN ? { 'developer-token': env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN } : {}) }) },
  { label: 'old', customer: '8968122786', login: '8968122786', campaign: '24052252978', oldAdGroup: '205288786704', api: 'https://googleads.googleapis.com/v25',
    auth: async () => ({ authorization: `Bearer ${await token(env.GOOGLE_ADS_CLIENT_ID, env.GOOGLE_ADS_CLIENT_SECRET, env.GOOGLE_ADS_REFRESH_TOKEN)}`, 'developer-token': env.GOOGLE_ADS_DEVELOPER_TOKEN }) },
];

async function guard(a) {
  const log = (m) => console.log(`${stamp()} guard[${a.label} ${a.customer}]: ${m}`);
  const headers = { ...(await a.auth()), 'login-customer-id': a.login, 'content-type': 'application/json' };
  const post = async (p, payload) => { const r = await (await fetch(`${a.api}/customers/${a.customer}${p}`, { method: 'POST', headers, body: JSON.stringify(payload) })).json(); if (r.error) throw new Error(p + ' → ' + JSON.stringify(r.error).slice(0, 500)); return r; };
  const gaql = async (q) => (await post('/googleAds:search', { query: q })).results || [];

  const cust = (await gaql('SELECT customer.id, customer.descriptive_name FROM customer'))[0].customer;
  if (cust.id !== a.customer || !/National Closet/.test(cust.descriptiveName)) throw new Error('guard: wrong account ' + cust.descriptiveName);

  let fixed = 0;
  if (a.campaignName) {
    const found = (await gaql(`SELECT campaign.id FROM campaign WHERE campaign.name = '${a.campaignName}' AND campaign.status != 'REMOVED'`))[0];
    if (!found) { log(`no campaign "${a.campaignName}"`); return 'ABSENT'; }
    a.campaign = found.campaign.id;
  }
  const res = `customers/${a.customer}/campaigns/${a.campaign}`;
  // 1) bidding strategy + cap, networks
  const c = (await gaql(`SELECT campaign.bidding_strategy_type, campaign.target_spend.cpc_bid_ceiling_micros, campaign.maximize_conversions.target_cpa_micros, campaign.network_settings.target_search_network, campaign.network_settings.target_content_network, campaign.status FROM campaign WHERE campaign.id = ${a.campaign}`))[0].campaign;
  log(`campaign ${a.campaign} is ${c.status}`);
  if (a.label === 'new') {
    const target = c.maximizeConversions?.targetCpaMicros || null;
    if (c.biddingStrategyType === 'MAXIMIZE_CONVERSIONS' && !target) log('bidding ok (Maximize Conversions, no target CPA)');
    else {
      log(`bidding DRIFTED to ${c.biddingStrategyType} target CPA=${target || 'none'} — restoring approved Maximize Conversions test`);
      await post('/campaigns:mutate', { operations: [{ update: { resourceName: res, maximizeConversions: {} }, updateMask: 'maximize_conversions.target_cpa_micros' }] });
      fixed++;
    }
  } else {
    const cap = CAP_MICROS[a.label];
    if (c.biddingStrategyType === 'TARGET_SPEND' && (c.targetSpend?.cpcBidCeilingMicros || null) === cap) log(`bidding ok (Maximize Clicks, ${cap ? `$${cap / 1e6} cap` : 'no cap'})`);
    else {
      log(`bidding DRIFTED to ${c.biddingStrategyType} cap=${c.targetSpend?.cpcBidCeilingMicros || 'none'} — restoring`);
      await post('/campaigns:mutate', { operations: [{ update: { resourceName: res, targetSpend: cap ? { cpcBidCeilingMicros: cap } : {} }, updateMask: 'target_spend.cpc_bid_ceiling_micros' }] });
      fixed++;
    }
  }
  if (c.networkSettings?.targetSearchNetwork || c.networkSettings?.targetContentNetwork) {
    log(`network DRIFTED (partners=${c.networkSettings.targetSearchNetwork} display=${c.networkSettings.targetContentNetwork}) — restoring Search only`);
    await post('/campaigns:mutate', { operations: [{ update: { resourceName: res, networkSettings: { targetSearchNetwork: false, targetContentNetwork: false } }, updateMask: 'network_settings.target_search_network,network_settings.target_content_network' }] });
    fixed++;
  } else log('network ok (Search only)');

  // 2) auto-apply subscriptions
  const subs = await gaql('SELECT recommendation_subscription.type, recommendation_subscription.status FROM recommendation_subscription');
  const mc = subs.find((s) => s.recommendationSubscription.type === 'MAXIMIZE_CONVERSIONS_OPT_IN');
  if (mc && mc.recommendationSubscription.status === 'ENABLED') {
    log('MAXIMIZE_CONVERSIONS_OPT_IN auto-apply is ENABLED again — pausing');
    await post('/recommendationSubscriptions:mutateRecommendationSubscription', { operations: [{ update: { resourceName: `customers/${a.customer}/recommendationSubscriptions/MAXIMIZE_CONVERSIONS_OPT_IN`, status: 'PAUSED' }, updateMask: 'status' }] });
    fixed++;
  } else log(`auto-apply Maximize Conversions ${mc ? mc.recommendationSubscription.status : 'absent'}`);
  const others = subs.filter((s) => s.recommendationSubscription.status === 'ENABLED').map((s) => s.recommendationSubscription.type);
  if (others.length) log(`NOTE ${others.length} other auto-apply subscription(s) still enabled (${others.join(', ')}) — turn off in Recommendations → Auto-apply`);

  // 3) old ad group (old account only)
  if (a.oldAdGroup) {
    const ag = (await gaql(`SELECT ad_group.status FROM ad_group WHERE ad_group.id = ${a.oldAdGroup}`))[0]?.adGroup;
    if (ag && ag.status === 'ENABLED') {
      log('old "Ad group 1" re-enabled — pausing');
      await post('/adGroups:mutate', { operations: [{ update: { resourceName: `customers/${a.customer}/adGroups/${a.oldAdGroup}`, status: 'PAUSED' }, updateMask: 'status' }] });
      fixed++;
    } else log(`old ad group ${ag?.status || 'gone'}`);
  }

  // 4) anything Google's automation changed in the last day, for the log
  const since = new Date(Date.now() - 26 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const until = new Date().toISOString().slice(0, 19).replace('T', ' ');
  try {
    const auto = await gaql(`SELECT change_event.change_date_time, change_event.change_resource_type, change_event.changed_fields FROM change_event WHERE change_event.change_date_time >= '${since}' AND change_event.change_date_time <= '${until}' AND change_event.client_type = 'GOOGLE_ADS_RECOMMENDATIONS_SUBSCRIPTION' LIMIT 20`);
    for (const r of auto) log(`auto-apply changed ${r.changeEvent.changeResourceType} (${r.changeEvent.changedFields}) at ${r.changeEvent.changeDateTime}`);
  } catch (e) { /* change_event is best-effort */ }
  log(`done, ${fixed} setting(s) restored`);
  return c.status;
}

const status = {};
let failed = 0;
for (const a of ACCOUNTS) {
  try { status[a.label] = await guard(a); } catch (e) { failed++; console.log(`${stamp()} guard[${a.label} ${a.customer}]: ERROR ${e.message}`); }
}
if (status.new === 'ENABLED' && status.old === 'ENABLED') console.log(`${stamp()} guard: WARNING both campaigns are ENABLED and bid on the same terms — pause 24052252978 in 896-812-2786`);
if (failed) process.exitCode = 1;
