// Reads National Closet's orders from the Closet Parts dealer account (Allmoxy).
// Run it in a Chrome tab signed in at https://orders.closetparts.com/orders/
// (Claude in Chrome → javascript_tool, the whole file as the code). It leaves
// the result in window.__cpSync as JSON and returns its length; read it back in
// pieces of 900 characters (window.__cpSync.slice(0, 900), …) because the tool
// cuts a returned string at 1,000. Then: node tools/crm/closetparts.mjs ingest <file> --apply.
//
// Only orders billed to Terry McCarthy (8147 Heirloom Blvd) are kept (Michael,
// 2026-12-21: "Only Terry's 8"); the July–October orders billed to Michael stay out.
// Each order: [order #, name, status, date ordered, ship date, total cents, still owed cents].
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const text = async (path) => {
    const r = await fetch(path, { credentials: "include" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return new DOMParser().parseFromString(await r.text(), "text/html").body.innerText.replace(/\s+/g, " ");
  };
  const cents = (s) => Math.round(Number(String(s || "0").replace(/[$,]/g, "")) * 100);
  const ymd = (mdY) => { const m = String(mdY || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (!m) return null; const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`; };

  // 1. Every order on the list: no status filter, 100 rows.
  if (!location.pathname.startsWith("/orders")) throw new Error("open https://orders.closetparts.com/orders/ first");
  const clear = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Clear All");
  if (clear) { clear.click(); await sleep(2500); }
  const sel = [...document.querySelectorAll("select")].find((s) => [...s.options].some((o) => o.text.trim() === "100"));
  if (sel) { sel.value = [...sel.options].find((o) => o.text.trim() === "100").value; sel.dispatchEvent(new Event("change", { bubbles: true })); if (window.jQuery) window.jQuery(sel).trigger("change"); await sleep(3000); }
  const rows = {};
  for (const a of document.querySelectorAll("a")) {
    const m = a.pathname.match(/^\/orders\/(\d+)\/$/);
    if (!m || rows[m[1]]) continue;
    const tr = a.closest("tr"); if (!tr) continue;
    const cells = [...tr.querySelectorAll("td")].map((td) => td.innerText.trim());
    rows[m[1]] = { ship: ymd(cells.find((c) => /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(c))), status: (cells[cells.length - 1] || "").split(/\s/)[0] };
  }
  const ids = Object.keys(rows);
  if (!ids.length) throw new Error("no orders on the list: is the tab signed in?");

  // 2. What is still owed: the company page's Outstanding Invoices.
  const co = await text("/accounts/companies/922/");
  const owed = {};
  const block = co.slice(co.indexOf("Outstanding Invoices"), co.indexOf("Quick Pay"));
  for (const m of block.matchAll(/(\d{5}) .*? \w[\w ]*? \w{3} \d{1,2}, \d{4} \d+ \$([\d,.]+) \$([\d,.]+) \$([\d,.]+)/g)) owed[m[1]] = cents(m[4]);

  // 3. Each order's invoice page: name, date ordered, total, who it is billed to.
  const out = [];
  for (const id of ids) {
    const d = await text(`/orders/output/${id}/2/`);
    const g = (re) => (d.match(re) || [])[1] || "";
    const billTo = g(/Bill To: (.*?) Ship To/);
    if (!/MCCARTHY|HEIRLOOM/i.test(billTo)) continue;
    const name = g(/Order Name: (.*?) Order Status/);
    if (!name) continue;
    out.push([+id, name, g(/Order Status: (\S+)/) || rows[id].status, ymd(g(/Date Ordered: (\S+)/)),
      /shipped/i.test(rows[id].status) ? rows[id].ship : null, cents(g(/Order Totals.*Total: (\$[\d,.]+)/)), owed[id] || 0]);
  }
  window.__cpSync = JSON.stringify({ read_at: new Date().toISOString(), orders_listed: ids.length, owed_total_cents: Object.values(owed).reduce((s, c) => s + c, 0), orders: out });
  return window.__cpSync.length;
})();
