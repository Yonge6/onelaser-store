/* The laser settings of www.1laser.com (pages/laser-cutter-engraving-settings-for-different-materials), read word for
   word into src/data/laser-settings.json, which the new settings page (src/pages/Settings.jsx) shows as it is.
   Nothing is rounded, renamed or corrected here: a typo on the live page stays a typo (report it to the team instead).
   Usage: node scripts/fetch-live-settings.mjs            → fetch the live page and write the JSON
          node scripts/fetch-live-settings.mjs page.html  → read a saved copy instead
   scripts/check-laser-settings.mjs compares the JSON with the live page (--live) and with the page the build draws. */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const LIVE_URL = "https://www.1laser.com/pages/laser-cutter-engraving-settings-for-different-materials";
export const COLUMNS = ["Thickness (mm)", "Processing", "Speed(mm/s)", "Min Power(%)", "Max Power(%)", "Air pressure value", "DPI/LENS"];

const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();

/** The live page's tabs and tables: [{ tab, materials: [{ name, rows: [[thickness, processing, speed, min, max, air, dpiLens]] }] }]. */
export function parseSettingsPage(html) {
  const start = html.indexOf('<div class="machine-table">');
  if (start < 0) throw new Error('live settings page: no <div class="machine-table"> found; the page was rebuilt, update this parser.');
  const part = html.slice(start);
  const tabs = [...part.matchAll(/<h2 class="tab-item[^"]*" data-table-id="(\d+)">([\s\S]*?)<\/h2>/g)].map((m) => ({ id: m[1], tab: decode(m[2]) }));
  const tables = new Map([...part.matchAll(/<div class="table-item[^"]*" data-table-id="(\d+)">([\s\S]*?)<\/table>/g)].map((m) => [m[1], m[2]]));
  if (!tabs.length || tabs.length !== tables.size) throw new Error(`live settings page: ${tabs.length} tabs but ${tables.size} tables.`);
  return tabs.map(({ id, tab }) => {
    const body = tables.get(id);
    const heads = [...body.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => decode(m[1]));
    if (heads.join("|") !== COLUMNS.join("|")) throw new Error(`live settings page, tab ${tab}: columns are now ${heads.join(" | ")}; update COLUMNS and the page.`);
    const materials = [];
    for (const tr of body.split("<tbody>")[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const cells = [...tr[1].matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)];
      if (cells.length === 1 && /colspan/.test(cells[0][1])) materials.push({ name: decode(cells[0][2]), rows: [] });
      else if (cells.length === COLUMNS.length && materials.length) materials.at(-1).rows.push(cells.map((c) => decode(c[2])));
      else throw new Error(`live settings page, tab ${tab}: a row with ${cells.length} cells: ${decode(tr[1]).slice(0, 80)}`);
    }
    return { tab, materials };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  const html = file ? readFileSync(file, "utf8") : await (await fetch(LIVE_URL, { headers: { "user-agent": "Mozilla/5.0" } })).text();
  const tabs = parseSettingsPage(html);
  const out = { source: LIVE_URL, read: new Date().toISOString().slice(0, 10), columns: COLUMNS, tabs };
  // one table row per line, so a change on the live page shows as one changed line
  const text = JSON.stringify(out, null, 1).replace(/\[\n\s*("(?:[^"\\]|\\.)*",?\n\s*)+\]/g, (rows) => JSON.stringify(JSON.parse(rows)));
  writeFileSync("src/data/laser-settings.json", text + "\n");
  console.log(`laser settings: ${tabs.map((t) => `${t.tab} ${t.materials.length} materials / ${t.materials.reduce((n, m) => n + m.rows.length, 0)} rows`).join(", ")}`);
}
