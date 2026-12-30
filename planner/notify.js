// National Closet Company only (not part of the shared Cabinet Maker Pro planner;
// scripts/sync-homeowner-planner.mjs adds the tag and never overwrites this file).
// Tells the office that someone is using the design studio: once per visit, on the
// first saved change to a design or the first photo analysis, never on a page view.
// Nothing about the room, the design or the photos is sent.
const FLAG = 'ncc-planner-notified';
const IDLE = ['Your private design', 'Restored from this device'];
const status = document.getElementById('save-status');
let busy = false, tries = 0, done = false;
try { done = sessionStorage.getItem(FLAG) === '1'; } catch {}

async function used() {
  if (done || busy || tries >= 3) return;
  busy = true; tries++;
  try {
    const r = await fetch('/api/public/planner-used', { method: 'POST', keepalive: true });
    if (r.ok) { done = true; try { sessionStorage.setItem(FLAG, '1'); } catch {} }
  } catch { /* the design never depends on this; the next change tries again */ }
  busy = false;
}

if (status) new MutationObserver(() => { if (!IDLE.includes(status.textContent.trim())) used(); })
  .observe(status, { childList: true, characterData: true, subtree: true });
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-act="photo-scan"]')) used(); });
