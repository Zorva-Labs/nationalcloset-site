// The drawing a visitor sends from the 3D design studio (/planner/, "Send to a
// designer", 2026-12-31). It arrives as the studio's own design file and is kept
// on the lead (`lead_designs`, migration 0108); crm/design.html draws it.
//
// The file comes from a public page, so nothing in it is trusted: cleanDesign()
// rebuilds it from plain numbers, short strings without markup characters, and
// known top-level fields, inside size limits, or returns null.
import { genToken } from "./tokens.js";

const FORMAT = "cmp-homeowner-v1";
const TYPES = { closet: "Closet", pantry: "Pantry", cabinet: "Kitchen & cabinets" };
const SHAPES = {
  single: "one wall", reach: "reach-in", l: "L-shaped", u: "U-shaped",
  galley: "galley", rect: "walk-in / rectangle", custom: "custom walls",
};
const MAX_BYTES = 300000;           // a full 12-wall design is well under this
export const MAX_VERSIONS = 10;     // per lead

const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function clean(v, depth) {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") return v.replace(/[<>"'`&\\\u0000-\u001f]/g, "").slice(0, 200);
  if (depth <= 0 || typeof v !== "object") return null;
  if (Array.isArray(v)) return v.slice(0, 200).map((x) => clean(x, depth - 1));
  const out = {};
  for (const [k, x] of Object.entries(v).slice(0, 120)) {
    if (/^[\w-]{1,40}$/.test(k) && !BAD_KEYS.has(k) && x !== undefined) out[k] = clean(x, depth - 1);
  }
  return out;
}

// Returns { type, shape, example, summary, interest, json } or null.
export function cleanDesign(raw) {
  try {
    if (!raw || typeof raw !== "object" || raw.format !== FORMAT) return null;
    if (!Object.hasOwn(TYPES, raw.type) || !Object.hasOwn(SHAPES, raw.shape)) return null;
    if (JSON.stringify(raw).length > MAX_BYTES) return null;
    const design = clean(raw.design, 8);
    const walls = design && design.walls;
    if (!Array.isArray(walls) || !walls.length || walls.length > 12) return null;
    for (const w of walls) {
      if (!w || typeof w !== "object" || !(Number(w.length) > 0 && Number(w.length) <= 600)) return null;
      for (const k of ["items", "openings", "obstacles"]) {
        if (w[k] == null) w[k] = [];
        if (!Array.isArray(w[k]) || w[k].length > 60 || w[k].some((x) => !x || typeof x !== "object")) return null;
      }
    }
    const example = raw.example === true;
    const json = JSON.stringify({ format: FORMAT, type: raw.type, shape: raw.shape, example, design });
    return { type: raw.type, shape: raw.shape, example, json, interest: interestOf(raw.type, raw.shape), summary: summaryOf(raw.type, raw.shape, example, design) };
  } catch (e) {
    console.error("[lead-design] unreadable design:", e?.message || e);
    return null;
  }
}

// The form's own service words (js/main.js, SERVICES in crm/crm-app.js).
function interestOf(type, shape) {
  if (type === "pantry") return "Pantry";
  if (type === "cabinet") return "Custom Cabinets";
  return shape === "reach" || shape === "single" ? "Reach-In Closet" : "Walk-In Closet";
}

function inches(n) {
  const s = Math.round(Number(n) * 16), whole = Math.floor(s / 16);
  let a = s % 16, b = 16;
  while (a && a % 2 === 0) { a /= 2; b /= 2; }
  return `${whole}${a ? ` ${a}/${b}` : ""}″`;
}

function summaryOf(type, shape, example, D) {
  const solid = D.walls.filter((w) => w.kind !== "open" && w.kind !== "island");
  const pieces = D.walls.reduce((n, w) => n + w.items.length, 0);
  return [
    `${TYPES[type]}, ${SHAPES[shape]}`,
    `walls ${solid.map((w) => inches(w.length)).join(", ")}`,
    Number(D.ceiling) > 0 && `ceiling ${inches(D.ceiling)}`,
    `${pieces} ${pieces === 1 ? "piece" : "pieces"} of storage`,
    example && "measurements are estimated, not confirmed",
  ].filter(Boolean).join(" · ");
}

export const designUrl = (leadId, id) => `https://nationalclosetco.com/crm/design.html?lead=${leadId}&id=${id}`;

// Never throws: a drawing that can't be saved never costs the lead. Returns
// { id, token } or null.
export async function saveLeadDesign(db, leadId, d, token = null) {
  if (!db || !leadId || !d) return null;
  try {
    const send = token || genToken(24);
    const row = await db.prepare(
      `INSERT INTO lead_designs (lead_id, type, shape, summary, design, send_token)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM lead_designs WHERE lead_id = ?1) < ?7
       RETURNING id`
    ).bind(leadId, d.type, d.shape, d.summary, d.json, send, MAX_VERSIONS).first();
    return row ? { id: row.id, token: send } : null;
  } catch (e) {
    console.error("[lead-design] save failed:", e?.message || e);
    return null;
  }
}

// The list on the lead and the job page: no design body.
export async function leadDesigns(db, leadId) {
  if (!leadId) return [];
  return (await db.prepare(
    `SELECT id, lead_id, created_at, type, shape, summary FROM lead_designs WHERE lead_id = ?1 ORDER BY id DESC`
  ).bind(leadId).all().catch(() => ({ results: [] }))).results || [];
}
