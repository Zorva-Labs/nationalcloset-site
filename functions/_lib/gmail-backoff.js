// Gmail rate-limit backoff, per impersonated mailbox.
//
// When Google refuses a mailbox with "User-rate limit exceeded. Retry after
// <time>", every further call before that time is refused too and pushes the
// time out again (2026-12-03: the 3-minute sync kept hello@ locked out from
// 05:42 UTC on, and every customer email and staff brief that day failed).
// So the first refusal records the time Google gave, and every Gmail call for
// that mailbox (send or sync) is skipped until it passes, letting the block
// lift.
//
// Stored in email_sync_state under mailbox = "backoff:<user>": uid_next is the
// retry time in ms, last_result the message Google sent.

const key = (user) => `backoff:${String(user || "").toLowerCase()}`;
const MARGIN_MS = 30 * 1000;
const DEFAULT_MS = 15 * 60 * 1000;

// Is this a Gmail rate-limit refusal? (429, or 403 with a rate-limit reason)
export function isGmailRateLimit(status, json) {
  const msg = String(json?.error?.message || "");
  const reasons = (json?.error?.errors || []).map((e) => String(e?.reason || ""));
  return status === 429 || /rate ?limit/i.test(msg) || reasons.some((r) => /rateLimitExceeded/i.test(r));
}

// The ms timestamp until which `user` should not be called, or 0.
export async function gmailBlockedUntil(env, user) {
  const db = env && env.DB;
  if (!db) return 0;
  const row = await db.prepare(`SELECT uid_next FROM email_sync_state WHERE mailbox=?1`)
    .bind(key(user)).first().catch(() => null);
  const until = Number(row?.uid_next || 0);
  return until > Date.now() ? until : 0;
}

// Record a refusal: the time from "Retry after <ISO>", else 15 minutes from now.
export async function noteGmailRateLimit(env, user, message) {
  const db = env && env.DB;
  if (!db) return 0;
  const m = String(message || "").match(/Retry after (\S+)/i);
  const parsed = m ? Date.parse(m[1].replace(/\.$/, "")) : NaN;
  const until = (Number.isFinite(parsed) ? parsed : Date.now() + DEFAULT_MS) + MARGIN_MS;
  await db.prepare(
    `INSERT INTO email_sync_state (mailbox, uid_validity, uid_next, last_run_at, last_result)
     VALUES (?1, 0, ?2, datetime('now'), ?3)
     ON CONFLICT(mailbox) DO UPDATE SET uid_next=excluded.uid_next, last_run_at=excluded.last_run_at, last_result=excluded.last_result`
  ).bind(key(user), until, String(message || "rate_limited").slice(0, 240)).run().catch(() => {});
  console.error(`[gmail] ${user} rate-limited; no Gmail calls for it until ${new Date(until).toISOString()}`);
  return until;
}

export function coolingDownError(user, until) {
  return `Gmail is cooling down for ${user} until ${new Date(until).toISOString()} (rate limit); not sent`;
}
