#!/usr/bin/env node
/* Rebuild the paused "NCC Search Campaign" (24052252978, account 896-812-2786)
 * in the new account 122-861-0019, exactly as it stands (Michael, 2026-11-30:
 * "lets start a new ads campaign using this account 122-861-0019", then
 * "Rebuild as it stands"). The source is scripts/ads-snapshot-2026-11-30.json,
 * taken read-only from the old account by ads-snapshot-ncc-2026-11-30.mjs.
 *
 *   node scripts/ads-rebuild-1228610019.mjs status            what the account has
 *   node scripts/ads-rebuild-1228610019.mjs conversions [--apply]
 *       the three conversion actions the site and the call asset report to;
 *       prints the new AW- id and labels for js/main.js
 *   node scripts/ads-rebuild-1228610019.mjs campaign [--apply]
 *       budget, campaign (PAUSED), language, schedule, five counties, the 186
 *       negatives, four broad ad groups with their RSAs, sitelinks, callouts,
 *       the snippet, the business name, the 13 images, the logo and the call
 *       asset (615) 488-3575 counted by "Calls from ads (30s+)". One atomic mutate.
 *
 * Validates only unless given --apply. Never enables anything: the campaign is
 * created PAUSED and switched on by hand on Michael's word. Runs as
 * michael@nashvilleswebdesign.com (~/.ads-nwd-creds.json); login-customer-id is
 * the NWD manager once the account is linked under it, else the account itself.
 * No price and no phone number in any ad text (asserted).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , STEP = 'status'] = process.argv;
const APPLY = process.argv.includes('--apply');
const CUSTOMER = '1228610019', MANAGER = '1611228190', API = 'https://googleads.googleapis.com/v24';
const C = `customers/${CUSTOMER}`;
const snap = JSON.parse(fs.readFileSync(new URL('./ads-snapshot-2026-11-30.json', import.meta.url), 'utf8'));

const env = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.env'), 'utf8').split('\n').filter((l) => /^NWD_GOOGLE_ADS_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const creds = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ads-nwd-creds.json'), 'utf8'));
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: creds.client_id, client_secret: creds.client_secret, refresh_token: creds.refresh_token, grant_type: 'refresh_token' }) })).json()).access_token;
const base = { authorization: `Bearer ${tok}`, 'content-type': 'application/json' };
if (env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN) base['developer-token'] = env.NWD_GOOGLE_ADS_DEVELOPER_TOKEN;

let LOGIN = MANAGER;
const raw = async (p, payload) => (await fetch(`${API}/${C}${p}`, { method: 'POST', headers: { ...base, 'login-customer-id': LOGIN }, body: JSON.stringify(payload) })).json();
const call = async (p, payload) => { const r = await raw(p, payload); if (r.error) throw new Error(JSON.stringify(r.error, null, 1).slice(0, 6000)); return r; };
const gaql = async (query) => (await call('/googleAds:search', { query })).results || [];

// reach the account: through the manager if linked, else directly
const probe = 'SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.status FROM customer';
let r = await raw('/googleAds:search', { query: probe });
if (r.error) { LOGIN = CUSTOMER; r = await raw('/googleAds:search', { query: probe }); }
if (r.error) {
  const code = JSON.stringify(r.error).match(/"authorizationError":"(\w+)"/)?.[1] || r.error.status;
  console.error(`122-861-0019 can't be reached: ${code}${code === 'CUSTOMER_NOT_ENABLED' ? ' (finish the account setup in the Google Ads UI first)' : ''}`);
  process.exit(2);
}
const cust = r.results[0].customer;
if (cust.id !== CUSTOMER) throw new Error('wrong account ' + JSON.stringify(cust));
console.log(`account ${cust.id} "${cust.descriptiveName}" ${cust.currencyCode} ${cust.timeZone} ${cust.status}, via ${LOGIN === MANAGER ? 'the NWD manager' : 'its own login'}`);
if (cust.currencyCode !== 'USD') throw new Error('account currency is not USD; the budget and cap would be wrong');

const CONV = snap.conversions.filter((c) => c.type !== 'GOOGLE_ANALYTICS_4_CUSTOM'); // GA4 imports can't be made over the API
const existingConv = async () => Object.fromEntries((await gaql("SELECT conversion_action.resource_name, conversion_action.name, conversion_action.status, conversion_action.tag_snippets FROM conversion_action WHERE conversion_action.status != 'REMOVED'")).map((x) => [x.conversionAction.name, x.conversionAction]));
const sendTo = (ca) => { const s = (ca.tagSnippets || []).map((t) => t.eventSnippet || '').join(' ').match(/'send_to':\s*'(AW-\d+)\/([^']+)'/); return s ? { id: s[1], label: s[2] } : null; };

if (STEP === 'status') {
  const conv = await existingConv();
  console.log('conversions:', Object.values(conv).map((c) => `${c.name} [${c.status}]${sendTo(c) ? ' ' + sendTo(c).id + '/' + sendTo(c).label : ''}`).join(' | ') || 'none');
  const camps = await gaql("SELECT campaign.id, campaign.name, campaign.status FROM campaign WHERE campaign.status != 'REMOVED'");
  console.log('campaigns:', camps.map((c) => `${c.campaign.id} ${c.campaign.name} [${c.campaign.status}]`).join(' | ') || 'none');
  const subs = await gaql('SELECT recommendation_subscription.type, recommendation_subscription.status FROM recommendation_subscription').catch(() => []);
  console.log('auto-apply subscriptions:', subs.map((s) => `${s.recommendationSubscription.type} ${s.recommendationSubscription.status}`).join(' | ') || 'none');
  process.exit(0);
}

if (STEP === 'conversions') {
  const have = await existingConv();
  const ops = CONV.filter((c) => !have[c.name]).map((c) => ({
    create: {
      name: c.name, type: c.type, category: c.category, status: 'ENABLED', primaryForGoal: true,
      countingType: c.countingType, clickThroughLookbackWindowDays: c.clickThroughLookbackWindowDays,
      valueSettings: c.valueSettings, attributionModelSettings: { attributionModel: c.attributionModelSettings.attributionModel },
      ...(c.type === 'AD_CALL' ? { phoneCallDurationSeconds: c.phoneCallDurationSeconds } : {}),
    },
  }));
  console.log(`${APPLY ? 'APPLY' : 'validate only'}: create ${ops.length} conversion actions${ops.length ? ': ' + ops.map((o) => o.create.name).join(', ') : ''}`);
  if (ops.length) { await call('/conversionActions:mutate', { operations: ops, validateOnly: !APPLY }); console.log(APPLY ? 'done' : 'valid'); }
  if (APPLY || !ops.length) {
    const now = await existingConv();
    for (const n of ['Submit lead form', 'Phone call lead (website click-to-call)']) console.log(`  ${n}: ${JSON.stringify(sendTo(now[n]))}`);
  }
  process.exit(0);
}

if (STEP !== 'campaign') throw new Error('step is status | conversions | campaign');

// ---- the campaign ---------------------------------------------------------------
const NAME = snap.campaign.campaign.name;
if ((await gaql(`SELECT campaign.id FROM campaign WHERE campaign.name = '${NAME}' AND campaign.status != 'REMOVED'`)).length) throw new Error(`"${NAME}" already exists here; already applied?`);
const conv = await existingConv();
const callConv = conv['Calls from ads (30s+)'];
if (!callConv) throw new Error('run the conversions step first: "Calls from ads (30s+)" is missing');

// the rules: no price, no phone number in ad text; Google's limits
for (const g of snap.groups) for (const ad of g.ads) {
  const rsa = ad.ad.responsiveSearchAd, txt = [...rsa.headlines, ...rsa.descriptions].map((a) => a.text);
  for (const t of txt) if (/\$|\d{3}[-. )]\d{3}|\bfrom \d/i.test(t)) throw new Error(`price/phone in ${g.name}: ${t}`);
  if (rsa.headlines.some((h) => [...h.text].length > 30) || rsa.descriptions.some((d) => [...d.text].length > 90)) throw new Error('length in ' + g.name);
}

let tmp = -1;
const ops = [];
const budget = `${C}/campaignBudgets/${tmp--}`, CAMP = `${C}/campaigns/${tmp--}`;
const b = snap.campaign.campaignBudget, sc = snap.campaign.campaign;
ops.push({ campaignBudgetOperation: { create: { resourceName: budget, name: `${NAME} budget`, amountMicros: b.amountMicros, deliveryMethod: b.deliveryMethod, explicitlyShared: false } } });
ops.push({ campaignOperation: { create: {
  resourceName: CAMP, name: NAME, status: 'PAUSED', advertisingChannelType: 'SEARCH', campaignBudget: budget,
  networkSettings: sc.networkSettings, geoTargetTypeSetting: sc.geoTargetTypeSetting,
  targetSpend: { cpcBidCeilingMicros: sc.targetSpend.cpcBidCeilingMicros },
  containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
} } });

const crit = snap.criteria.map((x) => x.campaignCriterion);
for (const c of crit) {
  const k = { campaign: CAMP };
  if (c.type === 'LANGUAGE') k.language = c.language;
  else if (c.type === 'LOCATION') k.location = c.location;
  else if (c.type === 'AD_SCHEDULE') k.adSchedule = c.adSchedule;
  else if (c.type === 'KEYWORD' && c.negative) { k.negative = true; k.keyword = c.keyword; }
  else continue; // DEVICE rows carry no bid modifier: the default
  ops.push({ campaignCriterionOperation: { create: k } });
}

for (const g of snap.groups) {
  const ag = `${C}/adGroups/${tmp--}`;
  ops.push({ adGroupOperation: { create: { resourceName: ag, campaign: CAMP, name: g.name, status: 'ENABLED', type: g.type, cpcBidMicros: g.cpcBidMicros } } });
  for (const k of g.keywords) ops.push({ adGroupCriterionOperation: { create: { adGroup: ag, status: 'ENABLED', ...(k.negative ? { negative: true } : {}), keyword: { text: k.keyword.text, matchType: k.keyword.matchType } } } });
  for (const ad of g.ads) {
    const rsa = ad.ad.responsiveSearchAd;
    const piece = (a) => ({ text: a.text, ...(a.pinnedField ? { pinnedField: a.pinnedField } : {}) });
    ops.push({ adGroupAdOperation: { create: { adGroup: ag, status: 'ENABLED', ad: { finalUrls: ad.ad.finalUrls, responsiveSearchAd: { headlines: rsa.headlines.map(piece), descriptions: rsa.descriptions.map(piece), path1: rsa.path1, path2: rsa.path2 } } } } });
  }
}

const imageData = async (url) => Buffer.from(await (await fetch(url)).arrayBuffer()).toString('base64');
const newAsset = async (a) => {
  const rn = `${C}/assets/${tmp--}`, x = { resourceName: rn };
  if (a.type === 'SITELINK') Object.assign(x, { finalUrls: a.finalUrls, sitelinkAsset: a.sitelinkAsset });
  else if (a.type === 'CALLOUT') x.calloutAsset = a.calloutAsset;
  else if (a.type === 'STRUCTURED_SNIPPET') x.structuredSnippetAsset = a.structuredSnippetAsset;
  else if (a.type === 'TEXT') x.textAsset = a.textAsset;
  else if (a.type === 'IMAGE') Object.assign(x, { name: `${a.name || 'image'} (from 896-812-2786 #${a.id})`, imageAsset: { data: await imageData(a.imageAsset.fullSize.url) } });
  else if (a.type === 'CALL') x.callAsset = { countryCode: a.callAsset.countryCode, phoneNumber: a.callAsset.phoneNumber, callConversionReportingState: 'USE_RESOURCE_LEVEL_CALL_CONVERSION_ACTION', callConversionAction: callConv.resourceName };
  else throw new Error('asset type not handled: ' + a.type);
  ops.push({ assetOperation: { create: x } });
  return rn;
};
const counts = {};
for (const r of snap.campaignAssets) {
  const rn = await newAsset(r.asset);
  ops.push({ campaignAssetOperation: { create: { campaign: CAMP, asset: rn, fieldType: r.campaignAsset.fieldType } } });
  counts[r.campaignAsset.fieldType] = (counts[r.campaignAsset.fieldType] || 0) + 1;
}
const haveCust = new Set((await gaql("SELECT customer_asset.field_type FROM customer_asset WHERE customer_asset.status = 'ENABLED'")).map((x) => x.customerAsset.fieldType));
for (const r of snap.customerAssets) {
  if (haveCust.has(r.customerAsset.fieldType)) { console.log(`  account already has a ${r.customerAsset.fieldType} asset; left as is`); continue; }
  const rn = await newAsset(r.asset);
  ops.push({ customerAssetOperation: { create: { asset: rn, fieldType: r.customerAsset.fieldType } } });
  counts['account ' + r.customerAsset.fieldType] = 1;
}

const kw = snap.groups.reduce((n, g) => n + g.keywords.length, 0);
console.log(`${APPLY ? 'APPLY' : 'validate only'}: ${ops.length} operations`);
console.log(`  "${NAME}" PAUSED, $${b.amountMicros / 1e6}/day, Maximize Clicks capped at $${sc.targetSpend.cpcBidCeilingMicros / 1e6}, Search only`);
console.log(`  ${crit.filter((c) => c.type === 'LOCATION').length} counties, ${crit.filter((c) => c.type === 'AD_SCHEDULE').length} schedule days, ${crit.filter((c) => c.type === 'KEYWORD').length} negatives`);
console.log(`  ${snap.groups.length} ad groups (${snap.groups.map((g) => g.name).join(', ')}), ${kw} keywords, ${snap.groups.reduce((n, g) => n + g.ads.length, 0)} RSAs`);
console.log('  assets', JSON.stringify(counts));
const res = await call('/googleAds:mutate', { mutateOperations: ops, validateOnly: !APPLY });
if (!APPLY) { console.log('valid'); process.exit(0); }
const campRes = res.mutateOperationResponses.find((x) => x.campaignResult)?.campaignResult.resourceName;
console.log(`done: ${res.mutateOperationResponses.length} results; campaign ${campRes}`);
