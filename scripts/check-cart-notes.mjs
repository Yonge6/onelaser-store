/* The cart drawer's returns line (snippets/os26-cart-notes.liquid, written by scripts/cart-drawer-snippets.mjs). The
   Refund Policy makes software and services final sale, so the 30-day promise may only be shown when something
   returnable is in the cart, and final-sale items must be named. Run by npm run theme, after shopify-theme.mjs. */
import { readFileSync } from "node:fs";
import { DRAWER_FINAL_SALE } from "../src/data/site.js";

const f = "shopify-theme/snippets/os26-cart-notes.liquid";
const s = readFileSync(f, "utf8");
const bad = [];
const promise = s.indexOf("30-day"); // not the "30" of the phone number
const guard = s.lastIndexOf("{% if os26_back %}", promise);
if (promise < 0) bad.push("the returns line is missing");
else if (guard < 0 || s.slice(guard, promise).includes("{% endif %}")) bad.push("the 30-day returns promise must sit inside {% if os26_back %} (set only when a returnable item is in the cart)");
for (const h of DRAWER_FINAL_SALE) if (!s.includes(h)) bad.push(`final-sale product "${h}" (DRAWER_FINAL_SALE) is not in the snippet's final-sale list`);
if (!s.includes("'Consultation'")) bad.push("products of type Consultation (training, services) must count as final sale");
if (!/type == 'Refurbished machine'\s*assign os26_refurb = true\s*(?:assign os26_machine = true\s*)?elsif/.test(s) || !/if os26_refurb %}[^{]*final sale/.test(s)) bad.push("products of type 'Refurbished machine' are final sale: they must not count as returnable, and the line must say so");
if (!/os26_final[^]*final sale/i.test(s)) bad.push('when a final-sale item is in the cart, the line must say so ("final sale")');
// the warranty badge: 3/2/1 years only for a cart whose machines all have it (Warranty Policy: X Series and Hydra)
const w = readFileSync("shopify-theme/snippets/os26-cart-warranty.liquid", "utf8"), drawer = readFileSync("theme-patches/cart-drawer.liquid", "utf8");
if (!/if os26_three and os26_one == false and os26_other == false -%\}<p>3\/2\/1-Year Warranty/.test(w) || !/contains 'cobra'\s*assign os26_one = true/.test(w) || !/else -%\}<p>Limited Warranty/.test(w)) bad.push("os26-cart-warranty: 3/2/1 years is for X Series and Hydra carts only, 1 year for Cobra, else \"Limited Warranty\"");
// each badge it can show is in the cart's word list, so it changes with the language on every page (number gaps as {0})
{ const keys = JSON.parse(readFileSync("src/locales/pages/cart/keys.json", "utf8")); let n = 0;
  for (const m of w.matchAll(/<p>([^<]+)<\/p>/g)) { n += 1; let i = 0; const k = m[1].replace(/\d+/g, () => `{${i++}}`); if (!keys.includes(k)) bad.push(`os26-cart-warranty: "${m[1]}" has no entry "${k}" in src/locales/pages/cart/keys.json (and zh, ja, es, fr, de beside it): the badge would stay English`); }
  if (n < 3) bad.push("os26-cart-warranty: its three badges were not found as <p>…</p>"); }
if (!/contains 'Warranty' -%\}\{% render 'os26-cart-warranty' %\}/.test(drawer)) bad.push("theme-patches/cart-drawer.liquid: the warranty badge must come from os26-cart-warranty");
/* "Pairs well with your machine", drawn for real: an accessory sold in versions is offered in the version for every machine
   in the cart, or not at all. An XRF next to a Hydra once got the Hydra's PiBurn OMNI (gpt-review 12-21). */
{
  const { Liquid } = await import("liquidjs"), { VERSION_FOR } = await import("../src/data/supplies.js");
  const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8")), OMNI = "piburn-omni-for-onelaser";
  const engine = new Liquid({ strictFilters: false }); for (const x of ["money", "image_url", "image_tag"]) engine.registerFilter(x, () => "");
  const src = readFileSync("shopify-theme/snippets/os26-cart-pairs.liquid", "utf8").replace(/\{%-? doc -?%\}[^]*?\{%-? enddoc -?%\}/, "");
  const only = products.find((p) => p.handle === OMNI), pick = (h) => products.find((p) => p.handle.startsWith(h)).handle;
  const LENS = "2-inch-focal-lens-laser-engraver", lens = products.find((p) => p.handle === LENS), of = (h, title, vs) => ({ id: 1, available: true, handle: h, title, url: "/o", has_only_default_variant: vs.length < 2, selected_or_first_available_variant: { id: vs[0].id, title: vs[0].title, available: true }, variants: vs.map((v) => ({ id: v.id, title: v.title, available: true })) });
  const drawnLens = (...hs) => engine.parseAndRender(src, { all_products: { [LENS]: of(LENS, "Lens", lens.variants) }, cart: { items: hs.map((h) => ({ product: { handle: h, type: "Laser" } })) } });
  const drawn = (...hs) => engine.parseAndRender(src, { all_products: { [OMNI]: { id: 1, available: true, handle: OMNI, title: "OMNI", url: "/o", variants: only.variants.map((v) => ({ id: v.id, title: v.title, available: true })) } }, cart: { items: hs.map((h) => ({ product: { handle: h, type: "Laser" } })) } });
  const X = pick("onelaser-xrf"), H = pick("hydra-9-gen-2"), C = pick("cobra-10"), hyd = VERSION_FOR[OMNI].hg2rf[0];
  for (const [hs, want] of [[[H], true], [[C, H], true], [[X, H], false], [[H, X], false], [[X, C], false]]) if ((await drawn(...hs)).includes(`(${hyd})`) !== want) bad.push(`os26-cart-pairs with ${hs.join(" + ")}: the PiBurn OMNI for Hydra/Cobra must ${want ? "" : "not "}be offered (versionOf in scripts/cart-drawer-snippets.mjs counts every machine in the cart)`);
  /* third round (blocked): next to a Hydra and an XRF the first lens in stock went in, 1.5", which is for Hydra only, and nothing said so */
  for (const hs of [[H, X], [X, H]]) { const d = await drawnLens(...hs), named = (d.match(/Lens \(([^)]*)\)/)?.[1] || "").replace(/&#34;|&quot;/g, '"').replace(/&amp;/g, "&");
    const sold = d.includes("os26-cd-add"); const ok = VERSION_FOR[LENS].x.includes(named);
    if (sold && !ok) bad.push(`os26-cart-pairs with ${hs.join(" + ")}: the lens offered is "${named}"; it must be one for the X Series, and named (versions in scripts/cart-drawer-snippets.mjs)`);
    if (!sold) bad.push(`os26-cart-pairs with ${hs.join(" + ")}: no lens is offered`); }
}
/* Every machine is offered with sheets to work with (the user, 12-22: "所有机器 都可以搭配材料来卖"): three on the cart page, two in the
   drawer, the others when "Show others" is pressed (swap.js, scripts/check-swap.mjs), in stock, not in the cart yet, and the color that is named is the one "Add" takes. */
{
  const { Liquid } = await import("liquidjs"), { MATERIALS } = await import("../src/data/supplies.js"), { DRAWER_MACHINES } = await import("../src/data/site.js");
  const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8")), engine = new Liquid({ strictFilters: false });
  engine.registerFilter("money", (x) => `$${x / 100}`); for (const x of ["image_url", "image_tag"]) engine.registerFilter(x, () => "");
  const src = readFileSync("shopify-theme/snippets/os26-cart-pairs.liquid", "utf8").replace(/\{%-? doc -?%\}[^]*?\{%-? enddoc -?%\}/, "");
  const sheets = Object.keys(MATERIALS), all = (out = []) => Object.fromEntries(products.filter((p) => p.kind !== "machine" && !out.includes(p.handle)).map((p) => { const vs = p.variants.map((v, i) => ({ id: `${p.handle}#${i}`, title: v.title, available: i > 0 || p.variants.length < 2, price: 100 })); return [p.handle, { id: p.handle, handle: p.handle, title: p.title, url: `/products/${p.handle}`, available: true, has_only_default_variant: vs.length < 2, variants: vs, selected_or_first_available_variant: vs.find((v) => v.available) }]; }));
  const drawn = async (items, out) => { const html = await engine.parseAndRender(src, { all_products: all(out), cart: { items: items.map(([handle, type, now]) => ({ product: { handle, type, metafields: { refurb: { new_handle: { value: now } } } } })) } });
    return [...html.matchAll(/<li class="([^"]*)">([^]*?)<\/li>/g)].map(([, cls, body]) => ({ sheet: /os26-cd-sheet/.test(cls), more: /os26-cd-more/.test(cls), handle: /products\/([\w-]+)/.exec(body)[1], id: /data-os26-pair="([^"]*)"/.exec(body)?.[1], color: /os26-cd-pair-opt"><span>([^<]*)/.exec(body)?.[1] })); };
  const machines = [...products.filter((p) => p.kind === "machine").map((p) => p.handle), ...Object.keys(DRAWER_MACHINES), "a-new-machine", "a-refurbished-one"];
  for (const h of machines.filter((x) => !x.includes("cobra-galvo"))) { // its own rule is below
    const got = (await drawn([[h, h === "a-refurbished-one" ? "Refurbished machine" : "Laser"]])).filter((x) => x.sheet);
    if (got.length < 3 || got.filter((x) => !x.more).length !== 2) bad.push(`os26-cart-pairs with ${h}: ${got.length} materials, ${got.filter((x) => !x.more).length} of them in the drawer; at least 3, and 2 expected (DRAWER_MATERIALS in src/data/site.js)`);
    if (/vertigo/.test(h) && got.some((x) => !/leatherette/.test(x.handle))) bad.push(`os26-cart-pairs with ${h}: a flat acrylic sheet is no use on a machine for round pieces`);
    for (const x of got) { const v = all()[x.handle].variants.find((y) => y.id === x.id); if (!v?.available || v.title.replace(/"/g, "&#34;") !== x.color) bad.push(`os26-cart-pairs with ${h}: ${x.handle} names "${x.color}" but adds "${v?.title}"`); }
  }
  /* the Cobra Galvo marks metal, no sheet we sell; our software and training still go with it, and a CO₂ machine beside it keeps its sheets (gpt-review 12-24, blocked) */
  {
    const G = "cobra-galvo-fiber-laser-marking-machine", got = await drawn([[G, "Laser"]]), both = await drawn([[G, "Laser"], [products.find((p) => p.kind === "machine").handle, "Laser"]]);
    const OURS = "engineer-1-on-1-training-support,lightburn-software-pro-license-key", used = await drawn([["refurbished-cobra-galvo-f30", "Refurbished machine", ""]]);
    for (const list of [got, used]) if (list.map((x) => x.handle).sort().join() !== OURS) bad.push(`os26-cart-pairs with only the Cobra Galvo, new or refurbished: ${list.map((x) => x.handle.slice(0, 40)) || "nothing"}; no sheet (DRAWER_MATERIALS.galvo in src/data/site.js), but LightBurn and training`);
    if (!both.some((x) => x.sheet)) bad.push("os26-cart-pairs: next to a Cobra Galvo another machine lost its sheets");
  }
  /* refurbished: sheets for the machine it is; one that does not say gets only what every machine can work with */
  for (const [handle, now, flat] of [["refurbished-a1", "vertigo-vertical-laser-engraver", false], ["refurbished-vertigo-a2", "", false], ["refurbished-a3", "", false], ["refurbished-a4", "onelaser-xrf-desktop-laser-machine", true]]) {
    const got = (await drawn([[handle, "Refurbished machine", now]])).filter((x) => x.sheet);
    if (got.length < 3 || got.some((x) => !/leatherette/.test(x.handle)) !== flat) bad.push(`os26-cart-pairs with ${handle} (new_handle "${now}"): ${got.map((x) => x.handle.slice(0, 40))}; acrylic ${flat ? "must" : "must not"} be among them`);
  }
  const M = machines[0], first = (await drawn([[M, "Laser"]])).find((x) => x.sheet).handle;
  if ((await drawn([[M, "Laser"], [first, ""]])).some((x) => x.handle === first)) bad.push("os26-cart-pairs: a material already in the cart is offered again");
  if ((await drawn([[M, "Laser"]], [first])).some((x) => x.handle === first)) bad.push("os26-cart-pairs: a material the store does not have is offered");
  if ((await drawn([[sheets[0], ""]])).length) bad.push("os26-cart-pairs: a cart without a machine has nothing that pairs with it");
}
if (bad.length) { console.error(`${f}:\n  ${bad.join("\n  ")}\nFix the "notes" snippet in scripts/cart-drawer-snippets.mjs.`); process.exit(1); }
console.log("cart notes: the returns promise is shown only with returnable items");
