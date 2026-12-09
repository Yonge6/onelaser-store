/* Launch check of the redesign, on the store itself: opens the pages a customer reaches by their plain address (no
   "?view=") in a theme and says which already show the new design. Not part of npm run theme (it needs the store).
     node scripts/check-launch.mjs                 report for the shared draft theme (194680389666)
     node scripts/check-launch.mjs --theme <id>    another theme
     node scripts/check-launch.mjs --live          the published theme (no preview_theme_id)
     node scripts/check-launch.mjs --launched      fail unless every page is switched on (run after the launch step)
   New page = drawn by the redesign (#os26-root). Old page = the old theme's page with the new menu and footer
   (#os26-header and #os26-layer, from snippets/os26-chrome.liquid wired into layout/theme.liquid and layout/xmas2026.liquid). */
import { COLLECTION_URL } from "../src/shopify/shop.js";

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const live = process.argv.includes("--live");
const theme = live ? null : arg("--theme") || "194680389666";
const launched = process.argv.includes("--launched");
const ORIGIN = "https://www.1laser.com";

const collections = [...new Set(Object.values(COLLECTION_URL).filter((u) => u.startsWith("/collections/")))];
const pages = [
  ["/", "new"],
  ...collections.map((u) => [u, "new"]),
  ["/pages/sales-consultation", "new"],
  ["/products/vertigo-vertical-laser-engraver", "old"],
  ["/cart", "old"],
  ["/pages/xmas26", "old"],
];
/* The store answers a preview address with a redirect that sets the preview cookie: redirects are followed by hand so
   the cookie goes along (fetch would drop it and land on the published theme). */
const jar = new Map();
async function open(url) {
  for (let hops = 0; hops < 6; hops += 1) {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (launch check)", Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") }, redirect: "manual" });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i).trim(), kv.slice(i + 1)); }
    const to = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && to) { url = new URL(to, url).href; continue; }
    return { status: r.status, html: await r.text() };
  }
  return { status: "too many redirects", html: "" };
}
const fails = [];
const rows = [];
for (const [path, want] of pages) {
  const url = `${ORIGIN}${path}${theme ? `?preview_theme_id=${theme}` : ""}`;
  let html = "";
  let status = 0;
  try { ({ status, html } = await open(url)); } catch (e) { status = String(e.message || e); }
  const servedTheme = (html.match(/Shopify\.theme = \{[^}]*"id":(\d+)/) || [])[1];
  if (theme && servedTheme !== theme) { fails.push(`${path}: served by theme ${servedTheme || "?"}, not ${theme} (preview not applied)`); continue; }
  const isNew = html.includes('id="os26-root"');
  const chrome = html.includes('id="os26-header"') && (isNew || html.includes('id="os26-layer"'));
  const state = status !== 200 ? `HTTP ${status}` : isNew ? "new page" : chrome ? "old page, new menu" : "old page, OLD menu";
  rows.push(`${want === "new" ? (isNew ? "✓" : "·") : chrome ? "✓" : "✗"} ${path.padEnd(58)} ${state}`);
  if (status !== 200) fails.push(`${path}: HTTP ${status}`);
  else if (!chrome) fails.push(`${path}: the new menu and footer are missing (layout not wired to snippets/os26-chrome.liquid)`);
  else if (want === "new" && !isNew && launched) fails.push(`${path}: still the old page at its plain address`);
}
console.log(`${live ? "published theme" : `theme ${theme}`}, plain addresses:\n  ${rows.join("\n  ")}`);
if (fails.length) { console.error(`\nLaunch check failed:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log(launched ? "\nall pages switched on" : "\n✓ = in place, · = new page not switched on yet (expected before the launch step)");
