#!/usr/bin/env node
// Closet Parts orders into the CRM's bills, for the Monday report's
// "Closet Parts orders" section (Michael, 2026-12-21).
//
//   node tools/crm/closetparts.mjs ingest <file.json> [--apply]
//
// <file.json> is what tools/crm/closetparts-read.js leaves in window.__cpSync on
// the Closet Parts account page. One bill per order (vendor Closet Parts, vendor 4,
// category Materials, source closetparts, description "Order <#> · <name>"):
// a new order with a total becomes a bill, linked to the job whose customer it
// names; a known one gets its amount, what is paid and the day it shipped. $0
// orders (remakes) are skipped. Without --apply it only prints what it would do.

import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const ACCOUNT_ID = "90656e3c5d6b57a43d0b2bb60c53e5b0";
const DB_ID = "f5787ce4-29f9-43be-bf0e-cb486f1ec8e9";
const VENDOR_ID = 4; // Jeff Rudolph, Closet Parts (Manufacturer)
const env = Object.fromEntries(
  readFileSync(`${homedir()}/.env`, "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => {
    const i = l.indexOf("=");
    return i < 0 ? [l, ""] : [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")];
  })
);
async function q(sql, params = []) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/d1/database/${DB_ID}/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ sql, params }),
  });
  const j = await r.json();
  if (!j.success) throw new Error(`D1: ${JSON.stringify(j.errors)}\n${sql}`);
  return j.result[0].results;
}

const [cmd, file] = process.argv.slice(2);
const apply = process.argv.includes("--apply");
if (cmd !== "ingest" || !file) { console.error("usage: node tools/crm/closetparts.mjs ingest <file.json> [--apply]"); process.exit(1); }
const data = JSON.parse(readFileSync(file, "utf8"));
if (!Array.isArray(data.orders)) throw new Error("no orders in the file");

const money = (c) => "$" + (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
// "CP19971 - Kevin Gapst" → "Kevin Gapst"; "CP17598 - Cindy Marquart (37561)" → "Cindy Marquart"
const customerOf = (name) => name.replace(/^CP\s*-?\s*\d+\s*-\s*/i, "").replace(/\s*\(.*\)\s*$/, "").trim();
const today = new Date().toISOString().slice(0, 10);
let changes = 0;

for (const [num, name, status, ordered, shipped, total, owedCents] of data.orders) {
  if (!total) continue;
  const paid = Math.max(0, total - owedCents);
  const state = owedCents > 0 ? "unpaid" : "paid";
  const [have] = await q(`SELECT id, amount_cents, amount_paid_cents, status, shipped_on, bill_date FROM expenses WHERE source = 'closetparts' AND description LIKE ?`, [`Order ${num} ·%`]);
  if (have) {
    const sets = [], vals = [], what = [];
    if (have.amount_cents !== total) { sets.push("amount_cents = ?"); vals.push(total); what.push(`amount ${money(have.amount_cents)} → ${money(total)}`); }
    if (have.amount_paid_cents !== paid || have.status !== state) { sets.push("amount_paid_cents = ?", "status = ?"); vals.push(paid, state); what.push(`${state}${owedCents ? `, owes ${money(owedCents)}` : ""}`); }
    if (shipped && have.shipped_on !== shipped) { sets.push("shipped_on = ?"); vals.push(shipped); what.push(`shipped ${shipped}`); }
    if (!sets.length) continue;
    changes++;
    console.log(`#${num} ${name}: ${what.join("; ")}`);
    if (apply) await q(`UPDATE expenses SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`, [...vals, have.id]);
    continue;
  }
  // a new order: link it to the customer's latest job, if the name finds one
  const who = customerOf(name);
  const [job] = who ? await q(
    `SELECT p.id FROM projects p JOIN contacts ct ON ct.id = p.contact_id WHERE lower(ct.name) = lower(?) ORDER BY p.id DESC LIMIT 1`, [who]) : [];
  changes++;
  console.log(`#${num} ${name}: new bill ${money(total)} (${state}${owedCents ? `, owes ${money(owedCents)}` : ""}), ordered ${ordered}${shipped ? `, shipped ${shipped}` : ""}${job ? `, job ${job.id}` : ", no job"}`);
  if (!apply) continue;
  await q(
    `INSERT INTO expenses (vendor, vendor_id, description, category, project_id, amount_cents, amount_paid_cents, status, bill_date, shipped_on, method, notes, created_by, source)
     VALUES ('Closet Parts', ?, ?, 'Materials', ?, ?, ?, ?, ?, ?, 'Card on file at Closet Parts', ?, 'closetparts-sync', 'closetparts')`,
    [VENDOR_ID, `Order ${num} · ${name}`, job ? job.id : null, total, paid, state, ordered || today, shipped, `From the Closet Parts account, read ${String(data.read_at || today).slice(0, 10)}`]);
  if (job) await q(`INSERT OR IGNORE INTO project_vendors (project_id, vendor_id, role) VALUES (?, ?, 'manufacturer')`, [job.id, VENDOR_ID]);
}

const [tot] = await q(`SELECT COALESCE(SUM(amount_cents - amount_paid_cents), 0) owed FROM expenses WHERE source = 'closetparts' AND status != 'void'`);
console.log(`${changes} change${changes === 1 ? "" : "s"}${apply ? "" : " (dry run: --apply writes them)"}. Owed to Closet Parts: account ${money(data.owed_total_cents || 0)}, CRM ${money(tot.owed)}${apply || !changes ? "" : " before these changes"}.`);
