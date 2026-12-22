/* Clearance (collection "limited-offers", src/pages/Clearance.jsx) and the category tiles. Run by npm run theme.
   Fails when: a machine that cannot be bought could be shown, the menu entry is missing or could lead to an empty page,
   a price is written into the code, or an "All" tile shows a single product's photo again. */
import { existsSync, readFileSync } from "node:fs";
import { LIST_TILES, TILE_OF } from "../src/data/listPages.js";

const read = (f) => readFileSync(f, "utf8");
const bad = [];
const need = (ok, why) => { if (!ok) bad.push(why); };
const page = read("src/pages/Clearance.jsx"), site = read("src/data/site.js"), data = read("shopify-theme/snippets/os26-data.liquid"), list = read("shopify-theme/sections/os26-collection.liquid"), col = read("src/pages/Collection.jsx");

need(/\.cl-add\.added \{ background: #ed6b1a;/.test(read("src/list.css")), "list.css: Add to Cart on the clearance page is the store's orange #ed6b1a (the user), not red");
need(!/largest piece/i.test(read("src/components/Glance.jsx").replace(/\/\*[\s\S]*?\*\//g, "")), 'Glance.jsx: the bed is the "Work area", never "the largest piece": Hydra and Cobra take longer stock through their doors');
need(/products\.filter\(\(p\) => p\.available && /.test(page), "Clearance.jsx: only machines that can be bought may be listed (p.available); a sold-out one leaves the page");
need(!/t\("Sold [Oo]ut"\)|t\("Out of stock"\)/.test(page), "Clearance.jsx: nothing here reads \"Sold out\"; the machine is left out instead");
need(!/\$\s?\d/.test(page.replace(/\/\*[^]*?\*\//g, "")), "Clearance.jsx: no price in the code; it comes from the store");
need(/collection\.handle == 'limited-offers' and p\.available == false -%\}\{%- continue/.test(list), "os26-collection.liquid: the cards drawn before the script starts must leave sold-out clearance machines out too");
need(/props\.handle === "clearance" \? <Clearance/.test(col), "Collection.jsx: the clearance collection must open its own page");
need(/\["Clearance", "\/collections\/clearance"\]/.test(site) && site.indexOf('["Clearance", ') < site.indexOf('label: "Accessories"'), "site.js: Clearance belongs in the Lasers menu");
for (const h of ["refurbished", "limited-offers"]) {
  need(data.includes(`#os26-header a[href*="/collections/${h}"],.mobile-nav a[href*="/collections/${h}"]{display:none!important}`), `os26-data.liquid: the menu link to ${h} must be hidden on computers and phones while nothing can be bought there`);
  need(data.includes(`#os26-header li:has(>a[href*="/collections/${h}"]){display:none!important}`), `os26-data.liquid: hide the whole menu line of ${h}, or an empty line stays behind`);
}
need(/collections\['limited-offers'\]\.products -%\}\{%- if p\.available -%\}\{%- assign os26_clear = true/.test(data), "os26-data.liquid: the Clearance entry shows only while one of its machines can be bought");

/* "All" stands for the whole group: a picture of several products, never the photo of the category beside it (the user, 12-21) */
for (const k of ["machines", "accessories", "materials"]) need(LIST_TILES[k] && existsSync(`public/assets/${LIST_TILES[k]}`), `listPages.js: LIST_TILES.${k} needs a group picture in public/assets/list`);
need(/LIST_TILES\[h\] \? asset\(LIST_TILES\[h\]\)/.test(col), "Collection.jsx: the category tiles must use LIST_TILES, or \"All\" shows the first product's photo again");
need(new Set(Object.values(LIST_TILES)).size === Object.keys(LIST_TILES).length && TILE_OF["previous-generation"], "listPages.js: two tiles must not share a picture");

if (bad.length) { console.error(`Clearance and category tiles:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log("clearance: only machines in stock, menu entry hides itself; every \"All\" tile shows the group");
