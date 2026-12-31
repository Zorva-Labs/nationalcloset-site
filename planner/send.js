// National Closet Company only (not part of the shared Cabinet Maker Pro planner;
// scripts/sync-homeowner-planner.mjs adds the tag and never overwrites this file).
//
// "Send to a designer" is what the studio is for (Michael, 2026-12-31: people can
// design, but the main goal is to send it to the designer, not download it). The
// last step asks for a first name, last name, phone and email, and posts them with
// the drawing to /api/contact, which saves the lead and puts the design on it. A
// send button stays in view from the first drawing on; print and download are small
// links under the form.
//
// planner.js rebuilds #controls on every change, so the form is put back after each
// one and keeps what was typed. The drawing is read from planner.js's own draft on
// this device. No tags run on this page (its CSP), so a saved lead goes on to
// /thank-you, where js/main.js counts the conversion.
const DRAFT = 'homeowner-planner-v1';
const SENT = 'ncc-design-sent';       // this browser's key to send a changed version
const HANDOFF = 'ncc_studio_lead';    // what /thank-you needs, for this tab only
const SENT_DAYS = 60;
const PHONE = '615-488-3575';
const FAILED = `Sorry, your design didn't go through. Your drawing is still here, so please try again, or call or text us at ${PHONE}.`;

const $ = (id) => document.getElementById(id);
const controls = $('controls'), steps = $('steps'), tools = $('mobile-tools');
const typed = { first_name: '', last_name: '', phone: '', email: '', message: '', hp_url: '' };
let busy = false, shownAt = 0, note = null, newPerson = false;

const read = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };
const hasDesign = () => !!tools && !tools.hidden;

function sentBefore() {
  const s = read(localStorage, SENT);
  return s && s.token && Date.now() - s.at < SENT_DAYS * 864e5 && !newPerson ? s : null;
}

function design() {
  const s = read(localStorage, DRAFT);
  if (!s?.D || !s.type || !s.shape) return null;
  return { format: 'cmp-homeowner-v1', type: s.type, shape: s.shape, example: s.example === true || s.photoEstimated === true, design: s.D };
}

const input = (label, name, type, auto, extra = '') =>
  `<label class="field">${label}<input type="${type}" name="${name}" autocomplete="${auto}" required ${extra}></label>`;

function newForm() {
  return `<form id="send-form" class="send-card" novalidate>
    <h3>Send it to a designer</h3>
    <p class="help">We'll open your drawing, check that everything fits, and text or call within one business day to set up your free design visit.</p>
    <div class="grid2">${input('First name', 'first_name', 'text', 'given-name')}${input('Last name', 'last_name', 'text', 'family-name')}</div>
    ${input('Phone', 'phone', 'tel', 'tel', 'inputmode="tel"')}
    ${input('Email', 'email', 'email', 'email')}
    <label class="field">Anything we should know? (optional)<textarea name="message" rows="2" maxlength="2000"></textarea></label>
    <input class="send-hp" type="text" name="hp_url" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button type="submit" class="primary wide">Send my design to a designer</button>
    <p class="send-error" role="alert" hidden></p>
    <p class="help send-fine">This sends your drawing, its measurements and your contact details to National Closet Company. Your photos are not included.</p>
  </form>`;
}

function againForm() {
  return `<form id="send-form" class="send-card" data-again novalidate>
    <h3>Changed something?</h3>
    <p class="help">You've already sent us a design. Send us this version too and we'll keep it with your first one.</p>
    <button type="submit" class="primary wide">Send this version to a designer</button>
    <p class="send-error" role="alert" hidden></p><p class="send-ok" role="status" hidden></p>
    <p class="help send-fine"><button type="button" class="link-btn" data-send-new>Send it under a different name</button></p>
  </form>`;
}

function say(form, kind, text) {
  note = text ? { kind, text } : null;
  for (const k of ['error', 'ok']) {
    const el = form.querySelector('.send-' + k);
    if (el) { el.hidden = !(text && k === kind); el.textContent = text && k === kind ? text : ''; }
  }
}

function setBusy(form, on) {
  busy = on;
  const b = form.querySelector('[type=submit]');
  if (!b.dataset.label) b.dataset.label = b.textContent;
  b.disabled = on;
  b.textContent = on ? 'Sending…' : b.dataset.label;
}

// The review step: the form first, then the copies as small links. The shared
// planner's own "request a review" link and the two lines about files go.
function placeForm() {
  const print = controls.querySelector('[data-act="print"]');
  if (!print || $('send-form')) return;
  for (const p of controls.querySelectorAll('p.help')) {
    if (/design file keeps the full editable layout|Submitting the existing inquiry form/.test(p.textContent)) p.remove();
  }
  [...controls.querySelectorAll('a')].find((a) => a.getAttribute('href') === document.body.dataset.review)?.remove();
  const row = print.closest('.actions'), download = controls.querySelector('[data-act="download"]');
  const copies = document.createElement('p');
  copies.className = 'send-copies';
  copies.append('Want a copy for yourself? ');
  print.className = 'link-btn'; print.textContent = 'Print or save a PDF';
  copies.append(print);
  if (download) { download.className = 'link-btn'; copies.append(' ', download); }
  row.replaceWith(copies);

  const holder = document.createElement('div');
  holder.innerHTML = sentBefore() ? againForm() : newForm();
  const form = holder.firstElementChild;
  const lead = controls.querySelector('h2 ~ p.help');
  if (lead) lead.after(form); else controls.prepend(form);
  for (const el of form.querySelectorAll('input, textarea')) el.value = typed[el.name] || '';
  if (!shownAt) shownAt = Date.now();
  if (note?.kind === 'ok' && note.sent !== JSON.stringify(design())) note = null;   // changed since it went
  if (note) say(form, note.kind, note.text);
  if (busy) setBusy(form, true);
}

function relabel() {
  const last = steps?.querySelector('[data-step="3"]');
  if (last?.lastChild && last.lastChild.textContent !== 'Send to a designer') last.lastChild.textContent = 'Send to a designer';
  const next = controls.querySelector('button.primary[data-step="3"]');
  if (next && next.textContent !== 'Next: send to a designer →') next.textContent = 'Next: send to a designer →';
  const on = hasDesign() && !controls.querySelector('#send-form');
  for (const b of document.querySelectorAll('[data-send-go]')) if (b.hidden === on) b.hidden = !on;
}

function refresh() {
  if (!controls.querySelector('[data-act="print"]') && !$('send-form')) note = null;   // off the last step
  placeForm(); relabel();
}

// The button that stays in view: in the header on a wide screen, in the bottom bar on a phone.
function addButtons() {
  const make = (cls) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'primary compact ' + cls; b.dataset.step = '3'; b.dataset.sendGo = '';
    b.textContent = 'Send to a designer'; b.hidden = true;
    return b;
  };
  document.querySelector('.top-actions')?.prepend(make('send-top'));
  if (tools) {
    for (const b of tools.querySelectorAll('.primary')) b.className = b.className.replace('primary', 'secondary');
    tools.append(make('send-bar'));
  }
}

async function post(url, body) {
  const once = async () => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const out = await r.json().catch(() => ({}));
    if (r.status >= 500) throw new Error('http_' + r.status);
    return { status: r.status, ...out };
  };
  try { return await once(); } catch { await new Promise((r) => setTimeout(r, 1000)); return once(); }
}

const cookie = (re) => (document.cookie.match(re) || [])[1] || '';

function missing() {
  const t = (k) => typed[k].trim();
  if (!t('first_name')) return ['first_name', 'Please add your first name.'];
  if (!t('last_name')) return ['last_name', 'Please add your last name.'];
  if (t('phone').replace(/\D/g, '').length < 10) return ['phone', 'Please add a phone number with the area code.'];
  if (!/^\S+@\S+\.\S+$/.test(t('email'))) return ['email', 'Please add your email address.'];
  return null;
}

async function sendNew(form) {
  const bad = missing();
  if (bad) { say(form, 'error', bad[1]); form.elements[bad[0]].focus(); return; }
  const drawing = design(), attr = read(localStorage, 'ncc_attr') || {};
  const body = {
    ...Object.fromEntries(Object.entries(typed).map(([k, v]) => [k, v.trim()])),
    source: 'website/planner', hp_ms: String(Date.now() - shownAt),
    ga_client_id: cookie(/(?:^|; )_ga=GA1\.\d\.([\d.]+)/),
    ga_session_id: cookie(/(?:^|; )_ga_EJEDXZZWJN=GS\d\.\d\.s?(\d+)/),
    design: drawing || { missing: true },
  };
  for (const k of ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'landing_page', 'referrer']) if (attr[k]) body[k] = attr[k];
  say(form, 'error', '');
  setBusy(form, true);
  try {
    const res = await post('/api/contact', body);
    if (res.success !== true) {
      setBusy($('send-form') || form, false);
      say($('send-form') || form, 'error', res.status === 400 && res.error ? res.error : FAILED);
      return;
    }
    try {
      if (res.design_token) localStorage.setItem(SENT, JSON.stringify({ token: res.design_token, at: Date.now() }));
      sessionStorage.setItem(HANDOFF, JSON.stringify({
        name: `${body.first_name} ${body.last_name}`, email: body.email, phone: body.phone,
        token: res.update_token, design_saved: res.design_saved === true, at: Date.now(),
      }));
    } catch { /* the lead is saved; only the thank-you page's extras need storage */ }
    location.assign('/thank-you');
  } catch {
    setBusy($('send-form') || form, false);
    say($('send-form') || form, 'error', FAILED);
  }
}

async function sendAgain(form) {
  const drawing = design(), sent = sentBefore();
  if (!drawing || !sent) { say(form, 'error', FAILED); return; }
  say(form, 'error', '');
  setBusy(form, true);
  let res = {};
  try { res = await post('/api/contact-design', { token: sent.token, design: drawing }); } catch { /* answered below */ }
  const now = $('send-form') || form;
  setBusy(now, false);
  if (res.success === true) { say(now, 'ok', 'Sent. We have this version too.'); note.sent = JSON.stringify(drawing); return; }
  if (res.status === 404 || res.status === 409) {   // too old, or too many versions: ask again
    newPerson = true; note = null; now.remove(); restore();
    say($('send-form'), 'error', 'Please add your details again and we will take it from there.');
    return;
  }
  say(now, 'error', FAILED);
}

// Put the other form where this one was (the step itself is unchanged).
function restore() {
  const holder = document.createElement('div');
  holder.innerHTML = newForm();
  const form = holder.firstElementChild, lead = controls.querySelector('h2 ~ p.help');
  if (lead) lead.after(form); else controls.prepend(form);
  shownAt = Date.now();
}

controls.addEventListener('input', (e) => {
  const form = e.target.closest('#send-form');
  if (!form || !(e.target.name in typed)) return;
  typed[e.target.name] = e.target.value;
  if (note?.kind === 'error') say(form, 'error', '');
});
// Capture phase: planner.js listens for submit and change in #controls for its own forms.
document.addEventListener('submit', (e) => {
  const form = e.target.closest('#send-form');
  if (!form) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (busy) return;
  for (const el of form.querySelectorAll('input, textarea')) if (el.name in typed) typed[el.name] = el.value;
  if (form.hasAttribute('data-again')) sendAgain(form); else sendNew(form);
}, true);
document.addEventListener('change', (e) => { if (e.target.closest?.('#send-form')) e.stopPropagation(); }, true);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-send-new]')) { newPerson = true; note = null; $('send-form').remove(); restore(); return; }
  if (e.target.closest('[data-step="3"]') && hasDesign()) {
    setTimeout(() => $('send-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
});

if (controls && steps) {
  addButtons();
  new MutationObserver(refresh).observe(controls, { childList: true });
  refresh();
}
