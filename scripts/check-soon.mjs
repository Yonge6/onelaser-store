/* A machine of COMING_SOON (src/data/site.js) cannot be bought anywhere (the user, 12-22: "XRF gen2 不能加购不能下单 按钮上写敬请期待吧"):
   the cards' button and the store cart's add, the theme's own product page, the buy bar, the assistant's answers. */
import { build } from "esbuild";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Liquid } from "liquidjs";
import { COMING_SOON as NOT_YET } from "../src/data/site.js";

const out = join(tmpdir(), `os26-soon-${process.pid}.mjs`), fails = [], read = (f) => readFileSync(f, "utf8");
await build({ stdin: { contents: `
  import { createElement } from "react"; import { renderToStaticMarkup } from "react-dom/server"; import { AddButton } from "./src/components/ui.jsx";
  export { COMING_SOON } from "./src/data/site.js"; import { CartProvider } from "./src/cart.jsx";
  export const button = (product, option) => renderToStaticMarkup(createElement(CartProvider, null, createElement(AddButton, { product, option })));`, resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", jsx: "automatic", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
try {
  const { COMING_SOON, button } = await import(pathToFileURL(out));
  const v = (id) => ({ id, title: `${id}W`, price: 5999, compareAt: null, available: true });
  const product = (handle, n) => ({ handle, name: "XRF™ Gen2", kind: "machine", series: "xrf", images: [], specs: {}, price: 5999, priceVaries: n > 1, available: true, variants: [v("38"), v("70")].slice(0, n) });
  const engine = new Liquid(), snippet = engine.parse(read("shopify-theme/snippets/os26-soon.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, ""));
  const soon = async (handle) => (await engine.render(snippet, { p: { handle } })).trim();
  for (const h of COMING_SOON) {
    for (const [p, o] of [[product(h, 2)], [product(h, 1)], [product(h, 2), v("70")]]) { const b = button(p, o); if (!/^<span[^>]*><button[^>]* disabled=""[^>]*>Coming soon<\/button><\/span>$/.test(b)) fails.push(`${h}: a card's button must read "Coming soon" and be off: ${b}`); }
    if (await soon(h) !== "soon") fails.push(`${h}: snippets/os26-soon.liquid does not know it; run npm run theme`);
  }
  for (const h of ["onelaser-xrf-desktop-laser-machine", "gen2", ""]) { if (await soon(h) !== "") fails.push(`snippets/os26-soon.liquid takes "${h}" for a machine not for sale yet`); }
  if (/disabled=""|Coming soon/.test(button(product("onelaser-xrf-desktop-laser-machine", 2)))) fails.push("a machine that is for sale lost its Add button");
  /* The store itself marks it as not to be bought since 12-22: the cards still say "Coming soon", never "Sold out". */
  for (const f of ["src/components/ui.jsx", "src/pages/Collection.jsx"]) for (const l of read(f).split("\n")) if (/!(product|sale)\.available/.test(l) && /"(Sold [Oo]ut|Out of stock)"/.test(l) && !/soon\(product\.handle\) \? (t\()?"Coming soon"/.test(l)) fails.push(`${f}: a machine not for sale yet would be called sold out: ${l.trim().slice(0, 120)}`);
} finally { rmSync(out, { force: true }); }

/* Which product a page is about: read in one place (src/shopify/handle.js; pdp.js, a plain script, carries the same line), so that a draft product
   previewed at /products_preview is that product everywhere: its assistant, comparison and words (gpt-review 12-24, blocked). */
{
  const { productHandle } = await import("../src/shopify/handle.js"), pdp = read("src/shopify/pdp.js"), from = pdp.indexOf("  const pageAt = "), to = pdp.indexOf("\n  const needs = ", from);
  const inPdp = from < 0 || to < 0 ? () => "" : new Function("location", "document", `${pdp.slice(from, to)}\nreturn handleNow;`), was = [globalThis.window, globalThis.document];
  for (const [path, canonical, want, onPage] of [["/products/cobra-10", "", "cobra-10"], ["/en-ca/collections/all/products/cobra-10", "", "cobra-10"], ["/products_preview", "https://www.1laser.com/products/cobra-galvo", "cobra-galvo"], ["/products_preview", "", "cobra-galvo", "/products/cobra-galvo"], ["/products_preview", "https://www.1laser.com/products_preview", "cobra-galvo", "/products/cobra-galvo"], ["/products_preview", "https://www.1laser.com/", "cobra-galvo", "/products/cobra-galvo"], ["/products_preview", "", ""], ["/collections/machines", "https://www.1laser.com/products/x", ""], ["/", "", ""]]) {
    const loc = { pathname: path }, doc = { querySelector: (s) => (/canonical/.test(s) ? canonical && { href: canonical } : onPage && { dataset: { url: onPage } }) || null };
    globalThis.window = { location: loc }; globalThis.document = doc;
    for (const [where, got] of [["src/shopify/handle.js", productHandle()], ["src/shopify/pdp.js", inPdp(loc, doc)]]) if (got !== want) fails.push(`${where}: at ${path} the product is "${want}", it said "${got}"`);
  }
  [globalThis.window, globalThis.document] = was;
  for (const f of ["src/shopify/entry.jsx", "src/shopify/pagetext.js", "src/lib.js", "src/components/Assistant.jsx"]) if (/pathname\.(?:match|endsWith)\([^\n]*products/.test(read(f)) || !/productHandle\(\)/.test(read(f))) fails.push(`${f}: ask productHandle() (src/shopify/handle.js) which product the page is about`);
}
/* The Cobra Galvo's buy box with x for the numbers the team owes (the user, 12-24: "售价 你用 xxxx 代替"): in the draft only, only while it is not for
   sale and has no price; the live theme and a machine with a price never show an x. The snippet is run for real. */
{
  const engine = new Liquid({ strictFilters: false }), GALVO = "cobra-galvo-fiber-laser-marking-machine", src = read("shopify-theme/snippets/os26-pdp.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "")
    .replace(/\{%- render 'os26-soon', p: product -%\}/g, "{{ soon }}").replace(/\{%- render [^%]*-%\}/g, "");
  for (const f of ["money", "payment_type_svg_tag", "t"]) engine.registerFilter(f, (x) => (f === "money" ? `$${x / 100}` : String(x)));
  const box = (soon, role, price, handle = GALVO) => engine.parseAndRender(src, { soon, theme: { role }, product: { handle, title: "OneLaser Cobra™ Galvo - Desktop", price, variants: [{}, {}], selected_or_first_available_variant: { price } }, routes: { root_url: "/" }, shop: { enabled_payment_types: ["visa"] } });
  if (!/elsif os26_unpriced and theme\.role != 'main' and product\.handle contains 'cobra-galvo' -%\}\s*\{%- comment[^\n]*\n\s*<span class="os26-opt-price">\$x,xxx/.test(read("theme-patches/product-variant-options.liquid")) || (read("theme-patches/product-variant-options.liquid").match(/x,xxx/g) || []).length !== 1) fails.push("product-variant-options.liquid: the x beside a version stands only in the draft, for the Cobra Galvo without a price");
  // its price of 0 is no gift: "free" on the page hides the cards that are taken and the loans (gpt-review 12-24, blocked: "Safe & Secure Checkout" was there and could not be seen)
  if (!/price_max == 0 and product\.type != 'Laser' %\} os26-free/.test(read("theme-patches/main-product.liquid"))) fails.push("main-product.liquid: a machine without a price is not a free product (os26-free)");
  const X = /x,xxx|\$xxx|\bxx\b/;
  const now = await box("soon", "unpublished", 0);
  for (const part of ["Final Price", "$x,xxx", "MSRP", "Shipping &amp; delivery", "Cost to get up and running", "/mo. for 24 months", "Safe &amp; Secure Checkout", 'class="os26-bar"', "disabled>Coming soon"]) if (!now.includes(part)) fails.push(`snippets/os26-pdp.liquid: the Cobra Galvo's buy box in the draft lacks "${part}"`);
  for (const [why, args] of [["the live theme", ["soon", "main", 0]], ["a machine with a price", ["soon", "unpublished", 299900]], ["a machine for sale", ["", "unpublished", 299900]], ["a machine for sale in the live theme", ["", "main", 0]], ["another machine", ["soon", "unpublished", 0, "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube"]]])
    if (X.test(await box(...args))) fails.push(`snippets/os26-pdp.liquid: ${why} shows an x for a number (os26_draft)`);
}
/* "What owners say" stands in an empty place that sections/os26-pdp-highlights.liquid draws; hide_owners leaves it out (the user, 12-24: the Cobra Galvo
   has no owners yet). The section's own line runs for real. */
{
  const line = read("shopify-theme/sections/os26-pdp-highlights.liquid").split("\n").filter((l) => l.includes('<div id="os26-revs">'));
  if (line.length !== 1) fails.push("os26-pdp-highlights.liquid: the place of the owners' reviews (os26-revs) stands on one line of its own");
  else for (const [settings, want] of [[{ anchor: "" }, true], [{ anchor: "", hide_owners: false }, true], [{ anchor: "", hide_owners: true }, false], [{ anchor: "More-features" }, false], [{ anchor: "More-features", hide_owners: true }, false]])
    if (/os26-revs/.test(await new Liquid().parseAndRender(line[0], { section: { settings } })) !== want) fails.push(`os26-pdp-highlights.liquid with ${JSON.stringify(settings)}: the owners' reviews must ${want ? "have" : "not have"} their place`);
}
/* The same x in the spec list (scripts/pdp-plans.py, "Machine & electrical"): a machine that is for sale has none left, and the live theme never
   prints such a row, with or without scripts. The theme does not read the words for it: a rule on the words let "x V", then "68x.0 mm" through and
   hid "x64" (gpt-review 12-24, three rounds). A row with an owed number is TICKED (os26_owed; pdp-plans.py writes it with owed()), and the tick
   alone decides. Here: the theme's own lines run for real, and tick and x are kept together in every machine template. */
{
  const GALVO = "product.cobra-galvo.json", HANDLE = "cobra-galvo-fiber-laser-marking-machine";
  const src = read("theme-patches/Product-specs-accordion.liquid"), list = src.slice(src.indexOf('<div class="spec-accordion-list">'), src.indexOf("<style>")), lines = new Liquid({ strictFilters: true }).parse(list);
  const printed = async (rows, role, handle = HANDLE) => {
    const blocks = [{ type: "group", settings: { group_title: "Machine & electrical" } }, ...rows.map((r, i) => ({ type: "row", settings: { value_note: "", ...r, label: `#${i}` } }))];
    return new Set(((await new Liquid({ strictFilters: true }).render(lines, { theme: { role }, product: { handle }, section: { blocks, settings: {} } })).match(/class="spec-label">#\d+/g) || []).map((x) => +x.split("#")[1]));
  };
  const rows = [{ value: "xx lb", os26_owed: true }, { value: "62 lb (28 kg)" }, { value: "Windows (x64), macOS" }, { value: "15.7 × 12.2 × 27 in", value_note: "400 × 310 × 68x.0 mm", os26_owed: true }, { value: "15.7 × 12.2 × 27 in", value_note: "400 x 310 x 686 mm" }, { value: "IPX4", os26_owed: false }, { value: "3x faster than glass" }];
  for (const handle of [HANDLE, "hydra-9-gen-2-70w-rf-co2-dual-laser-machine"]) {
    const live = await printed(rows, "main", handle), draft = await printed(rows, "unpublished", handle);
    rows.forEach((r, i) => { if (live.has(i) === !!r.os26_owed) fails.push(`Product-specs-accordion.liquid, live theme, ${handle}: the row "${r.value}${r.value_note ? ` | ${r.value_note}` : ""}" is ${r.os26_owed ? "ticked as owed and still printed" : "not ticked and left out"}; only the tick (block.settings.os26_owed) decides`); });
    if (draft.size !== rows.length) fails.push("Product-specs-accordion.liquid: the draft must print every row, the ticked ones too");
  }
  if (/os26_v\b|os26_words|os26_marks/.test(src)) fails.push("Product-specs-accordion.liquid reads the words of a row again to find an owed number: only the tick os26_owed decides (see the note above)");
  if (!/"type": "checkbox",\s*"id": "os26_owed",[^}]*"default": false/.test(src)) fails.push("Product-specs-accordion.liquid: the row block needs its checkbox os26_owed (default false) in the schema");
  if (!/class owed\(tuple\):/.test(read("scripts/pdp-plans.py")) || !/if isinstance\(row, PLANS\.owed\):[^\n]*\n\s*spec\["blocks"\]\["row_%d_%d" % \(g, r\)\]\["settings"\]\["os26_owed"\] = True/.test(read("scripts/pdp-templates.py"))) fails.push("pdp-plans.py owed() and pdp-templates.py: a row written with owed() must get the tick os26_owed in its template");
  /* Tick and x together, by ONE rule (shape), read in the value and in its note. A row in which it finds an owed number needs the tick; a ticked
     row in which it finds none would hide a real number on the live site. Rows are told by their type: one without a label counts too.
     An owed number is: "xx"; a lone x where a number stands (before a unit, among the × of a size, before or after another x, alone); an x
     inside a number ("6x lb", "68x.0 mm", "2x0V"). Not one: the "by" of a size between two numbers ("400 x 310", "400x310"), x64, IPX4, X-axis,
     "3x faster". */
  const UNIT = "(?:v|w|kw|va|a|lbs?|kg|in|mm|cm|ft|hz|khz|%)";
  const shape = (b) => { const t = `${b.value || ""} | ${b.value_note || ""}`.replace(/<[^>]+>/g, " ").replace(/[″"]/g, " in ").toLowerCase();
    return /xx/.test(t)
      || new RegExp(`(^|[^a-z0-9])x\\s*${UNIT}(?![a-z0-9])`).test(t)            // x V, xA, x lb
      || /[×*]\s*x(?![a-z0-9])/.test(t) || /(^|[^a-z0-9])x\s*[×*]/.test(t)      // 15.7 × x × 27
      || /(^|[^a-z0-9])x\s+x(?![a-z0-9])/.test(t)                                // 400 x x 686
      || /(^|\|)\s*x\s+\d/.test(t) || /(^|\|)\s*x\s*(\||$)/.test(t)              // x 310 x 686, a lone x
      || new RegExp(`\\dx\\s*${UNIT}(?![a-z0-9])`).test(t)                       // 6x lb, 2xkg, 22xV, 6x mm
      || /\dx[.,]\d/.test(t)                                                      // 68x.0, 2x.5
      || /\dx\d+\s*(?:v|w|kw|va|a|lbs?|kg|hz|khz)(?![a-z0-9])/.test(t); };       // 2x0V: no size ends in a volt
  for (const [v, want, note] of [["xx lb", true], ["X lb", true], ["xV", true], ["110 V (xA)", true], ["x", true], ["x × x × x in", true], ["15.7 × x × 27 in", true], ["400 × 310 × x mm", true],
    ["6x lb", true], ["62 lb", true, "2xkg"], ["62 lb", true, "2x.5 kg"], ["15.7 × 12.2 × 27 in", true, "400 × 310 × 68x.0 mm"], ["15.7 × 12.2 × 27 in", true, "400 x 310 x 6x mm"], ["15.7 × 12.2 × 27 in", true, "400 x x 686 mm"], ["15.7 × 12.2 × 27 in", true, "x 310 x 686 mm"],
    ["110V 60Hz / 22xV 50Hz", true], ["110V 60Hz / 220V 5xHz", true], ["110V / 2x0V", true], ["XXXW", true], ["62 lb", true, "xx kg"],
    ["Windows (x64), macOS", false], ["IPX4", false], ["400 x 310 x 686 mm", false], ["15.7 × 12.2 × 27 in", false, "400 x 310 x 686 mm"], ["15.7 × 12.2 × 27 in", false, "400x 310x 686 mm"], ["15.7 × 12.2 × 27 in", false, "400 x310 x686mm"], ["400x310x686mm, 110 V", false],
    ['15.7" x 12.2" x 27"', false], ["15.7 in x 12.2 in x 27 in", false], ["X-axis, fixed", false], ["All-steel wheels on X and Y", false], ["3x faster than glass", false], ["Up to 500.5 W", false], ["1.2 kW", false, "Max. load, 2 axes"], ["110V 60Hz / 220V 50Hz", false], ["AC 100–240 V", false]])
    if (shape({ value: v, value_note: note }) !== want) fails.push(`check-soon.mjs shape(): "${v}${note ? ` | ${note}` : ""}" is ${want ? "an owed number" : "a real value"} and is taken for the other`);
  /* The four figures the Cobra Galvo page still owes: each row is there, and is either ticked or a number with its unit ("62" alone, or an empty
     value, is no figure). */
  const REAL = { "Machine size": /^\d[\d.]* × \d[\d.]* × \d[\d.]* in\b/, "Net weight": /^\d[\d.,]* lb\b/, "Power supply": /^(AC )?\d[\d–-]* ?V\b/, "Power consumption": /^(Up to )?\d[\d,]*(\.\d+)? ?k?W\b/ };
  for (const [label, v, want] of [["Machine size", "15.7 × 12.2 × 27 in (400 × 310 × 686 mm)", true], ["Net weight", "62 lb (28 kg)", true], ["Power supply", "110V 60Hz / 220V 50Hz", true], ["Power supply", "AC 100–240 V", true], ["Power consumption", "Up to 500 W", true], ["Power consumption", "1,200 W", true], ["Power consumption", "1.2 kW", true],
    ["Net weight", "62", false], ["Power consumption", "500", false], ["Power supply", "", false], ["Machine size", "15.7 × 12.2 in", false]]) if (REAL[label].test(v) !== want) fails.push(`check-soon.mjs REAL: "${label}: ${v}" is ${want ? "a full figure" : "no full figure"} and is taken for the other`);
  const judge = (name, all) => { // the problems of one template's spec rows
    const out = [], say = (b) => `"${b.label || "(no label)"}: ${b.value}${b.value_note ? ` | ${b.value_note}` : ""}"`;
    for (const b of all) {
      if (shape(b) && !b.os26_owed) out.push(`theme-patches/${name}: ${say(b)} holds an x for a number and is not ticked: the live site would print it. Write the row with owed() in scripts/pdp-plans.py`);
      if (b.os26_owed && !shape(b)) out.push(`theme-patches/${name}: ${say(b)} is ticked as owed and holds no owed number: the live site would hide a real figure. Write it as a plain row in scripts/pdp-plans.py`);
    }
    if (name === GALVO) for (const [label, re] of Object.entries(REAL)) {
      const b = all.find((x) => x.label === label);
      if (!b) out.push(`theme-patches/${name}: the spec list has no row "${label}"`);
      else if (!b.os26_owed && !shape(b) && !re.test(b.value || "")) out.push(`theme-patches/${name}: ${say(b)} needs its number and its unit (as "${{ "Machine size": "15.7 × 12.2 × 27 in", "Net weight": "62 lb", "Power supply": "110 V", "Power consumption": "500 W" }[label]}"), or stays owed()`);
    }
    return out;
  };
  { // judge() itself, on rows as the reviews named them
    const base = [["Machine size", "15.7 × 12.2 × 27 in"], ["Net weight", "62 lb"], ["Power supply", "110 V"], ["Power consumption", "500 W"]].map(([label, value]) => ({ label, value, value_note: "" }));
    const swap = (label, more) => base.map((b) => (b.label === label ? { ...b, ...more } : b));
    for (const [what, rows, bad] of [["four real figures", base, 0], ["6x lb without a tick", swap("Net weight", { value: "6x lb" }), 1], ["68x.0 mm in a note, without a tick", swap("Machine size", { value_note: "400 × 310 × 68x.0 mm" }), 1],
      ["a weight without its unit", swap("Net weight", { value: "62" }), 1], ["an empty voltage", swap("Power supply", { value: "" }), 1], ["a row gone", base.slice(1), 1],
      ["a tick left on a real size whose note says 400 x 310 x 686 mm", swap("Machine size", { value_note: "400 x 310 x 686 mm", os26_owed: true }), 1], ["an owed row, ticked", swap("Net weight", { value: "xx lb", os26_owed: true }), 0],
      ["a row without a label that holds xx lb", [...base, { label: "", value: "xx lb" }], 1], ["x64 in another row", [...base, { label: "Computer", value: "Windows (x64), macOS" }], 0]])
      if (judge(GALVO, rows).length !== bad) fails.push(`check-soon.mjs judge(): ${what} gives ${judge(GALVO, rows).length} problem(s), expected ${bad}: ${judge(GALVO, rows).join(" / ").slice(0, 200)}`);
  }
  for (const name of readdirSync("theme-patches").filter((f) => /^product\..*\.json$/.test(f))) {
    const all = Object.values(JSON.parse(read(`theme-patches/${name}`).replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections).filter((s) => s.type === "Product-specs-accordion").flatMap((s) => Object.values(s.blocks)).filter((b) => b.type === "row").map((b) => b.settings);
    fails.push(...judge(name, all));
    const left = all.filter((b) => b.os26_owed).map((b) => b.label || b.value);
    if (left.length && !(name === GALVO && NOT_YET.includes(HANDLE))) fails.push(`theme-patches/${name}: ${left.join(", ")} still owed (an x for the number); ask the team for the numbers (scripts/pdp-plans.py) before the machine goes on sale`);
    if (name === GALVO) console.log(`Cobra Galvo, figures still open: ${left.join(", ") || "none"}`);
  }
  if (!/class="spec-value-main">\{\{ block\.settings\.value \}\}</.test(src)) fails.push("Product-specs-accordion.liquid: the value stands alone in .spec-value-main; a closed group shows it without its note");
  if (!/v\.querySelector\("\.spec-value-main"\) \|\| v\)\.textContent/.test(read("src/shopify/pdp.js"))) fails.push('pdp.js: a closed spec group must read .spec-value-main ("Class 4Laser goggles required" ran together)');
  { const js = read("src/shopify/pdp.js"); if ((js.match(/variant-selects input:checked/g) || []).length !== 1 || !/const chosen = \(\) => \[\.\.\.box\.querySelectorAll\("variant-selects input:checked, variant-selects option:checked"\)\]/.test(js)) fails.push("src/shopify/pdp.js: ask chosen() for the version ticked now; it reads buttons and drop-down lists alike"); }
  if (!/id="price-os26-draft"/.test(read("shopify-theme/snippets/os26-pdp.liquid")) || !/const unpriced = \(\) => !!document\.getElementById\("price-os26-draft"\);/.test(read("src/shopify/pdp.js"))) fails.push("pdp.js: the x in \"What you need to run it\" must hang on the draft's own price box (#price-os26-draft)");
}
/* A machine of HIDDEN has no card anywhere, the one without a price (teaser) neither (gpt-review 12-24, blocked). */
if (!/return to && x && soon\(handle\) && !HIDDEN\.includes\(handle\) \?/.test(read("src/lib.js"))) fails.push("src/lib.js teaser(): a machine of HIDDEN must have no card on the home page either (!HIDDEN.includes(handle))");
/* A product that cannot be found (a draft) is an empty one in Liquid: it must leave nothing behind, or the page's whole script stops (12-24). */
{
  const got = await new Liquid().parseAndRender(read("shopify-theme/snippets/os26-product-data.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "").replace(/\{%- render [^%]*-%\}/g, ""), { p: { id: "", handle: "", title: "", type: "", variants: [] }, kind: "machine" });
  if (got.trim()) fails.push(`snippets/os26-product-data.liquid writes a line for a product that is not there: ${got.trim()}; keep "or p.id == blank" in its unless`);
}
/* The listing page as the store draws it, before any script: the same rule there (gpt-review 12-24, blocked: "$0" until the script ran). Run for real,
   with a machine without a price, one with a price, and a free product that is no machine. */
{
  const src = read("shopify-theme/sections/os26-collection.liquid"), cards = src.slice(src.indexOf("{%- capture os26_cards -%}"), src.indexOf("{%- endcapture -%}\n{%- if collection.handle") + "{%- endcapture -%}".length)
    .replace(/\{%-? render 'os26-list-price', p: p -?%\}/g, "{{ p.price }}").replace(/\{%-? render [^%]*-?%\}/g, "");
  const item = (handle, type, price, variants = [{ price, available: false }]) => ({ handle, type, price, variants, title: handle, url: "/p", available: false }), engine = new Liquid(); for (const x of ["image_url", "money"]) engine.registerFilter(x, () => "");
  const got = await engine.parseAndRender(`{%- assign os26_shown = 0 -%}{%- assign os26_has = ',' -%}${cards}{{ os26_cards }}|{{ os26_shown }}`, { collection: { handle: "machines", products: [item("unpriced", "Laser", 0), item("priced", "Laser", 100), item("free", "Consultation", 0), item("halfpriced", "Laser", 0, [{ price: 0, available: false }, { price: 699900, available: true }])] } }); // halfpriced: the one that can be bought has a price
  if (/unpriced/.test(got) || !/>priced</.test(got) || !/>free</.test(got) || !/>halfpriced</.test(got) || !got.trim().endsWith("|3")) fails.push(`sections/os26-collection.liquid: a machine without a price must be left out of the cards and of their number, everything else stays: ${got.replace(/\s+/g, " ").slice(-300)}`);
}
{ // a machine stays one in a list of accessories: only machines are left out for want of a price (gpt-review 12-24, blocked)
  const src = read("shopify-theme/snippets/os26-product-data.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "").replace(/\{%- render [^%]*-%\}/g, "");
  for (const [type, want] of [["Laser", "machine"], ["Rotary", "accessory"]]) { const got = await new Liquid().parseAndRender(src, { p: { id: 1, handle: "x", title: "x", type, available: true, variants: [{ id: 1, title: "x", price: 0, available: true }] }, kind: "accessory" }); if (!got.includes(`k:"${want}"`)) fails.push(`snippets/os26-product-data.liquid: a product of type "${type}" in a list of accessories must be "${want}": ${got}`); }
}
/* A machine without a price is in no list, card or answer, and its choices show no "$0"; any other product keeps its price, 0 too (gpt-review 12-24, blocked). */
if (!/const unpriced = \(p\) => p\.kind === "machine" && !\(p\.price > 0\);/.test(read("src/lib.js")) || !/\.filter\(\(p\) => !unpriced\(p\) && /.test(read("src/lib.js"))) fails.push('src/lib.js: a machine whose price is 0 must stay out of the catalog, every card would say "$0"');
{
  // every price the choices can print, the package prices of a second option too, waits for it (gpt-review 12-24, blocked)
  const opts = read("theme-patches/product-variant-options.liquid"), bare = opts.replace(/\{%-? comment -?%\}[\s\S]*?\{%-? endcomment -?%\}/g, "").replace(/\{%- unless os26_unpriced -%\}[\s\S]*?\{%- endunless %\}/g, "").replace(/\{%-? if [^%]*os26_unpriced == false -?%\}[\s\S]*?\{%-? endif -?%\}/g, "").replace(/data-price="[^"]*"/g, "");
  if (/\| money/.test(bare)) fails.push(`product-variant-options.liquid prints a price without asking os26_unpriced: ${/[^\n]*\| money[^\n]*/.exec(bare)[0].trim()}`);
  if (opts.indexOf("assign os26_unpriced = false") > opts.indexOf("for value in option.values")) fails.push("product-variant-options.liquid: os26_unpriced is worked out before the choices, not inside one of them");
  const lines = (/\{%- assign os26_unpriced = false -%\}\n[^\n]*/.exec(read("theme-patches/product-variant-options.liquid")) || [""])[0].replace("render 'os26-soon', p: product", "echo soon");
  for (const [price, soon, want] of [[0, "soon", "true"], [0, "", "false"], [100, "soon", "false"], [100, "", "false"]]) { const got = (await new Liquid().parseAndRender(`${lines}{{ os26_unpriced }}`, { product: { price }, soon })).trim(); if (!lines || got !== want) fails.push(`product-variant-options.liquid: price ${price}, ${soon || "for sale"}: hidden "${got}", expected "${want}"`); }
}
if (!/act\(papers \|\| tileLink\(\/#Specs\$\/\)/.test(read("src/shopify/pdp.js"))) fails.push('src/shopify/pdp.js: a machine without a brochure loses its "See All Specs" button in the buy area');
if (!/findProducts\(products\.filter\(\(p\) => !soon\(p\.handle\)\)/.test(read("src/components/Chrome.jsx"))) fails.push("src/components/Chrome.jsx: the search box never suggests a machine not for sale yet (it is unlisted: the store's own search has it not)");
/* The home page's card, in the browser and as the theme draws it ahead of time: its price, no payment plan (gpt-review 12-22). */
{
  const home = read("src/pages/Home.jsx");
  if (!/\{p\.kind === "machine" && !soon\(p\.handle\) && \([^\n]*\n\s*<p className="ih-card-monthly">/.test(home) || home.split("ih-card-monthly").length !== 2) fails.push('src/pages/Home.jsx: a card shows monthly payments only behind !soon(p.handle)');
  if (!home.includes('data-os26-kind={soon(p.handle) ? "soon" : p.kind}')) fails.push('src/pages/Home.jsx: the card drawn ahead of time must not ask for the monthly line of a machine not for sale yet (data-os26-kind)');
}

/* The assistant, in the store: the machine comes from the store's own data (mergeLive), two powers at two prices, with a crossed-out
   price, so nothing here is kinder than the real page (gpt-review 12-22: a lease was offered, "70W" got the 38W price, 1-year warranty). */
const bundled = await build({ stdin: { contents: 'export { normalize, reply } from "./src/components/Assistant.jsx"; export { quickAnswers } from "./src/components/answers.js"; export { byHandle, products } from "./src/lib.js"; import { createElement } from "react"; import { renderToStaticMarkup } from "react-dom/server"; import { CartProvider } from "./src/cart.jsx"; import * as S from "./src/pages/Supply.jsx"; export const supplyPage = (handle) => renderToStaticMarkup(createElement(CartProvider, null, createElement(S.default || S.Supply, { handle }))); export { COMING_SOON } from "./src/data/site.js";', resolveDir: process.cwd(), loader: "js" }, bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic", logLevel: "error", define: { __OS26_SHOP__: "true", "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".svg": "empty", ".css": "empty" }, banner: { js: `import { createRequire } from "node:module"; const require = createRequire(${JSON.stringify(join(process.cwd(), "package.json"))});` } });
const withHidden = (list) => { const out = bundled.outputFiles[0].text.replace(/\bHIDDEN = \[[^\]]*\];/, `HIDDEN = ${JSON.stringify(list)};`); if (!out.includes(`HIDDEN = ${JSON.stringify(list)};`)) throw new Error("src/data/site.js: HIDDEN is gone"); return out; };
/* Twice: with the store refusing the order (as now) and with its stock opened again before COMING_SOON is emptied. */
for (const open of [false, true]) {
  const GEN2 = "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", live = {};
  for (const p of JSON.parse(read("src/data/catalog.json")).products) live[p.handle] = { t: p.title, k: p.kind, a: true, v: p.variants.map((x) => [x.id, x.title || "Default Title", x.price * 100, (x.compareAt || 0) * 100, true]) };
  live[GEN2] = { t: "OneLaser XRF Gen2 – 38W/70W RF Desktop Laser Engraver/Cutter", k: "machine", a: open, v: [["1", "38W", 599900, 699900, open], ["2", "70W", 799900, 899900, open]] };
  const store = { getItem: () => null, setItem() {}, removeItem() {} }, el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {}, append() {}, addEventListener() {} });
  globalThis.window = Object.assign(globalThis, { __OS26__: { cart: {}, live }, history: {}, location: { pathname: "/", search: "", hostname: "x", href: "https://x/" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
  for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, k, { value: store, configurable: true });
  globalThis.document = { documentElement: { ...el(), lang: "en" }, body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
  const { COMING_SOON, byHandle, products, normalize, quickAnswers, reply, supplyPage } = await import(`data:text/javascript;base64,${Buffer.from(`${withHidden([])}\n// ${open}`).toString("base64")}`);
  const gen2 = byHandle[GEN2], cobra = Object.values(byHandle).find((p) => p.kind === "machine" && /Cobra.*10/.test(p.name));
  if (COMING_SOON.includes(GEN2)) {
    const ask = (q, on = gen2) => { const a = reply(normalize(q), on) || {}; return [JSON.stringify(a), a]; };
    const SOLD = /installment|loans?\b|lease|on sale|savings|by freight/i, NOT = "can't be ordered yet";
    for (const q of ["how much is it", "How much is the XRF Gen2?", "can I buy it now", "Can I order it?", "Can I place an order for the XRF Gen2?", "How do I place an order?", "when does it ship", "When will it be available?", "monthly payments", "Can I pay monthly?", "Can I lease it?", "Is XRF Gen2 eligible for ClickLease?", "Do you take Affirm?", "Can I use Klarna?", "Do you offer financing?", "Can I get a loan for this?", "is it on sale?", "Do you have any discounts?", "any deals?", "Any promotions?", "Is there a coupon?", "Black Friday price?", "add to cart", "多少钱", "可以分期吗", "现在能下单吗", "什么时候开售", "什么时候发货", "いつ発売", "¿Puedo comprar?", "Kann ich kaufen?"]) {
      const [a] = ask(q);
      if (!a.includes(NOT) || SOLD.test(a)) fails.push(`the assistant answers "${q}" as if XRF Gen2 were for sale: ${a.slice(0, 220)}`);
    }
    for (const [q, want] of [["Can I return my order?", /30 days/], ["What is the warranty?", /3-year mechanical/], ["Where is my order?", /order/i], ["I already ordered one, when does it ship?", /./], ["Can I cancel my order?", /cancel/i], ["How much is the rotary?", /rotary/i], ["How much is shipping?", /freight/i], ["How much is the Cobra 10?", /Cobra/], ["When can I talk to a person?", /call/i], ["什么时候能联系人工客服？", /call/i], ["Can I contact support before I buy?", /support/i]]) {
      const [a] = ask(q);
      if (a.includes(NOT) || !want.test(a)) fails.push(`the assistant answers "${q}" with XRF Gen2's price or not at all: ${a.slice(0, 220)}`);
    }
    /* gpt-review 12-22 (from the 3D session): what a material does under a laser comes before any price, "please" is no lease, a person is no sale,
       software or another machine in the same question opens no payment plan. */
    const money2 = (r) => JSON.stringify(r.text);
    for (const q of ["Can it cut polycarbonate?", "Which laser should I buy to cut ABS?", "Can it cut ABS?", "How much is the XRF Gen2 for cutting ABS?"]) for (const on of [gen2, cobra]) { const [a] = ask(q, on); if (!a.includes("toxic fumes")) fails.push(`"${q}" (${on.name}) loses the warning about the material: ${a.slice(0, 200)}`); }
    for (const q of ["Can I pay monthly for XRF Gen2 and LightBurn?", "Can I pay monthly for the XRF Gen2 and the Cobra 10?", "Can I lease the XRF Gen2 with a rotary?", "Is the XRF Gen2 with LightBurn on sale?"]) for (const on of [gen2, cobra, null]) { const [a] = ask(q, on); if (!a.includes(NOT)) fails.push(`"${q}" (${on?.name || "no product page"}) sells XRF Gen2: ${a.slice(0, 220)}`); }
    /* gpt-review 12-22 (blocked): asked on the home page too. A power belongs to the machine it was said with; what can't be ordered is not offered a plan
       in the next breath; a question that names XRF Gen2 is never answered with the first XRF. */
    for (const on of [null, cobra, gen2]) {
      for (const [q, price, not] of [["Can I finance the XRF Gen2 and a 70W Hydra 9?", "5,999", "7,999"], ["Can I finance a 70W Hydra 9 and the XRF Gen2?", "5,999", "7,999"], ["Can I finance the 70W XRF Gen2 and a Cobra 10?", "7,999", "5,999"]]) {
        const [, r] = ask(q, on), text = [].concat(r.text).map((x) => JSON.stringify(x)), at = text.findIndex((x) => x.includes(NOT)), rest = text.findIndex((x) => x.includes("For what you can order today:"));
        if (!text[0].includes(price) || text.join().includes(not) || at < 0 || (text.length > at + 1 && rest !== at + 1)) fails.push(`"${q}" (${on?.name || "no product page"}): $${price}, not $${not}; "${NOT}", then "For what you can order today:" before any payment plan: ${text.join(" ").slice(0, 260)}`);
      }
      for (const [q, row] of [["Does the 70W XRF Gen2 have a camera?", "Top-cover + IVS camera"], ["Does the XRF Gen2 have autofocus?", "Autofocus"], ["Is the XRF Gen2 loud?", "38W or 70W"], ["Tell me about the XRF Gen2", "38W or 70W"]]) {
        const [a, r] = ask(q, on);
        if (!JSON.stringify(r.specs || []).includes(row) || (r.cards || []).some((c) => c.handle !== GEN2)) fails.push(`"${q}" (${on?.name || "no product page"}): XRF Gen2's own specs, no other machine: ${a.slice(0, 220)}`);
      }
    }
    /* gpt-review 12-22, second round (blocked): "+" parts two machines; a version named among several things gets its own price; "this" on a
       machine's page is that machine; the fact that was asked is in the answer; whoever wants a person gets one. */
    const T = (r) => [].concat(r.text).map((x) => JSON.stringify(x)).join(" "), row = (r, k) => (r.specs || []).find(([n]) => n === k)?.[1];
    for (const on of [null, cobra, gen2]) {
      const at = on?.name || "no product page", say = (q) => ask(q, on)[1];
      for (const q of ["Can I finance 38W XRF Gen2 + 70W Hydra 9?", "Can I finance the XRF Gen2 plus a 70W Hydra 9?", "Can I finance the XRF Gen2 as well as a 70W Hydra 9?"]) { const x = T(say(q)); if (!x.includes("5,999") || x.includes("7,999")) fails.push(`"${q}" (${at}): 70W belongs to the Hydra: ${x.slice(0, 220)}`); }
      for (const [q, yes, no] of [["How much is the 70W XRF Gen2 and a Cobra 10?", "7,999", "5,999"], ["How much is a Cobra 10 + the 70W XRF Gen2?", "7,999", "5,999"], ["How much is the XRF Gen2 and a Cobra 10?", "5,999", "7,999"], ["How much is the 70W XRF Gen2, a Cobra 10 and LightBurn?", "7,999", "5,999"]]) {
        const r = say(q), x = T(r); if (!x.includes(yes) || x.includes(no) || !x.includes(NOT) || !(r.cards || []).some((c) => /Cobra/.test(c.name))) fails.push(`"${q}" (${at}): $${yes}, "${NOT}" and the Cobra's card: ${x.slice(0, 220)}`);
      }
      for (const [q, k] of [["What is the weight of XRF Gen2?", "Weight"], ["How much does the XRF Gen2 weigh?", "Weight"], ["What is the laser spot size of the XRF Gen2?", "Laser spot"], ["What is the tube life of the XRF Gen2?", "Tube life"], ["How long does the XRF Gen2 tube last?", "Tube life"], ["Does a Cobra 10 have autofocus?", "Autofocus"], ["Does the Cobra 10 have a camera?", "Camera"], ["How heavy is the Cobra 10?", "Weight"], ["Does the Hydra 9 Gen2 have Wi-Fi?", "Connectivity"]]) { const r = say(q); if (!row(r, k)) fails.push(`"${q}" (${at}): the answer has no "${k}": ${JSON.stringify(r).slice(0, 220)}`); }
      { const r = say("Does the VertiGo have a camera?"), x = T(r); if (!x.includes("I don't have that detail") || r.cards) fails.push(`"Does the VertiGo have a camera?" (${at}): its page does not say, so the answer says that: ${x.slice(0, 200)}`); }
      for (const q of ["Contact a representative about a discount on XRF Gen2", "Can I contact a rep about the Cobra 10 price?", "I want to talk to a person about a deal"]) { const r = say(q); if (!/Happy to help/.test(T(r)) || r.cards) fails.push(`"${q}" (${at}): a person, no sale: ${JSON.stringify(r).slice(0, 220)}`); }
    }
    for (const q of ["Can I finance this with a rotary?", "Can I pay monthly for this machine and a rotary?", "Can I lease it with LightBurn?", "With a rotary, can I finance this?"]) { const x = T(ask(q)[1]); if (!x.includes(NOT)) fails.push(`"${q}" on XRF Gen2's page: the machine can't be ordered yet: ${x.slice(0, 220)}`); }
    for (const q of ["Can I finance a rotary?", "Can I finance this rotary?", "How much is a rotary for this machine?", "How much is this rotary?"]) { const x = T(ask(q)[1]); if (x.includes(NOT)) fails.push(`"${q}" on XRF Gen2's page is about the rotary: ${x.slice(0, 220)}`); }
    for (const [q, yes, no] of [["How much is the 70W with LightBurn?", "7,999", "5,999"], ["How much is the 38W with LightBurn?", "5,999", "7,999"], ["How much is this with LightBurn?", "5,999", "7,999"]]) { const r = ask(q)[1], x = T(r); if (!x.includes(yes) || x.includes(no) || !x.includes(NOT) || !(r.cards || []).some((c) => /LightBurn/i.test(c.name))) fails.push(`"${q}" on XRF Gen2's page: $${yes}, "${NOT}" and LightBurn: ${JSON.stringify(r).slice(0, 220)}`); }
    /* third round (blocked): "this" keeps to its own power, whatever words it is put in; a part "for the 70W version" is the part; two versions, two prices */
    for (const [q, yes, no] of [["Can I finance this and a 70W Hydra 9?", ["5,999"], ["7,999"]], ["Can I finance this 70W machine with a rotary?", ["7,999"], []], ["Can I finance the 70W version with LightBurn?", ["7,999"], []], ["这台加LightBurn能不能分期？", ["5,999"], []], ["这台机器和转轴一起能分期吗", ["5,999"], []], ["¿Puedo financiar esta máquina con LightBurn?", ["5,999"], []], ["Can I pay monthly for the 38W and a riser base?", ["5,999"], ["7,999"]]]) { const x = T(ask(q)[1]); if (!x.includes(NOT) || yes.some((v) => !x.includes(v)) || no.some((v) => x.includes(v))) fails.push(`"${q}" on XRF Gen2's page: ${yes} and "${NOT}": ${x.slice(0, 260)}`); }
    { const q = "How much is this machine and a Cobra 10 with LightBurn?", r = ask(q)[1], x = T(r), c = (r.cards || []).map((k) => k.name || k).join(" | "); if (!x.includes("5,999") || !x.includes(NOT) || !/Gen2|gen2/.test(c) || !/Cobra. ?10|cobra-10/.test(c) || !/LightBurn/i.test(c)) fails.push(`"${q}" on XRF Gen2's page: all three: ${x.slice(0, 200)} ${c}`); }
    for (const q of ["How much is a riser base for the 70W version?", "How much is a riser base for the 70W?", "How much is a riser base for this 70W machine?"]) { const r = ask(q)[1], x = JSON.stringify(r); if (T(r).includes(NOT) || /7,999|5,999/.test(T(r)) || !/riser/i.test(x)) fails.push(`"${q}" on XRF Gen2's page is about the riser: ${x.slice(0, 260)}`); }
    for (const on of [null, cobra, gen2]) { const q = "How much is the 38W XRF Gen2 and the 70W XRF Gen2 and a Cobra 10?", x = T(ask(q, on)[1]); if (!x.includes("5,999") || !x.includes("7,999")) fails.push(`"${q}" (${on?.name}): both versions' prices: ${x.slice(0, 260)}`); }
    for (const [q, k] of [["How wide is it?", "Size "], ["What is the positioning accuracy?", "accuracy"], ["How fast is it?", "speed"], ["What are the dimensions?", "Size "]]) { const r = ask(q, cobra)[1]; if (!(r.specs || [])[0]?.[0].includes(k)) fails.push(`"${q}" on the Cobra 10's page: "${k}" comes first: ${JSON.stringify(r).slice(0, 220)}`); }
    for (const q of ["What is the laser spot size of a Cobra 10?", "What is the tube life of a Cobra 10?", "How long does the Cobra 10 tube last?"]) for (const on of [null, cobra, gen2]) { const r = ask(q, on)[1]; if (!T(r).includes("I don't have that detail") || r.specs) fails.push(`"${q}" (${on?.name}): its page does not say: ${JSON.stringify(r).slice(0, 220)}`); }
    for (const q of ["Does VertiGo have a camera?", "What does the XRF Gen2 weigh?", "What is the work area of the Hydra 9 Gen2?"]) { const r = ask(q, cobra)[1]; if ((r.next || []).some((n) => ["Key specs", "Is it on sale?", "What do owners say?", "Which accessories fit?", "Compare the other sizes"].includes(n)) || !(r.next || []).length) fails.push(`"${q}" on the Cobra 10's page: its buttons would answer for the Cobra: ${JSON.stringify(r.next)}`); }
    /* fourth round (blocked): "of the Hydra 9" is the Hydra's; "this accessory", "the laser air assist" are parts; "how much for" is what is bought; every spec that was asked */
    const H9 = Object.values(byHandle).find((p) => /^hydra-9-gen-2/.test(p.handle));
    { const q = "How much is the 70W version of the Hydra 9?", x = JSON.stringify(ask(q)[1]); if (!/hydra.{0,3}9|9,999/i.test(x) || x.includes("7,999") || x.includes(NOT)) fails.push(`"${q}" on XRF Gen2's page is the Hydra 9: ${x.slice(0, 260)}`); }
    for (const q of ["这个配件多少钱？", "这款转轴多少钱？", "How much is the laser air assist?"]) { const x = T(ask(q)[1]); if (x.includes(NOT) || /5,999|7,999/.test(x)) fails.push(`"${q}" on XRF Gen2's page is about a part: ${x.slice(0, 220)}`); }
    for (const q of ["How much is a rotary for the Hydra 9 Pro 70W?", "How much is a rotary for the 70W Hydra 9 Pro?", "How much is a rotary for a Hydra Pro 9 Gen2?"]) for (const on of [cobra, gen2, null]) { const r = ask(q, on)[1], x = JSON.stringify(r); if (/won't guess/.test(x) || x.includes(NOT) || !/rotary|piburn/i.test(x)) fails.push(`"${q}" (${on?.name}): the rotary: ${x.slice(0, 220)}`); }
    for (const q of ["How much for the 70W version with LightBurn?", "What is the price for the 70W with LightBurn?"]) { const x = T(ask(q)[1]); if (!x.includes("7,999") || !x.includes(NOT)) fails.push(`"${q}" on XRF Gen2's page: machine and software: ${x.slice(0, 220)}`); }
    for (const q of ["Can I pay for it in installments with LightBurn?", "Can I pay for this in monthly payments with a rotary?"]) { const x = T(ask(q)[1]); if (!x.includes(NOT)) fails.push(`"${q}" on XRF Gen2's page can't be ordered yet: ${x.slice(0, 220)}`); }
    for (const q of ["How wide is the laser spot?", "How big is the beam?", "What is the spot diameter?"]) { const r = ask(q, cobra)[1]; if (!T(r).includes("I don't have that detail")) fails.push(`"${q}" on the Cobra 10's page: not published: ${JSON.stringify(r).slice(0, 200)}`); }
    { const r = ask("What is the power consumption and weight?", cobra)[1]; if (!row(r, "Power") || !row(r, "Weight")) fails.push(`power and weight of the Cobra 10: ${JSON.stringify(r.specs)}`); }
    { const r = ask("How big is the work area?", cobra)[1]; if (r.specs?.[0]?.[0] !== "Work area" && !/39\.4 × 23\.6 in/.test(JSON.stringify(r.text))) fails.push(`the Cobra 10's work area comes first: ${JSON.stringify(r).slice(0, 300)}`); }
    { const kept = H9.variants; H9.variants = kept.map((v) => ({ ...v, available: !/70W/.test(v.title) || /hybrid/i.test(v.title) })); const x = T(ask("How much is a 70W Hydra 9 and a Cobra 10?", null)[1]); H9.variants = kept; if (/9,999/.test(x)) fails.push(`a version that can't be bought gets no price: ${x.slice(0, 220)}`); }
    { const r = ask("How much is a 70W laser tube?")[1]; if (T(r).includes("7,999")) fails.push(`a 70W laser tube is not the 70W machine: ${T(r).slice(0, 200)}`); }
    /* fifth round (blocked): a machine that is named is answered for itself, never replaced by the page's; machine and part together: both, the machine
       that can't be ordered first; whoever asks for a person or support gets one, whatever it is about. [question, page, must be said, must not] */
    const H9G = Object.values(byHandle).find((p) => /^hydra-9-gen-2/.test(p.handle)), GEN2_PRICE = /5,999|7,999|can't be ordered yet/;
    for (const [q, on, yes, no] of [
      ["How much is the Hydra 9 with the 70W laser?", gen2, [/9,999/], GEN2_PRICE], ["How much is the Hydra 9 with a 70W tube?", gen2, [/9,999/], GEN2_PRICE], ["How much is a Cobra 10 with the 100W laser?", gen2, [/Cobra/], GEN2_PRICE],
      ["这款Hydra 9可以分期吗？", gen2, [/installment/i], GEN2_PRICE], ["这台 Cobra 10 多少钱？", gen2, [/Cobra/], GEN2_PRICE], ["Can I finance this Hydra 9?", gen2, [/installment/i], GEN2_PRICE],
      ["How much is the Hydra 9 and can I finance it?", gen2, [/Hydra/], GEN2_PRICE], ["Hydra 9多少钱？它可以分期吗？", gen2, [/Hydra/], GEN2_PRICE],
      ["Can I finance this and the Hydra 9?", gen2, [/5,999/, /can't be ordered yet/]], ["Can I finance the Hydra 9 and this machine?", gen2, [/5,999/, /can't be ordered yet/]], ["Can I finance the 70W version and a Cobra 10?", gen2, [/7,999/, /can't be ordered yet/], /5,999/], ["这台和Hydra 9一起能分期吗？", gen2, [/5,999/, /can't be ordered yet/]],
      ["机器和旋转轴能一起分期吗？", gen2, [/5,999/, /can't be ordered yet/]], ["机器加转轴一起买多少钱？", gen2, [/5,999/, /can't be ordered yet/]], ["Can I finance the machine and a rotary together?", gen2, [/5,999/, /can't be ordered yet/]], ["Can I finance a rotary and the machine?", gen2, [/5,999/, /can't be ordered yet/]], ["¿Puedo financiar la máquina y LightBurn?", gen2, [/5,999/, /can't be ordered yet/]], ["Kann ich die Maschine und LightBurn finanzieren?", gen2, [/5,999/, /can't be ordered yet/]],
      ["这台机器加转轴可以下单吗？", gen2, [/5,999/, /can't be ordered yet/]], ["Can I order this machine with a rotary?", gen2, [/5,999/, /can't be ordered yet/]], ["Can I buy it with LightBurn?", gen2, [/5,999/, /can't be ordered yet/]],
      ...[null, cobra, gen2].flatMap((on) => [["What is the total price for the 70W XRF Gen2 with LightBurn?", on, [/7,999/, /can't be ordered yet/, /LightBurn/i], /5,999/], ["What would I pay for the 70W XRF Gen2 with LightBurn?", on, [/7,999/, /can't be ordered yet/]], ["What is the combined cost for the XRF Gen2 and a riser base?", on, [/5,999/, /can't be ordered yet/, /riser/i]], ["Can I order the XRF Gen2 with a rotary?", on, [/5,999/, /can't be ordered yet/]], ["Can I buy a rotary for the XRF Gen2?", on, [/./], GEN2_PRICE], ["What does LightBurn cost for the XRF Gen2?", on, [/LightBurn/i], GEN2_PRICE], ["For the XRF Gen2, how much is a rotary?", on, [/rotary/i], GEN2_PRICE]]),
      ["这台机器的转轴多少钱？", gen2, [/rotary/i], GEN2_PRICE], ["给这台机器买个转轴多少钱？", gen2, [/rotary/i], GEN2_PRICE], ["What is the price of a rotary for this machine?", gen2, [/rotary/i], GEN2_PRICE],
      ...["What is the size of the laser spot on a Cobra 10?", "What's the diameter of the beam on the Cobra 10?", "What is the width of the laser dot of a Cobra 10?"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/I don't have that detail/], /Work area|Size /])),
      ...["Can I speak to customer support about financing?", "Can I talk to support about monthly payments?", "I want to contact customer service about a discount", "Can I speak with someone from support about the price?", "可以找客服聊分期吗？", "Can I talk to a person about shipping?", "Can I speak to a human about which machine to buy?"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/tel:/], /installment|ClickLease|You save|on sale today|5,999|7,999/])),
      ["整机加软件一起多少钱？", gen2, [/5,999/, /can't be ordered yet/, /LightBurn/]], ["这台机器和转轴能一起分期吗？", cobra, [/pay monthly for the {name}/, /Cobra 10/]], ["Can I finance a rotary?", cobra, [/pay over time/], /Cobra 10/],
      ["How much is the Cobra 10 chiller?", null, [/hiller/], /Cobra™ 10/], ["What is the price for the Cobra 10 with a chiller?", null, [/Cobra™ 10/, /hiller/]], ["What are the spot size and weight of the Cobra 10?", null, [/Weight/, /isn't in its published specs/]],
      /* sixth round (blocked): a power said in any words is this machine's, unless a part has it; "machine's software" is the software; two machines to order */
      ...["70W版本加旋转轴能分期吗？", "70瓦那款和软件一起能分期吗？", "Can I finance a 70W version with a rotary?", "Can I finance 70W + rotary?", "¿Puedo financiar la versión de 70W con LightBurn?", "Can I finance the 70W version and a 38W spare tube?"].map((q) => [q, gen2, [/7,999/, /can't be ordered yet/], /5,999/]),
      ["70W版本和Cobra 10能一起分期吗？", gen2, [/7,999/, /can't be ordered yet/, /pay monthly for the {name}/, /Cobra 10/], /5,999/], ["Can I finance the XRF Gen2 with a 70W spare tube?", gen2, [/5,999/, /can't be ordered yet/], /7,999/],
      ...["适合70W版本的转轴多少钱？", "70W版本的转轴多少钱？", "How much is the machine's rotary?", "How much is the XRF Gen2's rotary?"].map((q) => [q, gen2, [/rotary/i], GEN2_PRICE]), ["How much is this machine's software?", gen2, [/LightBurn/], GEN2_PRICE], ["What is this machine's price with a chiller?", cobra, [/Cobra™ 10/, /hiller/]],
      ...["How much is a 100W replacement laser tube?", "How much is a replacement 100W laser tube?", "How much is a spare tube, 100W?", "100W激光管多少钱？"].map((q) => [q, H9G, [/Tube/, /799/], /10,999|9,999/]), ["How much is a 70W replacement tube for this machine?", gen2, [/can't confirm/], GEN2_PRICE],
      ...[null, cobra, gen2].flatMap((on) => [["How much is the XRF Gen2 and a spare 70W tube?", on, [/5,999/, /can't be ordered yet/], /7,999/], ["How much is the 70W XRF Gen2 and a spare 38W tube?", on, [/7,999/, /can't be ordered yet/], /5,999/], ["Can I order the XRF Gen2 and a Cobra 10?", on, [/5,999/, /can't be ordered yet/, /Cobra™ 10/]], ["Can I buy the XRF Gen2 or the Cobra 10?", on, [/can't be ordered yet/]], ["Are the Cobra 10 and the XRF Gen2 in stock?", on, [/can't be ordered yet/, /Cobra™ 10/]], ["Does the Cobra 10 have a red dot?", on, [/Red dot/], /isn't in its published specs|I don't have/]]),
      ["这台机器和Cobra 10能一起下单吗？", gen2, [/5,999/, /can't be ordered yet/, /Cobra™ 10/]], ["Can I order this machine and a Cobra 10?", gen2, [/5,999/, /can't be ordered yet/, /Cobra™ 10/]], ["激光管寿命多长？", gen2, [/Tube life/]], ["激光管寿命多长？", cobra, [/I don't have that detail/]], ["Is there a red laser dot?", cobra, [/Red dot/], /isn't in its published specs|I don't have/],
      /* seventh round (blocked): the tube that was named; whose power it is, in any language's "and"; two powers, two prices; "together" on the machine's page;
         a part for it is the part; a line of the spec table by its name; the weight of a part is not the machine's */
      ...["C150 激光管多少钱？", "How much is the C150?", "How much is a 150W laser tube?"].map((q) => [q, H9G, [/1,199/, /It isn't made for/], /799/]), ["C100 and C150 tube price", null, [/799/, /1,199/]], ["How much is a 90W tube?", H9G, [/can't confirm/], /799|999/], ["C100 激光管多少钱？", H9G, [/799/], /isn't made/],
      ...["XRF Gen2 以及 70W Hydra 9 价格", "XRF Gen2 还有 70W Hydra 9 多少钱", "How much is the XRF Gen2 as well as the 70W Hydra 9?", "¿Precio de la XRF Gen2 y 70W Hydra 9?"].map((q) => [q, null, [/5,999/, /9,999/], /7,999/]),
      ...["XRF Gen2 38W 和 70W 多少钱？", "38W 和 70W XRF Gen2 多少钱？", "How much are the 38W and 70W XRF Gen2?"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/5,999/, /7,999/, /can't be ordered yet/], /XRF™ 38W/])), ["38W 和 70W 分别多少钱？", gen2, [/5,999/, /7,999/]],
      ["带旋转轴一起买能分期吗？", gen2, [/5,999/, /can't be ordered yet/]], ["带旋转轴一起买能分期吗？", cobra, [/pay monthly for the/, /Cobra 10/]], ["转轴和 LightBurn 一起多少钱？", gen2, [/LightBurn/], GEN2_PRICE],
      ...[null, cobra, gen2].map((on) => ["Can I finance a rotary for the 70W XRF Gen2?", on, [/pay over time/], GEN2_PRICE]), ["Can I finance the 70W XRF Gen2 with a rotary?", null, [/7,999/, /can't be ordered yet/]],
      ["70W版本和Cobra 10能一起分期吗？", null, [/pay monthly for the/, /Cobra 10/], /won't guess/],
      /* eighth round (blocked): the thing is known before a figure is given, or none is: "this if I add…"; a tube's kind and power together; a model's code is a part;
         cutting is not engraving; a part's life and weight are not the machine's; the spot in every language; a real person */
      ...["Can I finance this if I add a rotary?", "Can I finance it if I also buy LightBurn?", "Can I pay monthly for this when I add a rotary?"].map((q) => [q, gen2, [/5,999/, /can't be ordered yet/]]),
      ...["How much is a 100W RF tube?", "射频管100W多少钱？", "How much is a 38W glass tube?"].flatMap((q) => [null, cobra].map((on) => [q, on, [/don't list that spare tube|can't confirm/], /799|1,199|1,999/])),
      ...["How much is a C150 for Hydra 16?", "Hydra 16 C150 price"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/1,199/], /12,999|won't guess/])), ["How much is the C150?", gen2, [/1,199/, /It isn't made for/], GEN2_PRICE], ["How much is a C150 for the Cobra 10?", null, [/1,199/, /It isn't made for/], /4,999/],
      ...["How much is a 38W RF tube and a 150W glass tube?", "38W 射频管和 150W 玻璃管多少钱？"].map((q) => [q, null, [/1,999/, /1,199/], /799/]), ...["How much are the 100W and 150W tubes?", "100W和150W激光管多少钱？"].map((q) => [q, null, [/"?\$?799/, /1,199/]]),
      ...["How much is a replacement power supply?", "How much is a motor?", "How much is a replacement laser head?", "How much is the red dot pointer?", "How much is a replacement lid?", "How much is a spare belt?", "激光头多少钱？", "电源多少钱？", "¿Cuánto cuesta un cabezal?"].flatMap((q) => [cobra, gen2, H9G, null].map((on) => [q, on, [/don't list that part/], /4,999|5,999|9,999|You save/])), ["How much is the Cobra 10 with a camera?", null, [/4,999/]],
      ["Can I put it on a payment plan?", gen2, [/can't be ordered yet/]], ["Can I put it on a payment plan?", cobra, [/pay monthly for the/]], ["Do you sell a 150W tube?", null, [/1,199/]],
      ...["我想找人聊聊价格", "Puis-je parler à quelqu'un du financement ?", "Kann ich mit jemandem über Finanzierung sprechen?", "誰かと話せますか？"].map((q) => [q, cobra, [/Happy to help/], /4,999|pay monthly/]), ["How long do the tubes last?", H9G, [/\["Tube life"/]],
      ...["What is its cutting speed?", "How fast does it cut?", "切割速度多快？", "¿Cuál es la velocidad de corte?", "Wie hoch ist die Schneidgeschwindigkeit?"].flatMap((q) => [cobra, gen2].map((on) => [q, on, [/I don't have that detail/], /engraving speed/])),
      ["What are the engraving and cutting speeds?", cobra, [/\["Max engraving speed"/, /isn't in its published specs/]], ["雕刻速度多少？", cobra, [/\["Max engraving speed"/]],
      ...["镜头的寿命是多少？", "XRF Gen2 的镜头多重？", "How long does the lens last?", "激光头多大？", "Wie groß ist der Laserkopf?"].map((q) => [q, gen2, [/I don't have that detail/], /"Tube life"|"Weight"|"Size/]), ["激光管寿命多长？", gen2, [/\["Tube life"/]],
      ...["XRF Gen2 的光斑大小是多少？", "What is the XRF Gen2 laser spot size?"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/\["Laser spot"/]])),
      ...["Can I get a real person to help me with financing?", "Can I get someone on the phone about the price?", "Can someone call me about financing?"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/Happy to help/], /pay monthly|installment|5,999/])),
      ...["What is the XRF Gen2 engraving speed?", "XRF Gen2 雕刻速度是多少？"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/\["Max engraving speed"/], /engraves fine detail/])), ["What is the Cobra 10 engraving speed?", null, [/\["Max engraving speed"/]],
      /* ninth round (blocked 12-23, fifteen of them): a price only for exactly the tube that was named, read from the words that stand with "tube"; any doubt lists every
         spare tube by its name; a part we don't list is never the machine or a chiller; each thing in one question is answered; a speed by its verb; a person, however asked for */
      ...["Can this be financed with a rotary?", "Is financing available with a rotary?", "Could this be paid off monthly with a rotary?", "Can it ship with a rotary and be financed?"].map((q) => [q, gen2, [/can't be ordered yet/]]),
      ...["How much is the Cobra 10 laser head?", "Cobra 10 的激光头多少钱？", "¿Cuánto cuesta el cabezal de la Cobra 10?", "How much is the Cobra 10 power supply?", "Price of the Cobra 10's laser head"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/don't list that part/], /4,999|You save/])),
      ...["How much is a cooling fan?", "How much is an exhaust fan?", "How much is a chiller hose?", "How much is a rotary motor?"].flatMap((q) => [null, cobra].map((on) => [q, on, [/don't list that part/], /CW-|Chiller|Rotary|PiBurn|4,999/])),
      ["How much is a Cobra 10 and a laser head?", null, [/don't list that part/, /Cobra/]], ["How much is a laser head and LightBurn?", null, [/don't list that part/, /LightBurn/]],
      ...["How much is a 100W RF tube for engraving glass?", "How much is a 100W metal tube to mark glass bottles?"].flatMap((q) => [null, cobra].map((on) => [q, on, [/don't list that spare tube|can't confirm/], /799|1,199|1,999/])),
      ...["How much are 38W RF and 150W glass tubes?", "How much are 150W glass and 38W RF tubes?"].map((q) => [q, null, [/1,999/, /1,199/, /RF Metal Laser Tube/, /C150/]]),
      ...["How much are RF tubes, 38W and 100W?", "RF tube prices: 38W, 100W"].map((q) => [q, null, [/1,999/, /don't list that spare tube/], /799|1,199/]), ["How much are glass tubes, 100W and 150W?", null, [/799/, /1,199/], /1,999/],
      ["How much is a 100W RF tube and LightBurn?", null, [/don't list that spare tube/, /LightBurn/], /799|1,999|RF Metal/], ["How much is a C150 and LightBurn?", gen2, [/1,199/, /It isn't made for/, /LightBurn/]], ["How much is a C150 and LightBurn?", null, [/1,199/, /LightBurn/]],
      ...["Do you have a 150W tube?", "Do you carry 150W tubes?", "Is there a 150W tube?", "Got any C150?", "Are 150W tubes in stock?"].map((q) => [q, null, [/1,199/], /799|1,999/]), ["Does it have a glass tube?", cobra, [/./], /799|1,199/],
      ...["切割木材的速度是多少？", "How fast can it cut plywood?", "What speed does it cut acrylic at?", "¿A qué velocidad corta madera?", "À quelle vitesse découpe-t-elle le bois ?", "Wie schnell schneidet sie Holz?"].map((q) => [q, cobra, [/I don't have that detail/], /engraving speed/]),
      ...["How fast can this laser cutter engrave?", "激光切割机的雕刻速度多快？", "How fast does the cutter engrave wood?", "Wie schnell graviert der Lasercutter?"].map((q) => [q, cobra, [/\["Max engraving speed"/]]),
      ...["电源多重？", "电源的寿命是多久？", "主板的寿命是多久？", "冷水机多重？", "How long does the power supply last?", "How heavy is the power supply?", "What is the life of the belt?", "風扇の寿命は？", "ファンの重さは？"].map((q) => [q, gen2, [/I don't have that detail/], /"Tube life"|"Weight"|"Size/]),
      ...["Can you put me in touch with someone about financing?", "Can I get in touch about the price?", "Can someone I can reach explain the lease?", "Is there someone who knows about financing?", "Please have someone call back about pricing"].flatMap((q) => [null, cobra, gen2].map((on) => [q, on, [/Happy to help/], /pay monthly|installment|5,999|4,999/])),
      ...["What is the laser head weight?", "How heavy is the laser head?", "How much does the laser tube weigh?", "激光头多重？"].flatMap((q) => [cobra, gen2].map((on) => [q, on, [/I don't have that detail/], /"Weight"/])), ["How heavy is it?", cobra, [/"Weight"/]], ["How big is the bed?", cobra, [/"Work area"/]],
    ]) {
      const r = ask(q, on)[1], x = T(r) + JSON.stringify([r.cards?.map((c) => c.name || c), r.links, r.specs?.map(([k]) => k), r.specs?.slice(0, 1)]), bad = no?.exec(x)?.[0], lost = yes.filter((y) => !y.test(x));
      if (bad || lost.length) fails.push(`"${q}" (${on?.name || "no product page"}): ${lost.length ? `must say ${lost.join(" ")}` : ""}${bad ? ` must not say "${bad}"` : ""}: ${x.slice(0, 240)}`);
    }
    { // a page that was not given XRF Gen2's data (it is in no collection yet): still said that it can't be ordered, no price made up
      const kept = byHandle[gen2.handle]; delete byHandle[gen2.handle];
      for (const q of ["Can I buy the 38W XRF Gen2?", "How much is the XRF Gen2 38W?", "38W XRF Gen2 多少钱？", "Can I buy the XRF Gen2 today?", "How much is the XRF Gen2?", "Can I finance the XRF Gen2 with a rotary?", "How much is the XRF 70W?"]) for (const on of [cobra, null]) { const x = T(ask(q, on)[1]); if (!x.includes(NOT) || /5,999|7,999|installment/.test(x)) fails.push(`"${q}" (${on?.name || "no product page"}) without XRF Gen2's data on the page: must say it can't be ordered yet: ${x.slice(0, 220)}`); }
      byHandle[gen2.handle] = kept;
    }
    for (const [gone, q, never] of [["co2-glass-laser-tube", "How much is a C150?", /1,999/], ["co2-glass-laser-tube", "How much is a 150W tube?", /1,999/], ["co2-glass-laser-tube", "How much is a glass tube and a 38W RF tube?", /799|1,199/], ["co2-rf-metal-laser-tube", "How much is a 38W RF tube?", /799|999|1,199/]]) { // the shop gave the page no data for one of the two: never the other one's price
      const kept = byHandle[gone]; delete byHandle[gone]; const i = products.indexOf(kept); if (i >= 0) products.splice(i, 1);
      for (const on of [null, cobra]) { const [a, r] = ask(q, on), x = a + JSON.stringify(r.cards?.map((c) => [c.handle, c.price, c.variants?.map((v) => v.price)]) || ""); if (never.test(x.replace(/(\d)(\d{3})\b/g, "$1,$2")) || !/don't list|can't confirm/.test(x)) fails.push(`"${q}" (${on?.name || "no product page"}) without ${gone}: ${x.slice(0, 240)}`); }
      byHandle[gone] = kept; if (i >= 0) products.splice(i, 0, kept);
    }
    for (const q of ["Talk to sales", "Contact sales", "Can I speak with a sales rep?", "Call your sales team"]) for (const on of [gen2, cobra, null]) { const [a] = ask(q, on); if (!/Happy to help/.test(a) || /on sale today|You save/.test(a)) fails.push(`"${q}" (${on?.name || "no product page"}) is for our team: ${a.slice(0, 200)}`); }
    for (const q of ["Is it ideal for wood?", "Please show me what it does"]) for (const on of [cobra, null]) { const [a] = ask(q, on); if (/on sale today|You save|ClickLease|biggest savings/.test(a)) fails.push(`"${q}" (${on?.name || "no product page"}) is no question about a deal or a lease: ${a.slice(0, 200)}`); }
    { const [, r] = ask("How much is the 70W XRF Gen2 with a riser base?"); if (!money2(r).includes("7,999") || !money2(r).includes(NOT) || !(r.cards || []).some((c) => /Riser/.test(c.name))) fails.push(`the 70W with a riser base: its own price, "coming soon" and the base: ${money2(r).slice(0, 200)}`); }
    for (const q of ["What wattage is the XRF Gen2?", "How many watts is it?", "Key specs"]) { const [, r] = ask(q); if (r.specs?.[0]?.[0] !== "Laser source") fails.push(`"${q}" must begin with the laser source: ${JSON.stringify(r.specs)?.slice(0, 160)}`); }
    for (const [q, has, not] of [["How much is the 70W?", "7,999", "5,999"], ["How much is the 38W?", "5,999", "7,999"], ["How much is it?", "5,999", "7,999"]]) { const text = JSON.stringify(ask(q)[1].text); if (!text.includes(has) || text.includes(not)) fails.push(`the assistant answers "${q}" with ${text}, expected $${has}`); }
    if (!/"specs":\[\[/.test(ask("Key specs")[0])) fails.push('the assistant has no "Key specs" for XRF Gen2');
    for (const on of [cobra, null]) { const [a, r] = ask("How much is the XRF Gen2?", on); if (!a.includes(NOT)) fails.push(`"How much is the XRF Gen2?" asked elsewhere: ${a.slice(0, 200)}`); if ((r.next || []).includes("Key specs")) fails.push('"Key specs" after an answer about XRF Gen2 on another page shows that page\'s machine'); }
    const page = supplyPage(GEN2), words = page.replace(/<[^>]+>/g, " ");
    if (!/<button[^>]*disabled=""[^>]*>Coming soon</.test(page) || /Sold Out|Add to Cart|Buy it now|\/mo for|Pay over time|financing/i.test(words)) fails.push(`Supply.jsx (?view=os26-accessory, stock ${open ? "open" : "closed"}): XRF Gen2 is for sale, sold out or on a payment plan there: ${words.replace(/\s+/g, " ").slice(0, 400)}`);
    const quick = JSON.stringify(quickAnswers(gen2));
    if (/monthly/i.test(quick)) fails.push("answers.js offers monthly payments for XRF Gen2");
    if (!/3 years on mechanical/.test(quick) || /1 year on mechanical/.test(quick)) fails.push(`answers.js gives XRF Gen2 another warranty than its page (3/2/1 years): ${quick.slice(0, 300)}`);
  }
}

/* Hidden altogether (HIDDEN in src/data/site.js, docs/launch-steps.md): only its own page still knows it, the assistant gives no price and no link (gpt-review 12-22, blocked). */
{
  const GEN2 = "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", off = withHidden([GEN2]);
  {
    const at = async (path) => { globalThis.location.pathname = path; return import(`data:text/javascript;base64,${Buffer.from(`${off}\n// ${path}`).toString("base64")}`); };
    const away = await at("/"), cobra = Object.values(away.byHandle).find((p) => /Cobra.*10/.test(p.name));
    if (away.byHandle[GEN2]) fails.push("src/lib.js: a machine of HIDDEN is still known away from its own page");
    for (const on of [null, cobra]) for (const q of ["How much is XRF Gen2?", "How much is the XRF 70W?", "Tell me about the XRF Gen2", "Can I finance the XRF Gen2?", "Compare XRF Gen2 and Cobra 10", "How much is the XRF Gen2 and a Cobra 10?", "How much is the XRF Gen2 with a rotary?"]) {
      const a = JSON.stringify(away.reply(away.normalize(q), on)); if (a.includes(GEN2) || /5,999|7,999/.test(a)) fails.push(`hidden XRF Gen2: "${q}" (${on?.name || "no product page"}) still leads to it: ${a.slice(0, 220)}`);
    }
    if (!(await at(`/products/${GEN2}`)).byHandle[GEN2]) fails.push("src/lib.js: a machine of HIDDEN must still be known on its own page");
    globalThis.location.pathname = "/";
  }
  if (!/`HIDDEN`/.test(read("docs/launch-steps.md"))) fails.push("docs/launch-steps.md: hiding XRF Gen2 starts with HIDDEN (src/data/site.js), or the assistant still links to it");
}

/* Whatever template a link asks for (?view=os26-accessory), the forms that sell are off (gpt-review 12-22: that page still had one, scripts off). */
const supply = read("shopify-theme/sections/os26-supply.liquid"), data = read("shopify-theme/snippets/os26-data.liquid");
if (!/elsif op_soon != blank -%\}\s*<div class="su-form"><button type="button" class="buy" disabled>Coming soon<\/button><\/div>\s*\{%- else -%\}\s*\{%- form 'product'/.test(supply) || !/capture op_soon -%\}\{%- render 'os26-soon', p: product/.test(supply)) fails.push("sections/os26-supply.liquid: no form for a machine not for sale yet");
if (!/render 'os26-soon', p: product[\s\S]{0,120}\n<style>form\[action\*="\/cart\/add"\], \.shopify-payment-button \{ display: none !important; \}<\/style>/.test(data)) fails.push("snippets/os26-data.liquid: every page of a machine not for sale yet must hide the forms that sell");

/* The theme's product page: every kind of block that sells, finances or ships is passed over; a new kind must be sorted here. */
const page = read("theme-patches/main-product.liquid"), loop = page.slice(page.indexOf("for block in section.blocks -%}\n            {%- if os26_soon"));
const skipped = /assign os26_sells = '([^']+)'/.exec(loop)?.[1].split(",") || [];
const shows = ["text", "title", "price", "description", "feature-description", "Product-feature-label", "sku", "custom_liquid", "collapsible_tab", "popup", "share", "variant_picker", "activities_top_img", "activities_top", "trustpilot_rating", "rating", "icon-with-text", "activities", "variant_text", "Separator", "custom_text"];
for (const [, type] of loop.matchAll(/^ {14}\{%-? when '([^']+)'/gm)) if (!skipped.includes(type) && !shows.includes(type)) fails.push(`main-product.liquid: block "${type}" shows on a machine not for sale yet; add it to os26_sells, or to the list here if it sells nothing`);
for (const must of ["@app", "buy_buttons", "product_configuration", "sticky-add-cart", "delivery_estimate", "shipping_cost", "group_buying"]) if (!skipped.includes(must)) fails.push(`main-product.liquid: os26_sells lost "${must}"`);
/* The apps' own buttons come without a form of ours: the pre-order app showed one as soon as 70W was picked (seen in the draft, 12-22). */
if (!/<style>\[id\^="spb__"\], \[class\*="ewck-s-atc"\], \.sticky-cart-bar \{ display: none !important; \}<\/style>/.test(loop)) fails.push("main-product.liquid: the apps' own buy buttons must be hidden for a machine not for sale yet");
if (!/\{%- if os26_soon == blank -%\}<div [^\n]*>\s*\{%- assign product_form_installment_id/.test(loop)) fails.push("main-product.liquid: the payment plan form must be left out for a machine not for sale yet");
if (!/<button type="button" class="os26-soon-button" disabled>Coming soon<\/button>/.test(loop)) fails.push('main-product.liquid: the "Coming soon" button is gone');
if (!/\{%- if os26_soon == blank -%\}[\s\S]*class="os26-bar"[\s\S]*\{%- endif -%\}/.test(read("shopify-theme/snippets/os26-pdp.liquid"))) fails.push("snippets/os26-pdp.liquid: the buy bar must be left out for a machine not for sale yet");
if (!/mergeLive\(catalog\.products\)\.map\(known\)/.test(read("src/lib.js"))) fails.push("src/lib.js: a machine only the store knows must get its short name and spec table (known)");
if (!/custom_liquid contains 'affirm' or block\.settings\.custom_liquid contains 'Financing For As Low As' -%\}\{%- continue/.test(loop)) fails.push("main-product.liquid: a payment plan block must be passed over for a machine not for sale yet");
if (!/async function add\([^)]*\) \{\n  if \(isBooked[^\n]*\n  if \(soon\(handle\)\) return false;/.test(read("src/shopify/cart.js"))) fails.push("src/shopify/cart.js: add() must refuse a machine of COMING_SOON before anything is sent");
if (!/\.price__badge-sold-out, \.label-unavailable, \.price-item--sold-out\) \{ display: none !important; \}/.test(loop)) fails.push('main-product.liquid: "Sold out" shows beside "Coming soon"');
if (!/t\(soon\(product\.handle\) \? "It's coming soon and can't be ordered yet\."/.test(read("src/components/Assistant.jsx"))) fails.push("Assistant.jsx: its greeting offers monthly payments for a machine not for sale yet");
/* Every place that leads to XRF Gen2 is named in the launch steps: hiding it in one place only leaves a way in (gpt-review 12-22, blocked). */
{
  const GEN2 = "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", steps = read("docs/launch-steps.md");
  const shows = [["src/data/site.js", /homeTabs = \[[\s\S]*?\n\];/], ["shopify-theme/snippets/os26-data.liquid", /[\s\S]*/], ...readdirSync("theme-patches").filter((f) => /^product\..*\.json$/.test(f) && f !== "product.demo-host-detail.json").map((f) => [`theme-patches/${f}`, /[\s\S]*/])];
  for (const [f, part] of shows) if ((read(f).match(part)?.[0] || "").includes(GEN2) && !steps.includes(f)) fails.push(`docs/launch-steps.md: ${f} leads to XRF Gen2 and is not in the list of places to take it out of`);
}
/* The bar of the Cobra 8, 10 and 14 names the Cobra Galvo too (the user, 12-24: "怎么没有 Galvo了"): in a draft theme through its preview while
   the product is a draft, in the live theme only once the product can be opened; the bars of other machines don't. */
{
  const GALVO = "cobra-galvo-fiber-laser-marking-machine", src = read("theme-patches/product-list-nav.liquid"), a = src.indexOf("{%- if currentProduct.handle contains 'cobra-'"), b = src.indexOf("{%- comment -%} a machine that is still a draft product");
  const bar = new Liquid().parse(a > 0 && b > a ? src.slice(a, b) : "");
  const draw = (handle, role, there, listed) => new Liquid().renderSync(bar, { currentProduct: { handle }, theme: { role }, section: { blocks: [{ settings: { product_item: { handle: listed ? GALVO : "cobra-8-90w-co2-laser-engraver-cutter" } } }] },
    all_products: there ? { [GALVO]: { id: 1, url: `/products/${GALVO}` } } : {}, shop: { metafields: { os26: { galvo_preview: { value: "/preview" } } } } });
  const cobras = readdirSync("theme-patches").filter((f) => /^product\.cobra[\w-]*\.json$/.test(f) && f !== "product.cobra-galvo.json");
  if (cobras.length !== 3 || cobras.some((f) => !read(`theme-patches/${f}`).includes('"type": "product-list-nav"'))) fails.push("theme-patches/product.cobra*.json: each Cobra page needs the bar of machines on top (product-list-nav)");
  for (const h of ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter"]) for (const [role, there, listed, want] of [["unpublished", false, false, "/preview"], ["unpublished", true, false, `/products/${GALVO}`], ["main", true, false, `/products/${GALVO}`], ["main", false, false, ""], ["main", true, true, ""]]) {
    const got = draw(h, role, there, listed), to = /<a href="([^"]*)" class="product-item">Cobra Galvo<\/a>/.exec(got)?.[1] || "";
    if (to !== want) fails.push(`product-list-nav.liquid: on ${h} (${role} theme, product ${there ? "open" : "a draft"}${listed ? ", already in the bar" : ""}) the Cobra Galvo must lead to "${want}", it leads to "${to}"`);
  }
  for (const h of ["hydra-9-gen-2-70w-rf-co2-dual-laser-machine", GALVO, "onelaser-xrf-desktop-laser-machine"]) if (draw(h, "unpublished", false, false).trim()) fails.push(`product-list-nav.liquid: the Cobra Galvo of the Cobra bar shows on ${h}`);
}
/* The menu's Cobra card names it too, on every page and from the same source as its home card; its own price and picture stay the Cobras'. */
if (!/title: "Cobra Series"[^\n]*also: \["cobra-galvo-fiber-laser-marking-machine"\]/.test(read("src/data/site.js")) || (read("src/components/Chrome.jsx").match(/<Models g=\{g\} \/>/g) || []).length !== 2) fails.push('the menu: "Cobra Galvo" is gone from the models of the Cobra Series (nav, "also", in src/data/site.js; <Models> in Chrome.jsx, desktop and phone)');
if (!/shopData\(\)\.teasers\?\.\[handle\]/.test(read("src/lib.js").split("export const pageOf")[1] || "") || !/to=\{pageOf\(p\)\}/.test(read("src/components/Chrome.jsx"))) fails.push("Chrome.jsx, <Models>: the address comes from pageOf() (src/lib.js): a machine with a price whose product is still a draft opens in its preview only");
{
  const src = read("shopify-theme/snippets/os26-data.liquid"), a = src.indexOf("{%- assign os26_p = all_products['cobra-galvo"), b = src.indexOf("\n", src.indexOf("teasers: {")), piece = src.slice(src.lastIndexOf("{%- endcomment -%}", a) + 18, b);
  if (a < 0 || /os26_page/.test(piece)) fails.push("snippets/os26-data.liquid: teasers must be written on every page, the menu needs them");
}
if (fails.length) { console.error(`soon: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("soon: machines not for sale yet cannot be bought anywhere, and say so");
