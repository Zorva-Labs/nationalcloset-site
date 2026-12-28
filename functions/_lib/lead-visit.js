// Saves the visit on a lead row that is already stored (functions/_lib/visit.js
// is the estate's one copy and stays byte-identical to ~/site-kit/form's).
//
// One difference from its saveVisit(): this table already has utm_source,
// utm_medium and gclid, holding what the form sent (the gclid is the click id
// itself, TEXT). The kit's UPDATE would overwrite them with the cookie's
// values and its 0/1 flag, so those three are left out here. Every other
// visit column (migration 0080) is written. Never throws: a lead is already
// saved, and a table without the columns only logs why.
import { visitRow, clickRow } from "./visit.js";

const KEEP_FORMS_OWN = ["utm_source", "utm_medium", "gclid"];

export async function saveLeadVisit(db, id, visit) {
  if (!db || id == null) return false;
  await saveClick(db, id, visit);
  const row = visitRow(visit);
  for (const c of KEEP_FORMS_OWN) delete row[c];
  const cols = Object.keys(row);
  try {
    await db.prepare(`UPDATE leads SET ${cols.map((c, i) => `${c} = ?${i + 1}`).join(", ")} WHERE id = ?${cols.length + 1}`)
      .bind(...cols.map((c) => row[c]), id).run();
    return true;
  } catch (e) {
    console.error("[lead] the visit was not saved on the row", (e && e.message) || e);
    return false;
  }
}

/* The raw ad click ids and the campaign from the visit cookie (rulebook 60;
   migrations/*_lead_click_ids.sql), only the ones this visit had. The campaign
   fills the column only when the form sent none. Apart from the visit above, so
   a table without these columns still keeps everything else. */
async function saveClick(db, id, visit) {
  const row = clickRow(visit);
  const cols = Object.keys(row);
  if (!cols.length) return;
  try {
    await db.prepare(`UPDATE leads SET ${cols.map((c, i) => (c === "utm_campaign"
      ? `utm_campaign = COALESCE(NULLIF(utm_campaign, ''), ?${i + 1})` : `${c} = ?${i + 1}`)).join(", ")} WHERE id = ?${cols.length + 1}`)
      .bind(...cols.map((c) => row[c]), id).run();
  } catch (e) {
    console.error("[lead] the click ids were not saved on the row", (e && e.message) || e);
  }
}
