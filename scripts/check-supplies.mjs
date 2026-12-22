/* Material and accessory pages (src/pages/Supply.jsx, sections/os26-supply.liquid): every colour has a family and a
   swatch, the facts name only products the catalog has, and the theme section prints no search-engine data (the
   StoreSEO app does, and the SEO team wants each kind once per page). */
import { readFileSync, readdirSync } from "node:fs";
import { CLOSER, CUT, FAMILIES, MATERIALS, ROTARIES, SHIPS_FREE, VERSION_FOR, family, swatch } from "../src/data/supplies.js";
import { oncePerFile, sized } from "../src/picurl.js";
const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8"));
const colors = JSON.parse(readFileSync("src/data/swatches.json", "utf8"));
const by = Object.fromEntries(products.map((p) => [p.handle, p]));
const fails = [];
for (const h of [...Object.keys(MATERIALS), ...Object.keys(ROTARIES), ...SHIPS_FREE, ...Object.keys(VERSION_FOR)]) if (!by[h]) fails.push(`src/data/supplies.js names "${h}", which is not in src/data/catalog.json`);
for (const p of products.filter((x) => x.kind === "material")) {
  if (!MATERIALS[p.handle]) fails.push(`"${p.handle}" is a material without facts in src/data/supplies.js (MATERIALS)`);
  for (const v of p.variants) {
    if (!colors[v.id]) fails.push(`${p.handle}: "${v.title}" has no measured colour: run scripts/build-swatches.py`);
    if (!FAMILIES.some(([k]) => k === family(v.title, colors[v.id]))) fails.push(`${p.handle}: "${v.title}" falls in no colour family`);
  }
}
/* Names whose family is easy to get wrong. */
for (const [name, want] of [["Dark Sage Green", "green"], ["Matte Coffee Brown", "orange"], ["Matte Arctic Blue", "blue"], ["Fluorescent Orange", "orange"], ["Matte Olive Green", "green"], ["Walnut to Black", "orange"], ["Black to Gold", "neutral"], ["Pastel Dusty Rose Pink", "pink"], ["Yellow Gold", "yellow"]]) if (family(name) !== want) fails.push(`family("${name}") is ${family(name)}, expected ${want}`);
for (const [h, versions] of Object.entries(VERSION_FOR)) for (const title of Object.values(versions).flat()) if (!by[h]?.variants.some((v) => v.title === title)) fails.push(`${h} has no version "${title}" (VERSION_FOR)`);
/* Versions whose names speak of different machines ("For X Series Only" / "For Hydra & X Series"): the page and the cart must know which goes with which. */
for (const p of products.filter((x) => x.kind !== "machine" && x.variants.length > 1)) {
  const kinds = new Set(p.variants.map((v) => ["X Series", "Hydra", "Cobra"].filter((k) => v.title?.includes(k)).join("+")).filter(Boolean));
  if (kinds.size > 1 && !VERSION_FOR[p.handle]) fails.push(`${p.handle}: its versions are for different machines (${[...kinds].join(" / ")}): say which goes with which in VERSION_FOR (src/data/supplies.js)`);
}
/* gpt-review 12-21 (blocked): two packs asked for, one in stock: "ships free" was worked out with the two that could not be added. */
const page = readFileSync("src/pages/Supply.jsx", "utf8");
if (!/const sum = .*gone\(v\.id\) \? 0 : v\.price \* n/.test(page) || !/if \(all \|\| gone\(variant\.id\)\) setQty\(1\)/.test(page) || !/if \(ok \|\| gone\(id\)\) set\(less\(list, id\)\)/.test(readFileSync("src/addPicked.js", "utf8"))) fails.push("src/pages/Supply.jsx: an option the store has no more of (gone) must leave the picked list and the free-shipping sum");
const section = readFileSync("shopify-theme/sections/os26-supply.liquid", "utf8").replace(/\{%-? comment -?%\}[\s\S]*?\{%-? endcomment -?%\}/g, "");
if (/ld\+json|structured_data/.test(section)) fails.push("sections/os26-supply.liquid prints search-engine data StoreSEO already prints");
if (/image_url(?!\s*:)/.test(section)) fails.push("sections/os26-supply.liquid: image_url needs a size (image_url: width: 1400), without one Shopify prints an error in its place");
/* The store's own corner rules (shop.css) must also move the assistant button above a product's bottom bar. */
if (!/html\.os26:has\(\.ip-bar\) \.ai-pill/.test(readFileSync("src/shopify/shop.css", "utf8"))) fails.push("src/shopify/shop.css: the assistant button covers Add to Cart in the bottom bar; keep the html.os26:has(.ip-bar) .ai-pill rule");
/* Swatches: cut in the same place by the page and by the script that measures the colours; crops stay inside the 1254 px pictures. */
const py = readFileSync("scripts/build-swatches.py", "utf8");
for (const [k, c] of Object.entries(CUT)) { const m = py.match(new RegExp(`"${k}": \\(([^)]*)\\)`)); if (!m || m[1].split(",").map(Number).join() !== c.join()) fails.push(`scripts/build-swatches.py: CUT for ${k} differs from src/data/supplies.js (${c})`); }
for (const [h, m] of Object.entries(MATERIALS)) for (const [label, [x, y, w, ht]] of [...(m.makes?.tiles || []), ...(m.sides?.tiles || [])]) if (x < 0 || y < 0 || x + w > 1254 || y + ht > 1254) fails.push(`${h}: the "${label}" crop runs outside its picture`);
/* Every material page has the same four groups of pictures; the grid of finished pieces has columns for 8, 9 or 10 of them. */
for (const [h, m] of Object.entries(MATERIALS)) {
  for (const k of ["photos", "makes", "sides", "stack"]) if (!m[k]) fails.push(`src/data/supplies.js: ${h} has no "${k}" pictures, the other material pages do`);
  for (const src of [...(m.photos || []), m.makes?.src, m.sides?.src, m.stack].filter(Boolean)) if (!/\/files\/[^/]+\.(webp|png|jpe?g)\?v=\d+/.test(src)) fails.push(`${h}: "${src}" is not the address of a store picture`);
  if (m.makes && ![8, 9, 10].includes(m.makes.tiles.length)) fails.push(`${h}: ${m.makes.tiles.length} finished pieces leave a gap in the grid; use 8, 9 or 10 (src/pages/Supply.jsx)`);
}
/* The gallery is square (the user asked for it): the frame and the small pictures. */
const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
if (!/\.su \.ip-stage-view \{[^}]*aspect-ratio: 1;/.test(css) || !/\.su \.ip-thumbs button \{ width: 70px; height: 70px;/.test(css)) fails.push("src/styles.css: the pictures on material and accessory pages must be square (.su .ip-stage-view and .su .ip-thumbs button)");
/* The store's photos of a rotary at work show PiBurn rotaries: they may not stand in for the Multi-Function Rotary Axis. */
for (const [title, , src] of CLOSER) if (/piburn|kb-how-to|Laser_Rotary|Rotary_Passthrough|How_to_Set_Up/i.test(src)) fails.push(`src/data/supplies.js CLOSER "${title}": this photo shows another rotary, use one of the rotary axis itself`);
/* Shopify drops a section whose name is longer than 25 characters, and the upload reports no error. */
for (const f of readdirSync("shopify-theme/sections").filter((x) => x.endsWith(".liquid"))) {
  const json = readFileSync(`shopify-theme/sections/${f}`, "utf8").match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema/)?.[1];
  const name = json ? JSON.parse(json).name : "";
  if (typeof name === "string" && name.length > 25) fails.push(`sections/${f}: the schema name "${name}" has ${name.length} characters; Shopify takes 25 at most, shorten it`);
}
/* 12-22: PiBurn OMNI said "01 / 10" with 9 pictures: the store's address and the catalog's name the same file. */
{
  const a = "https://www.1laser.com/cdn/shop/files/x.png?v=1&width=1400", b = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/x.png?v=1", c = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/y.png?v=1", d = "https://www.1laser.com/cdn/shop/products/x.png?v=1", e = "https://cdn.shopify.com/s/files/1/1234/5678/9012/files/x.png?v=1";
  if (oncePerFile([a, c, null, b, d, e]).join() !== [a, c, d, e].join()) fails.push("src/picurl.js: oncePerFile keeps one address per file, in the order given, and never drops another file of the same name");
  for (const [src, want] of [[a, "https://www.1laser.com/cdn/shop/files/x.png?v=1&width=96"], ["//h/x.png?width=1400&width=160", "//h/x.png?width=96"], ["//h/x.png?width=5&v=1&crop=center", "//h/x.png?v=1&crop=center&width=96"], ["//h/x.png", "//h/x.png?width=96"]]) if (sized(src, 96) !== want) fails.push(`src/picurl.js: sized("${src}", 96) gives ${sized(src, 96)}, not ${want}`);
  if ((swatch(a, "acrylic", 96).match(/width=/g) || []).filter((x) => x === "width=").length !== 2 || !/&crop_width=\d+&crop_height=\d+&width=96$/.test(swatch(a, "acrylic", 96))) fails.push("src/data/supplies.js part(): a colour's picture asks for one width only (use bare)");
  if ((page.match(/const photos = oncePerFile\(/g) || []).length !== 2) fails.push("src/pages/Supply.jsx: a product's pictures go through oncePerFile, or the first one shows twice");
  if (!/const pictureOf = \(v\) => own\(\)\.pics\?\.\[v\.id\] \|\|/.test(page)) fails.push("src/pages/Supply.jsx pictureOf: the store's address first (the page was drawn with it), or the first picture is fetched twice and jumps");
}
if (fails.length) { console.error("Material and accessory pages:\n  " + fails.join("\n  ")); process.exit(1); }
console.log(`supplies: ${Object.keys(MATERIALS).length} materials, ${Object.keys(ROTARIES).length} rotaries, every colour has a family and a swatch`);
