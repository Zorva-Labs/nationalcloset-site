#!/usr/bin/env node
// The Monday status report, rendered on this Mac from the live D1 (read only).
//
//   node tools/crm/weekly-report.mjs [--week 2026-12-14] [--out report.html]
//
// --week is the Monday of the week to report (default: last week). The same
// builder, functions/_lib/weekly-report.js, is what the scheduled send uses.

import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { buildWeeklyReport } from "../../functions/_lib/weekly-report.js";

const ACCOUNT_ID = "90656e3c5d6b57a43d0b2bb60c53e5b0";
const DB_ID = "f5787ce4-29f9-43be-bf0e-cb486f1ec8e9";
const env = Object.fromEntries(
  readFileSync(`${homedir()}/.env`, "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => {
    const i = l.indexOf("=");
    return i < 0 ? [l, ""] : [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")];
  })
);
const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };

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

const rep = await buildWeeklyReport(q, { weekStart: flag("week") });
const out = flag("out", "weekly-report.html");
writeFileSync(out, rep.html);
console.log(rep.subject);
console.log(JSON.stringify(rep.data, null, 1));
console.log("wrote", out);
