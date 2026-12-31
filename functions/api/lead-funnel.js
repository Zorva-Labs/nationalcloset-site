// First-party stage telemetry. No contact data, click identifiers, IPs or query
// strings; the random id is per displayed form, not a persistent visitor id.
const PATHS = new Set(["/free-design", "/custom-pantry-nashville", "/custom-garage-storage-nashville", "/custom-closet-cost-nashville", "/luxury-closets-nashville"]);
const STAGES = new Set(["visible", "start", "attempt", "validation_error", "save_failed", "saved"]);
const SOURCES = new Set(["google_ads_entry", "google_ads_attributed", "other"]);
const empty = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
export async function onRequestPost({ request, env, waitUntil }) {
  try {
    const origin = request.headers.get("Origin"), site = request.headers.get("Sec-Fetch-Site");
    if ((origin && origin !== new URL(request.url).origin) || (site && site !== "same-origin")) return empty();
    if (!origin && site !== "same-origin") return empty();
    if (Number(request.headers.get("Content-Length") || 0) > 512) return empty();
    const raw = await request.text();
    if (raw.length > 512) return empty();
    const body = JSON.parse(raw);
    if (!body || !PATHS.has(body.p) || !STAGES.has(body.s) || !SOURCES.has(body.c) || typeof body.i !== "string" || !/^[a-z0-9]{10,28}$/.test(body.i)) return empty();
    if (!env?.DB) return empty();
    // Each stage is a distinct form instance, not a session, paid conversion or
    // lead. Treat the saved beacon only as a browser-side diagnostic; the CRM
    // remains the authoritative source of actual saved paid leads.
    waitUntil(env.DB.prepare("INSERT OR IGNORE INTO lead_funnel_events (form_instance, path, stage, source) VALUES (?1,?2,?3,?4)").bind(body.i,body.p,body.s,body.c).run().catch(() => {}));
  } catch (err) { /* telemetry cannot interrupt lead capture */ }
  return empty();
}
export function onRequestGet() { return empty(); }
