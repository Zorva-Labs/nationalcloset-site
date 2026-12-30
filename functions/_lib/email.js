// Transactional mail transport — Gmail API (Google Workspace) via a service
// account with domain-wide delegation (see _lib/google-auth.js). Workers can't
// do reliable SMTP, so we build a raw RFC 822 MIME message and POST it to
// Gmail. Customer mail goes out as hello@ this way, with Cloudflare Email
// Sending as its backup. Staff mail (alerts, crew briefs) goes out as crm@ the
// other way round: Cloudflare first, Gmail as the backup (2026-12-30) — see
// sendEmail() and sendStaffAlert().
//
// Env vars (Cloudflare Pages secrets / [vars]):
//   GOOGLE_SA_EMAIL / GOOGLE_SA_PRIVATE_KEY / GOOGLE_WORKSPACE_USER
//   MAIL_FROM          — optional From override (default hello@nationalclosetco.com)
//   MAIL_DEFAULT_REPLY — optional Reply-To (default hello@nationalclosetco.com)
//   STAFF_EMAIL        — where internal alerts are delivered (default hello@)
//   ALERT_FROM_USER    — the address staff mail is sent from (default crm@; not a Workspace user)
import { getGoogleAccessToken, googleConfigured, impersonationUser, base64url } from "./google-auth.js";
import { gmailBlockedUntil, noteGmailRateLimit, isGmailRateLimit, coolingDownError } from "./gmail-backoff.js";

const DEFAULT_FROM = "National Closet Company <hello@nationalclosetco.com>";
const DEFAULT_REPLY = "hello@nationalclosetco.com";
const DEFAULT_ALERT_FROM = "crm@nationalclosetco.com";

export const staffInbox = (env) => env.STAFF_EMAIL || DEFAULT_REPLY;
export const alertSender = (env) => env.ALERT_FROM_USER || DEFAULT_ALERT_FROM;

// ── Deliverability guard ─────────────────────────────────────────────
// A three-month-old domain has no reputation to spend, and every bounce spends
// some. Two things produced bounces in 2026-08: acknowledgments to example.com
// test submissions, and to bot-typed addresses whose domains do not exist. So
// before anything goes out, each external recipient's domain is checked for a
// mail server. Workers have no DNS API; the lookup goes over DNS-over-HTTPS.
//
// The rule is deliberately narrow: reserved/documentation domains, NXDOMAIN, a
// null MX, or no MX *and* no A/AAAA record. A lookup that merely fails (timeout,
// HTTP error) never withholds mail.
const OWN_DOMAIN = "nationalclosetco.com";
const RESERVED_DOMAIN = /(^|\.)(example\.(com|net|org)|test|invalid|localhost|local)$/i;
const MX_TTL_MS = 6 * 60 * 60 * 1000;
const mxCache = new Map(); // domain → { ok, at } (per isolate; a cheap memo, not a source of truth)

async function doh(name, type) {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, {
    headers: { accept: "application/dns-json" },
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) throw new Error("doh_http_" + res.status);
  return res.json();
}

export async function domainAcceptsMail(domain) {
  const d = String(domain || "").trim().toLowerCase().replace(/\.$/, "");
  if (!d || !d.includes(".")) return false;        // "a@localhost", "a@b" — not a real mailbox
  if (d === OWN_DOMAIN) return true;
  if (RESERVED_DOMAIN.test(d)) return false;
  const hit = mxCache.get(d);
  if (hit && Date.now() - hit.at < MX_TTL_MS) return hit.ok;
  let ok = true;
  try {
    const mx = await doh(d, "MX");
    const mxAns = (mx.Answer || []).filter((a) => a.type === 15);
    if (mxAns.length) {
      // RFC 7505 null MX ("0 .") is the domain saying it takes no mail at all.
      ok = !mxAns.every((a) => /^0\s+\.?$/.test(String(a.data || "").trim()));
    } else if (mx.Status === 3) {
      ok = false;                                     // NXDOMAIN — the domain does not exist
    } else {
      // No MX: RFC 5321 falls back to the A/AAAA record. Neither means no mailbox.
      const a = await doh(d, "A");
      ok = (a.Answer || []).some((x) => x.type === 1);
      if (!ok) {
        const aaaa = await doh(d, "AAAA");
        ok = (aaaa.Answer || []).some((x) => x.type === 28);
      }
    }
  } catch (e) {
    ok = true;                                        // lookup trouble is never a reason to withhold mail
    console.warn("[email] mail-server lookup failed for", d, e?.message || e);
  }
  mxCache.set(d, { ok, at: Date.now() });
  return ok;
}

// "Name <a@b>" or "a@b" → "a@b"; and its domain.
export const addrOf = (s) => { const m = String(s || "").match(/<([^>]+)>/); return (m ? m[1] : String(s || "")).trim().toLowerCase(); };
export const domainOf = (s) => addrOf(s).split("@")[1] || "";

// Best-effort mail send. Never throws. Returns { status, json, messageId } on
// success or { skipped, error } on failure. messageId is the RFC 5322 header
// value we generated for this send — callers use it for threading.
//
// Options:
//   to, cc, bcc       — string or array of recipients (each may be "Name <a@x>")
//   subject, html, text
//   replyTo           — defaults to env.MAIL_DEFAULT_REPLY
//   messageId         — pass a pre-generated <id@host> to override (else random)
//   inReplyTo         — parent Message-ID, sets In-Reply-To + References headers
//   references        — full References chain (whitespace separated)
//   from              — full From header (defaults to MAIL_FROM env)
//   sendAs            — marks staff mail: the address it leaves from (crm@),
//                       the same one `from` carries. It goes through Cloudflare
//                       first, which needs no Workspace user, and through Gmail
//                       only if Cloudflare refuses. Google refuses to
//                       impersonate crm@ (there is no such user), so the backup
//                       leaves as hello@.
//   attachments       — [{ filename, content (b64), content_type }]
export async function sendEmail(env, opts) {
  const { to, cc, bcc } = opts;
  const toList  = Array.isArray(to)  ? to  : (to ? [to] : []);
  const ccList  = Array.isArray(cc)  ? cc  : (cc ? [cc] : []);
  const bccList = Array.isArray(bcc) ? bcc : (bcc ? [bcc] : []);
  if (toList.length === 0) return { skipped: true, reason: "no_recipients" };

  if (!googleConfigured(env)) {
    console.warn("[email] Google Workspace not configured — skipping send");
    return { skipped: true, reason: "no_transport", messageId: opts.messageId || makeMessageId() };
  }

  // Drop recipients whose domain cannot receive mail (see domainAcceptsMail).
  const dropped = [];
  const keep = async (list) => {
    const out = [];
    for (const a of list) (await domainAcceptsMail(domainOf(a))) ? out.push(a) : dropped.push(a);
    return out;
  };
  const toOk = await keep(toList), ccOk = await keep(ccList), bccOk = await keep(bccList);
  if (dropped.length) console.warn("[email] no mail server for:", dropped.map(addrOf).join(", "));
  if (toOk.length === 0) {
    return {
      skipped: true, reason: "undeliverable_domain",
      error: `no mail server for ${[...new Set(dropped.map(domainOf))].join(", ")}`,
      messageId: opts.messageId || makeMessageId(),
    };
  }

  const fromHeader = opts.from || env.MAIL_FROM || DEFAULT_FROM;
  const replyTo = opts.replyTo || env.MAIL_DEFAULT_REPLY || DEFAULT_REPLY;

  // Always populate BOTH alternative parts. If a caller sends text only (e.g. a
  // plain-text CRM reply), we must still emit real HTML — an empty text/html part
  // renders as a BLANK email in HTML-preferring clients (they pick the richest
  // part), which is exactly the "email has no text" bug. Derive whichever is missing.
  const text = opts.text || (opts.html ? htmlToText(opts.html) : "");
  const html = opts.html || (text ? textToHtml(text) : "");
  const msg = {
    to: toOk, cc: ccOk, bcc: bccOk,
    subject: opts.subject,
    html,
    text,
    reply: replyTo,
    defaultReply: env.MAIL_DEFAULT_REPLY || DEFAULT_REPLY,
    from: fromHeader,
    sendAs: opts.sendAs || null,
    messageId: opts.messageId || makeMessageId(),
    inReplyTo: opts.inReplyTo,
    references: opts.references,
    listUnsubscribe: opts.listUnsubscribe,
    attachments: opts.attachments,
  };
  const fromAsAsked = msg.from;
  // Staff mail: Cloudflare first, Gmail as the backup (Michael, 2026-12-30).
  // Through Gmail it left hello@ for hello@, so it showed as mail from "me".
  if (msg.sendAs && env.MAIL) {
    const cf = await sendViaCloudflare(env, msg);
    if (!cf.error) return cf;
    const g = await sendViaGmail(env, msg);
    return g.skipped || g.error
      ? { ...g, error: `${cf.error}; gmail: ${g.error || g.reason || "failed"}` }
      : { ...g, cloudflareError: cf.error };
  }
  const res = await sendViaGmail(env, msg);
  if (!(res.skipped || res.error) || !env.MAIL) return res;
  return sendViaCloudflare(env, { ...msg, from: fromAsAsked }, res);
}

// ── Cloudflare Email Sending: staff mail's first road, customer mail's second ──
// Staff mail (sendAs) comes here first, with no gmailRes. For customer mail:
// when Gmail refuses (2026-12-03: hello@ was rate-limited by Google from 05:42
// UTC and every customer email, reminder and brief failed), the same message
// goes through the private Worker nationalcloset-mail (MAIL binding) with
// Cloudflare Email Sending. nationalclosetco.com is onboarded for it (DKIM
// cf-bounce._domainkey, aligned with the domain, so DMARC p=reject passes), so
// the From stays hello@ (or crm@ for alerts), the Reply-To and threading
// headers (In-Reply-To, References) are kept, and replies still land in
// hello@'s Gmail. Cloudflare refuses a Message-ID of ours and writes its own
// (@nationalclosetco.com), so the result's messageId is Cloudflare's and an
// email_messages row already stored under ours is moved to it: a customer's
// reply then threads onto the right lead. What it lacks: no copy in hello@'s
// Sent folder (the CRM logs the send as always).
// The result says via: "cloudflare" and carries the Gmail error, if Gmail was
// tried, as gmailError.
async function sendViaCloudflare(env, m, gmailRes = null) {
  const gmailError = gmailRes ? gmailRes.error || gmailRes.reason || "gmail_failed" : undefined;
  const failed = (why) => ({ ...(gmailRes || { skipped: true, messageId: m.messageId }), error: `${gmailError ? gmailError + "; " : ""}cloudflare: ${why}` });
  try {
    const headers = { "X-NCC-Origin": "crm" };
    if (m.inReplyTo) headers["In-Reply-To"] = m.inReplyTo;
    if (m.references) headers["References"] = m.references;
    // Cloudflare replaces our Message-ID, so a later alert that points at it (a
    // lead's "details added") would find nothing: name it here, and both share it.
    else if (m.sendAs) headers["References"] = m.messageId;
    if (m.listUnsubscribe) headers["List-Unsubscribe"] = "<mailto:hello@nationalclosetco.com?subject=Unsubscribe>";
    const r = await env.MAIL.fetch("https://mail/", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        single: true, from: m.from, to: m.to, cc: m.cc, bcc: m.bcc,
        subject: m.subject, text: m.text, html: m.html, replyTo: m.reply,
        headers, attachments: m.attachments,
      }),
    });
    const out = await r.json().catch(() => ({}));
    if (r.ok && out.ok) {
      console.log(`[email] ${gmailError ? `Gmail refused (${gmailError}); ` : ""}sent through Cloudflare as ${addrOf(m.from)} → ${m.to.map(addrOf).join(", ")}: ${String(m.subject || "").slice(0, 60)}${out.headerNote ? " (threading headers dropped: " + out.headerNote + ")" : ""}`);
      const cfId = String(out.messageId || "").trim();
      const realId = cfId ? (cfId.startsWith("<") ? cfId : `<${cfId}>`) : m.messageId;
      if (realId !== m.messageId && env.DB) {
        await env.DB.prepare(`UPDATE email_messages SET message_id_header=?1 WHERE message_id_header=?2`)
          .bind(realId, m.messageId).run().catch(() => {});
      }
      return { status: 200, via: "cloudflare", messageId: realId, crmMessageId: m.messageId, gmailError };
    }
    console.error("[email] Cloudflare send failed:", out.error || r.status);
    return failed(out.error || r.status);
  } catch (e) {
    console.error("[email] Cloudflare send threw:", e?.message || e);
    return failed(e?.message || e);
  }
}

// ── Internal alerts ──────────────────────────────────────────────────
// Website leads, bookings, signed contracts, payments: sent FROM crm@ TO the
// staff inbox (hello@), through Cloudflare first (sendEmail, sendAs). crm@ is an
// address, not a mailbox: Reply-To is always the customer or hello@. Two reasons
// for a second sender. A message from hello@
// to hello@ with a customer's Reply-To is the shape of a spoof and Gmail junks
// it; and hello@ already holds the sent copy of anything it sends itself, so
// Gmail treats the inbound copy as a duplicate (which is also why forwarding
// crm@ back to hello@ can never work). With a second sender, "Reply" in hello@
// reaches the customer and the reply is captured by the CRM's Sent sync.
//
// When Cloudflare refuses crm@ and Gmail refuses too, the alert has one last
// road: the same Worker (nationalcloset-mail, MAIL binding, workers/mail) from
// the estate's own sending domain, website@leads.nashvilleswebdesign.com, under
// the same label. It carries no attachments and no threading headers; the result says
// `via: "cloudflare"`.
export const FALLBACK_FROM = "website@leads.nashvilleswebdesign.com";
export async function sendStaffAlert(env, { label = "National Closet Co. CRM", cc, subject, html, text, replyTo, attachments, messageId, inReplyTo, references }) {
  const sender = alertSender(env);
  const res = await sendEmail(env, {
    from: `${label} <${sender}>`,
    sendAs: sender,
    to: staffInbox(env),
    cc,
    subject, html, text, replyTo, attachments, messageId, inReplyTo, references,
  });
  if (!(res.skipped || res.error) || !env.MAIL) return res;
  try {
    const to = [staffInbox(env), ...String(cc || "").split(",")].map((s) => s.trim()).filter(Boolean);
    const r = await env.MAIL.fetch("https://mail/", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: `${label} <${FALLBACK_FROM}>`, to, subject, text, html, replyTo }),
    });
    const out = await r.json().catch(() => ({}));
    if (r.ok && out.ok) return { status: 200, via: "cloudflare-fallback", messageId: res.messageId || out.messageId, sendError: res.error || res.reason };
    console.error("[email] fallback send failed:", out.error || r.status);
    return { ...res, error: `${res.error || res.reason}; fallback: ${out.error || r.status}` };
  } catch (e) {
    console.error("[email] fallback send threw:", e?.message || e);
    return res;
  }
}

// Keep the display name, swap the address: "Name <a@b>" → "Name <c@d>".
function withAddr(from, addr) {
  const mm = String(from || "").match(/^\s*(.*?)\s*<[^>]+>\s*$/);
  return mm && mm[1] ? `${mm[1]} <${addr}>` : addr;
}

// A message from X to X whose Reply-To points at another domain is the shape
// of a spoof ("from you, to you, reply to a stranger"), and Gmail junks it.
// Applied against the sender that is actually used, after any fallback.
function guardReplyTo(m) {
  const all = [...m.to, ...m.cc, ...m.bcc];
  const selfAddressed = all.length > 0 && all.every((a) => addrOf(a) === addrOf(m.from));
  if (selfAddressed && m.reply && domainOf(m.reply) !== domainOf(m.from)) {
    console.warn("[email] dropping foreign Reply-To on a self-addressed message:", addrOf(m.reply));
    m.reply = m.defaultReply;
  }
}

// ── Gmail API transport ─────────────────────────────────────────────
async function sendViaGmail(env, m) {
  const primary = impersonationUser(env);
  let user = m.sendAs || primary;
  let token;
  try {
    token = await getGoogleAccessToken(env, user);
  } catch (e) {
    if (user === primary) {
      console.error("[email] Google token failed:", e?.message || e);
      return { skipped: true, error: e?.message || "google_token_failed", messageId: m.messageId };
    }
    // The alert mailbox is not a user the service account may impersonate (not
    // created yet, a group, or an alias). Send as the primary mailbox instead —
    // self-addressed, but delivered — and say so loudly in the logs.
    console.error(`[email] cannot send as ${user} (${e?.message || e}); falling back to ${primary}`);
    user = primary;
    m.from = withAddr(m.from, primary);
    try {
      token = await getGoogleAccessToken(env, user);
    } catch (e2) {
      console.error("[email] Google token failed:", e2?.message || e2);
      return { skipped: true, error: e2?.message || "google_token_failed", messageId: m.messageId };
    }
  }
  // A rate-limited mailbox stays refused while it is still being called: skip
  // until the time Google gave (_lib/gmail-backoff.js).
  const blocked = await gmailBlockedUntil(env, user);
  if (blocked) {
    console.error("[email]", coolingDownError(user, blocked));
    return { skipped: true, reason: "rate_limited", error: coolingDownError(user, blocked), messageId: m.messageId };
  }
  guardReplyTo(m);
  const raw = buildMime(m);
  const rawB64 = base64url(new TextEncoder().encode(raw));
  try {
    // "me" resolves to the impersonated mailbox, which is also the From.
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: rawB64 }),
    });
    const body = await res.text().catch(() => "");
    let json; try { json = JSON.parse(body); } catch { json = { raw: body.slice(0, 240) }; }
    if (!res.ok) {
      console.error("[email] Gmail send failed:", res.status, body.slice(0, 240));
      const rateLimited = isGmailRateLimit(res.status, json);
      if (rateLimited) await noteGmailRateLimit(env, user, json?.error?.message);
      return { skipped: true, status: res.status, reason: rateLimited ? "rate_limited" : undefined, error: json?.error?.message || ("gmail_http_" + res.status), json, messageId: m.messageId };
    }
    console.log(`[email] sent as ${user} → ${m.to.map(addrOf).join(", ")}: ${String(m.subject || "").slice(0, 60)}`);
    return { status: res.status, json, messageId: m.messageId, gmailId: json?.id, sentAs: user };
  } catch (e) {
    console.error("[email] Gmail send threw:", e?.message || e);
    return { skipped: true, error: e?.message || "gmail_failed", messageId: m.messageId };
  }
}

// ── RFC 822 MIME builder (for the Gmail raw send) ────────────────────
function buildMime(m) {
  const boundaryAlt = "alt_" + crypto.randomUUID();
  const H = [];
  H.push(`From: ${fmtAddr(m.from)}`);
  H.push(`To: ${m.to.map(fmtAddr).join(", ")}`);
  if (m.cc.length)  H.push(`Cc: ${m.cc.map(fmtAddr).join(", ")}`);
  if (m.bcc.length) H.push(`Bcc: ${m.bcc.map(fmtAddr).join(", ")}`);
  if (m.reply)      H.push(`Reply-To: ${fmtAddr(m.reply)}`);
  H.push(`Subject: ${encodeHeaderWord(m.subject || "")}`);
  H.push(`Message-ID: ${m.messageId}`);
  if (m.inReplyTo)  H.push(`In-Reply-To: ${m.inReplyTo}`);
  if (m.references) H.push(`References: ${m.references}`);
  if (m.listUnsubscribe) H.push("List-Unsubscribe: <mailto:hello@nationalclosetco.com?subject=Unsubscribe>");
  // Marks CRM-generated mail so the Sent-folder sync skips it (already logged at
  // send time) and only captures replies typed directly in Gmail.
  H.push("X-NCC-Origin: crm");
  H.push("MIME-Version: 1.0");

  const alt =
    `--${boundaryAlt}\r\nContent-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64Body(m.text || "")}\r\n` +
    `--${boundaryAlt}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64Body(m.html || "")}\r\n` +
    `--${boundaryAlt}--`;

  if (m.attachments && m.attachments.length) {
    const boundaryMix = "mix_" + crypto.randomUUID();
    let out = H.join("\r\n") + `\r\nContent-Type: multipart/mixed; boundary="${boundaryMix}"\r\n\r\n`;
    out += `--${boundaryMix}\r\nContent-Type: multipart/alternative; boundary="${boundaryAlt}"\r\n\r\n${alt}\r\n`;
    for (const a of m.attachments) {
      const ct = a.content_type || "application/octet-stream";
      const name = (a.filename || "attachment").replace(/["\r\n]/g, "");
      const content = String(a.content || "").replace(/\s+/g, "").replace(/(.{76})/g, "$1\r\n");
      out += `--${boundaryMix}\r\nContent-Type: ${ct}; name="${name}"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename="${name}"\r\n\r\n${content}\r\n`;
    }
    out += `--${boundaryMix}--`;
    return out;
  }
  return H.join("\r\n") + `\r\nContent-Type: multipart/alternative; boundary="${boundaryAlt}"\r\n\r\n${alt}`;
}

// UTF-8 base64 of a body string, wrapped at 76 cols per MIME.
function b64Body(str) {
  const bytes = new TextEncoder().encode(String(str));
  let bin = ""; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/(.{76})/g, "$1\r\n");
}

// Format one address header value, MIME-encoding a non-ASCII display name and
// quoting names with specials. Keeps the <addr> intact.
function fmtAddr(s) {
  const mm = String(s || "").match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (mm) { const name = mm[1].replace(/^"|"$/g, ""); return name ? `${encodeHeaderWord(name, true)} <${mm[2]}>` : mm[2]; }
  return String(s || "").trim();
}

// RFC 2047 encoded-word for non-ASCII header text; quote if it has specials.
function encodeHeaderWord(v, isName) {
  const s = String(v || "");
  if (/^[\x00-\x7F]*$/.test(s)) {
    return isName && /[",<>()@:;.\\[\]]/.test(s) ? `"${s.replace(/([\\"])/g, "\\$1")}"` : s;
  }
  const bytes = new TextEncoder().encode(s);
  let bin = ""; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `=?UTF-8?B?${btoa(bin)}?=`;
}

// Generate an RFC 5322 Message-ID — exported so callers can pre-generate one
// when they want to insert into D1 with the same ID before/while sending.
export function makeMessageId(domain = "nationalclosetco.com") {
  return `<${Math.random().toString(36).slice(2, 14)}.${Date.now().toString(36)}@${domain}>`;
}

// ────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────

// Build a readable plain-text alternative from the branded HTML. A real
// text/plain part (not a single stripped line) improves spam scores and
// renders properly in text-only clients.
function htmlToText(html) {
  if (!html) return "";
  let t = String(html);
  t = t.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, " ");      // drop non-content
  t = t.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, inner) => {
    const label = inner.replace(/<[^>]+>/g, "").trim();
    const url = href.trim();
    return label && label !== url ? `${label} (${url})` : url;       // links → "text (url)"
  });
  t = t.replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/table|\/ul|\/ol)[^>]*>/gi, "\n"); // blocks → newlines
  t = t.replace(/<[^>]+>/g, "");                                    // strip remaining tags
  t = t.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<")
       .replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
       .replace(/&mdash;/gi, "—").replace(/&hellip;/gi, "…").replace(/&rarr;/gi, "→");
  return t.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Wrap a plain-text body as simple HTML so text-only sends still have a real
// text/html part (an empty one shows blank in most clients). Preserves line
// breaks/spacing and linkifies bare URLs.
function textToHtml(text) {
  const esc = escapeHtml(String(text || ""))
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#B9542F;text-decoration:underline">$1</a>');
  return `<div style="font-family:'Montserrat','Helvetica Neue',Arial,sans-serif;font-size:15px;line-height:1.6;color:#16140F;white-space:pre-wrap">${esc}</div>`;
}

// --------------------------------------------------------------
// Shared branded HTML shell
// --------------------------------------------------------------
const BRAND = {
  espresso: "#16140F",   // charcoal (site --ink)
  bg: "#FAF9F6",         // paper
  bg2: "#EDECE8",        // fog
  brass: "#D2683F",      // terracotta accent (site --clay)
  brassDeep: "#B9542F",  // terracotta hover (site --clay-deep)
  champagne: "#F6E6DF",  // clay-wash
  ink: "#16140F",
  inkSoft: "#3A362F",
  muted: "#6C665B",
  line: "#E3E1DC",
  logo: "https://nationalclosetco.com/img/ncc-logo-nc.png",
};

const DEFAULT_SIGNATURE = `
    <div style="margin-top:28px;padding-top:18px;border-top:1px solid ${BRAND.line};font-size:14px;line-height:1.7;color:${BRAND.inkSoft}">
      Thanks,<br/>
      <strong style="color:${BRAND.ink}">Michael Blair</strong><br/>
      National Closet Co.<br/>
      <a href="https://nationalclosetco.com" style="color:${BRAND.brass};text-decoration:none">NationalClosetCo.com</a><br/>
      <a href="mailto:hello@nationalclosetco.com" style="color:${BRAND.brass};text-decoration:none">hello@nationalclosetco.com</a><br/>
      <a href="tel:+16154883575" style="color:${BRAND.brass};text-decoration:none">615-488-3575</a>
    </div>`;

export function brandedEmail({ title, preheader, body, ctaLabel, ctaUrl, footer, signature }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  /* No remote @import — a web-font pull is a minor spam signal and mail clients
     strip it anyway. The Helvetica/Arial fallback stack renders identically clean. */
  body { margin:0; padding:0; background:${BRAND.bg}; font-family:'Montserrat','Helvetica Neue',Arial,sans-serif; color:${BRAND.ink}; -webkit-font-smoothing:antialiased; }
  .wrap { max-width:600px; margin:0 auto; padding:32px 20px; }
  .logo-wrap { text-align:center; padding:8px 0 22px; }
  .logo-wrap img { height:38px; width:auto; }
  .card { background:#ffffff; border:1px solid ${BRAND.line}; border-top:4px solid ${BRAND.brass}; border-radius:10px; padding:38px 34px; }
  .brand { font-family:'Montserrat','Helvetica Neue',Arial,sans-serif; font-size:11px; font-weight:700; letter-spacing:0.22em; color:${BRAND.brass}; text-transform:uppercase; margin:0 0 10px; }
  h1 { font-family:'Montserrat','Helvetica Neue',Arial,sans-serif; font-weight:800; font-size:26px; line-height:1.12; letter-spacing:-0.02em; margin:0 0 18px; color:${BRAND.ink}; }
  p { font-size:15px; line-height:1.62; color:${BRAND.inkSoft}; margin:0 0 14px; }
  .cta { display:inline-block; background:${BRAND.brass}; color:#ffffff !important; padding:15px 30px; text-decoration:none; font-size:14px; font-weight:700; letter-spacing:0.01em; border-radius:6px; margin:18px 0 6px; }
  .footer { text-align:center; font-size:12px; color:${BRAND.muted}; margin-top:22px; line-height:1.7; }
  .footer a { color:${BRAND.brass}; text-decoration:none; }
</style>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};">
<span style="display:none;font-size:1px;color:${BRAND.bg};max-height:0;max-width:0;opacity:0;overflow:hidden">${escapeHtml(preheader || "")}</span>
<div class="wrap">
  <div class="logo-wrap"><img src="${BRAND.logo}" alt="National Closet Company" height="38" style="height:38px;width:auto" /></div>
  <div class="card" style="background:#ffffff;border:1px solid ${BRAND.line};border-top:4px solid ${BRAND.brass};border-radius:10px;padding:38px 34px;">
    <div class="brand">National Closet Company</div>
    <h1>${title}</h1>
    ${body}
    ${ctaUrl ? `<p style="text-align:center;margin-top:24px"><a class="cta" href="${ctaUrl}" style="display:inline-block;background:${BRAND.brass};color:#ffffff;text-decoration:none;padding:15px 30px;font-size:14px;font-weight:700;border-radius:6px;font-family:'Montserrat','Helvetica Neue',Arial,sans-serif">${escapeHtml(ctaLabel || "Open")}</a></p>` : ""}
    ${signature === false ? "" : (signature || DEFAULT_SIGNATURE)}
  </div>
  <div class="footer">
    ${footer || `National Closet Company · Custom Closets &amp; Closet Systems<br/>513 Red River Road, Gallatin, TN 37066<br/><a href="tel:+16154883575">615-488-3575</a> · <a href="mailto:hello@nationalclosetco.com">hello@nationalclosetco.com</a> · <a href="https://nationalclosetco.com">nationalclosetco.com</a>`}
  </div>
</div>
</body>
</html>`;
}

// A template mail whose text was edited in Compose: the branded letter built
// from the words that were actually written, so the HTML part (the one mail
// apps show) says what the CRM logged. Blank lines make paragraphs, single
// line breaks stay, bare URLs become links. The text carries its own sign-off,
// so no default signature.
export function letterFromText(text, title) {
  const linkify = (s) => s.replace(/(https?:\/\/[^\s<]+)/g, `<a href="$1" style="color:${BRAND.brassDeep};text-decoration:underline">$1</a>`);
  const paras = String(text || "").replace(/\r\n/g, "\n").trim().split(/\n\s*\n/).filter((p) => p.trim());
  const body = paras.map((p) =>
    `<p style="font-size:15px;line-height:1.62;color:${BRAND.inkSoft};margin:0 0 14px">${linkify(escapeHtml(p.trim())).replace(/\n/g, "<br/>")}</p>`
  ).join("\n    ");
  return brandedEmail({ title: escapeHtml(title || ""), preheader: paras[0] || "", body, signature: false });
}

export function escapeHtml(s) {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
