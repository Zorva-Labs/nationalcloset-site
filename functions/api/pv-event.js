// POST /api/pv-event — Cloe's interaction beacon (assets/js/assistant.js sends
// {n: event name, p: path, d: detail} when the chat opens, asks or saves a
// call-back). The site-kit assistant expects the endpoint; this site keeps its
// own conversation log in assistant_log (migration 0086), so the beacon is
// only accepted and answered 204, which ends the 404 it used to get
// (2026-11-30). Public, no auth, nothing stored.
export async function onRequestPost() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
