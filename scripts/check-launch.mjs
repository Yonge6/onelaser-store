/* Launch check of the redesign, on the store itself: opens the pages a customer reaches by their plain address (no
   "?view=") in a theme and says which already show the new design. Not part of npm run theme (it needs the store).
     node scripts/check-launch.mjs                 report for the shared draft theme (194680389666)
     node scripts/check-launch.mjs --theme <id>    another theme
     node scripts/check-launch.mjs --live          the published theme (no preview_theme_id)
     node scripts/check-launch.mjs --launched      fail unless every page is switched on (run after the launch step)
     node scripts/check-launch.mjs --self-test     the judging below on made-up answers, offline (run by npm run theme)
   Each address must end where it was asked (a redirect elsewhere, to the home page say, is a failure) and be the kind
   of page it should be (the store's own pageType: index, collection, page, product, cart).
   New page = drawn by the redesign (#os26-root). Old page = the old theme's page with the new menu and footer
   (#os26-header and #os26-layer, from snippets/os26-chrome.liquid wired into layout/theme.liquid and layout/xmas2026.liquid). */
import { COLLECTION_URL } from "../src/shopify/shop.js";

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const live = process.argv.includes("--live");
const theme = live ? null : arg("--theme") || "194680389666";
const launched = process.argv.includes("--launched");
const ORIGIN = "https://www.1laser.com";

const collections = [...new Set(Object.values(COLLECTION_URL).filter((u) => u.startsWith("/collections/")))];
/* Pages whose template is switched in the admin at the launch: address, new template, the one to go back to (docs/launch-steps.md). */
const PAGE_TEMPLATES = [
  ["/pages/sales-consultation", "os26", "sale"],
  ["/pages/financing", "os26-financing", "financing-v3"],
  ["/pages/payment-methods", "os26-payment", "payment-methods"],
  ["/pages/about-us", "os26-about", "about-us-v2"],
  ["/pages/onelaser-loan-form", "os26-loan", "ascentium-loan-form"],
  ["/pages/contact-us", "os26-contact", "contact"],
  ["/pages/after-sales-service", "os26-ticket", "after-sales-service"],
  ["/pages/laser-engraving-community", "os26-community", "community"],
  ["/pages/testimonials", "os26-stories", "user-testimonial"],
  ["/pages/onelaser-rewards", "os26-rewards", "onelaser-loyalty-program"],
  ["/pages/partners", "os26-partners", "partner"],
  ["/pages/help-me-choose", "os26-finder", "finder"],
  ["/pages/reviews", "os26-reviews", "reviews"],
];
const pages = [
  ["/", "new", "index"],
  ...collections.map((u) => [u, "new", "collection"]),
  ...PAGE_TEMPLATES.map(([path, view]) => [path, "new", "page", view]),
  // written into the draft's default templates: in place as soon as the theme is published
  ["/collections", "now", "collections"],
  ["/search", "now", "search"],
  ["/pages/there-is-no-such-page", "now", "404"],
  ["/products/vertigo-vertical-laser-engraver", "old", "product"],
  ["/cart", "old", "cart"],
  ["/pages/xmas26", "old", "page"],
];
/* What one address shows. Returns { mark, state, fail } (fail null when fine). */
export function judge({ path, want, kind, status, html, finalPath, theme, launched, view }) {
  const servedTheme = (html.match(/Shopify\.theme = \{[^}]*"id":(\d+)/) || [])[1];
  if (theme && servedTheme !== theme) return { mark: "✗", state: "other theme", fail: `served by theme ${servedTheme || "?"}, not ${theme} (preview not applied)` };
  if (status !== (kind === "404" ? 404 : 200)) return { mark: "✗", state: `HTTP ${status}`, fail: `HTTP ${status}` };
  if (finalPath !== path) return { mark: "✗", state: `ended at ${finalPath}`, fail: `redirected to ${finalPath} instead of showing ${path}` };
  const pageType = (html.match(/"pageType":"([a-z_0-9]+)"/) || [])[1];
  if (pageType !== kind) return { mark: "✗", state: `a ${pageType || "?"} page`, fail: `shows a ${pageType || "?"} page, not a ${kind} page` };
  const isNew = html.includes('id="os26-root"');
  const chrome = html.includes('id="os26-header"') && (isNew || html.includes('id="os26-layer"'));
  const state = isNew ? "new page" : chrome ? "old page, new menu" : "old page, OLD menu";
  if (!chrome) return { mark: "✗", state, fail: "the new menu and footer are missing (layout not wired to snippets/os26-chrome.liquid)" };
  if (want === "now" && !isNew) return { mark: "✗", state, fail: "still the old page: its default template in this theme is not ours" };
  if (want === "new" && !isNew) return { mark: "·", state, fail: launched ? "still the old page at its plain address" : null };
  if (want === "new" && isNew && view && !html.includes(`view: ${JSON.stringify(view)}`)) return { mark: "✗", state, fail: `drawn with another template than ${view}` };
  if (want === "old" && isNew) return { mark: "✗", state, fail: "drawn as a new page, which the redesign does not have for it" };
  return { mark: "✓", state, fail: null };
}
if (process.argv.includes("--self-test")) {
  const T = "194680389666";
  const html = (pageType, extra = "") => `Shopify.theme = {"name":"x","id":${T}} "pageType":"${pageType}" ${extra}`;
  const NEW = 'id="os26-root" id="os26-header"';
  const OLD = 'id="os26-header" id="os26-layer"';
  const cases = [
    ["new home in place", { path: "/", want: "new", kind: "index", status: 200, html: html("index", NEW), finalPath: "/" }, "✓"],
    ["collection redirected to the home page", { path: "/collections/x", want: "new", kind: "collection", status: 200, html: html("index", NEW), finalPath: "/" }, "✗"],
    ["product redirected to the home page", { path: "/products/y", want: "old", kind: "product", status: 200, html: html("index", NEW), finalPath: "/" }, "✗"],
    ["cart answers with the home page at its own address", { path: "/cart", want: "old", kind: "cart", status: 200, html: html("index", NEW), finalPath: "/cart" }, "✗"],
    ["old product page with the new menu", { path: "/products/y", want: "old", kind: "product", status: 200, html: html("product", OLD), finalPath: "/products/y" }, "✓"],
    ["old page with the old menu", { path: "/cart", want: "old", kind: "cart", status: 200, html: html("cart"), finalPath: "/cart" }, "✗"],
    ["collection not switched yet, before launch", { path: "/collections/x", want: "new", kind: "collection", status: 200, html: html("collection", OLD), finalPath: "/collections/x" }, "·"],
    ["collection not switched yet, after launch", { path: "/collections/x", want: "new", kind: "collection", status: 200, html: html("collection", OLD), finalPath: "/collections/x", launched: true }, "✗!"],
    ["404", { path: "/collections/x", want: "new", kind: "collection", status: 404, html: html("404", OLD), finalPath: "/collections/x" }, "✗"],
    ["credit application given the about us template", { path: "/pages/x", want: "new", kind: "page", status: 200, html: html("page", NEW + ' view: "os26-about"'), finalPath: "/pages/x", view: "os26-loan" }, "✗"],
    ["credit application with its own template", { path: "/pages/x", want: "new", kind: "page", status: 200, html: html("page", NEW + ' view: "os26-loan"'), finalPath: "/pages/x", view: "os26-loan" }, "✓"],
    ["a missing page shows our 404 page", { path: "/pages/x", want: "now", kind: "404", status: 404, html: html("404", NEW), finalPath: "/pages/x" }, "✓"],
    ["a missing page shows the old 404 page", { path: "/pages/x", want: "now", kind: "404", status: 404, html: html("404", OLD), finalPath: "/pages/x" }, "✗"],
    ["search still drawn the old way before launch", { path: "/search", want: "now", kind: "search", status: 200, html: html("search", OLD), finalPath: "/search" }, "✗"],
    ["published theme answered instead of the preview", { path: "/", want: "new", kind: "index", status: 200, html: html("index", NEW).replace(T, "1"), finalPath: "/" }, "✗"],
  ];
  const bad = [];
  for (const [name, c, want] of cases) {
    const r = judge({ theme: T, launched: false, ...c });
    const got = want === "✗!" ? (r.fail ? "✗!" : r.mark) : r.mark;
    if (got !== want || (want === "✗" && !r.fail) || (want !== "✗" && want !== "✗!" && r.fail)) bad.push(`${name}: got ${r.mark} (${r.fail || "no failure"}), expected ${want}`);
  }
  if (bad.length) { console.error(`scripts/check-launch.mjs judge():\n  ${bad.join("\n  ")}\nEvery address must end where it was asked and be the kind of page it should be.`); process.exit(1); }
  console.log(`launch check: judging right in ${cases.length} made-up cases`);
  process.exit(0);
}
/* The store answers a preview address with a redirect that sets the preview cookie: redirects are followed by hand so
   the cookie goes along (fetch would drop it and land on the published theme). */
const jar = new Map();
async function open(url) {
  for (let hops = 0; hops < 6; hops += 1) {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (launch check)", Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") }, redirect: "manual" });
    for (const c of r.headers.getSetCookie?.() || []) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i).trim(), kv.slice(i + 1)); }
    const to = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && to) { url = new URL(to, url).href; continue; }
    return { status: r.status, html: await r.text(), finalPath: new URL(url).pathname.replace(/(.)\/$/, "$1") };
  }
  return { status: "too many redirects", html: "", finalPath: "" };
}
const fails = [];
const rows = [];
for (const [path, want, kind, view] of pages) {
  const url = `${ORIGIN}${path}${theme ? `?preview_theme_id=${theme}` : ""}`;
  let answer = { status: 0, html: "", finalPath: "" };
  try { answer = await open(url); } catch (e) { answer.status = String(e.message || e); }
  const r = judge({ path, want, kind, view, theme, launched, ...answer });
  rows.push(`${r.mark} ${path.padEnd(58)} ${r.state}`);
  if (r.fail) fails.push(`${path}: ${r.fail}`);
}
console.log(`${live ? "published theme" : `theme ${theme}`}, plain addresses:\n  ${rows.join("\n  ")}`);
if (fails.length) { console.error(`\nLaunch check failed:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log(launched ? "\nall pages switched on" : "\n✓ = in place, · = new page not switched on yet (expected before the launch step)");
