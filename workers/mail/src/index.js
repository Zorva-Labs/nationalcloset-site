// The CRM's second road for mail, through Cloudflare Email Sending (2026-12-03).
//
// Called only through the Pages project's service binding (MAIL):
//   POST / { from, to, subject, text, html, replyTo? }
//   → { ok: true, messageId, sent, failed } | { ok: false, error, failed }
//   `to` is an address, a comma list or an array; each gets its own copy.
//   This is the staff-alert shape, from website@leads.nashvilleswebdesign.com.
//
//   POST / { single: true, from, to, cc?, bcc?, subject, text, html, replyTo?,
//            headers?, attachments? }
//   → one message to everyone, as Gmail would have sent it: the CRM's customer
//   mail when Gmail refuses hello@ (_lib/email.js sendEmail). `from` is on
//   nationalclosetco.com, onboarded for Email Sending on 2026-12-03 (the apex;
//   Cloudflare's records are on cf-bounce., Google's MX/SPF/DKIM are untouched).
//   headers: threading (Message-ID, In-Reply-To, References) and X- headers;
//   if Cloudflare refuses them, the message goes again without them.
//   attachments: [{ filename, content (base64), content_type }].
//
// `from` is on the estate's one sending domain, leads.nashvilleswebdesign.com,
// onboarded once for the whole account (2026-11-07). That is the whole design:
// any address can receive with nothing for the owner to click, and no DNS on
// the client's domain, so nothing changes at the cutover and the form works the
// same from the first pitch to the live site. ~/fleet/docs/reference/email.md.
export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return json({ ok: false, error: 'POST only' }, 405);
    let m;
    try { m = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, 400); }
    const from = parseAddr(m.from);
    const to = (Array.isArray(m.to) ? m.to : String(m.to || '').split(',')).map((s) => String(s).trim()).filter(Boolean);
    if (!from.email || !to.length || !m.subject) return json({ ok: false, error: 'from, to and subject are required' }, 400);

    const text = m.text || htmlToText(m.html || '');
    const html = m.html || `<pre style="font:15px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif">${escapeHtml(text)}</pre>`;
    const replyTo = m.replyTo ? parseAddr(m.replyTo).email : undefined;
    if (m.single) return sendOne(env, m, from, to, { text, html, replyTo });
    /* One copy per recipient, all at once. ok when at least one went out;
       `failed` lists the rest, and the endpoint writes them on the row. */
    const rcpts = [...new Set(to.map((a) => parseAddr(a).email))];
    const results = await Promise.allSettled(rcpts.map((rcpt) => env.SEND.send({
      from: from.name ? { email: from.email, name: from.name } : from.email,
      to: rcpt, subject: String(m.subject), text, html, ...(replyTo ? { replyTo } : {}),
    })));
    const sent = [], failed = [];
    let messageId = null;
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') { sent.push(rcpts[i]); messageId = messageId || r.value?.messageId || null; }
      else failed.push({ to: rcpts[i], error: String((r.reason && r.reason.message) || r.reason).slice(0, 160) });
    });
    if (!sent.length) return json({ ok: false, error: failed.map((f) => `${f.to}: ${f.error}`).join('; ').slice(0, 240), failed }, 502);
    return json({ ok: true, messageId, sent, failed });
  },
};

/* One message, every recipient on it (to, cc, bcc), as the CRM built it. */
async function sendOne(env, m, from, to, { text, html, replyTo }) {
  const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean)
    .map((a) => { const p = parseAddr(a); return p.name ? { email: p.email, name: p.name } : p.email; });
  const msg = {
    from: from.name ? { email: from.email, name: from.name } : from.email,
    to: list(to), subject: String(m.subject), text, html,
    ...(list(m.cc).length ? { cc: list(m.cc) } : {}),
    ...(list(m.bcc).length ? { bcc: list(m.bcc) } : {}),
    ...(replyTo ? { replyTo } : {}),
    ...(Array.isArray(m.attachments) && m.attachments.length ? {
      attachments: m.attachments.map((a) => ({
        filename: String(a.filename || 'attachment'), content: String(a.content || '').replace(/\s+/g, ''),
        type: a.content_type || a.type || 'application/octet-stream', disposition: 'attachment',
      })),
    } : {}),
  };
  const headers = m.headers && typeof m.headers === 'object' ? Object.fromEntries(
    Object.entries(m.headers).filter(([, v]) => v).map(([k, v]) => [k, String(v)])) : null;
  try {
    let r, headerNote = null;
    try {
      r = await env.SEND.send(headers && Object.keys(headers).length ? { ...msg, headers } : msg);
    } catch (e) {
      if (!headers) throw e;
      headerNote = String((e && e.message) || e).slice(0, 160);
      r = await env.SEND.send(msg); // threading headers refused: send it plain
    }
    return json({ ok: true, messageId: r?.messageId || null, sent: [].concat(msg.to, msg.cc || [], msg.bcc || []).map((a) => a.email || a), failed: [], headerNote });
  } catch (e) {
    return json({ ok: false, error: String((e && e.message) || e).slice(0, 240), failed: [] }, 502);
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8' },
});

/* "Name <a@b>" → { name, email }; a bare address → { email }. */
function parseAddr(s) {
  const mm = String(s || '').match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (mm) return { name: mm[1].replace(/^"|"$/g, ''), email: mm[2].trim() };
  return { email: String(s || '').trim() };
}

function htmlToText(html) {
  return String(html).replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/table)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
