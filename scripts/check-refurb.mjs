/* Refurbished machines (docs/refurbished.md): what the pages must keep, so an unfinished, sold or wrongly described
   machine is never offered. Run by npm run theme. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const read = (f) => readFileSync(`shopify-theme/${f}`, "utf8").replace(/\{%-?\s*comment\s*-?%\}[^]*?\{%-?\s*endcomment\s*-?%\}/g, "");
const list = read("sections/os26-refurb.liquid"), item = read("sections/os26-refurb-item.liquid"), todo = read("snippets/os26-refurb-check.liquid"), data = read("snippets/os26-data.liquid");
const bad = [];
const need = (ok, why) => { if (!ok) bad.push(why); };
const form = item.indexOf("elsif rf_todo == blank"), buyAt = item.indexOf("render 'os26-refurb-buy', p: product -%}"), final = item.indexOf("Final sale:");
need(form > 0 && buyAt > form && !/els|endif/.test(item.slice(form + 5, buyAt)), "os26-refurb-item: Buy now must sit inside {% elsif rf_todo == blank %}");
need(list.indexOf("Final sale:") > 0 && list.indexOf("Final sale:") < list.indexOf("{{ rf_rows }}"), "os26-refurb: the final-sale line must stand above the machines, whose buttons lead straight to checkout");
need(/RMA \{\{ p\.variants\.first\.sku/.test(list) && /RMA \{\{ rf_rma/.test(item) && /rf_site_ok and rf_no > 999 and rf_no_text == rf_parts\.last/.test(todo) && /x \| strip\s*if x_bare == ''\s*assign rf_rma_ok = false/.test(todo), "the RMA number shown must be the SKU (it is what the order and the warehouse see), and a machine without one must not be sold");
need(final > 0 && final < buyAt, "os26-refurb-item: the final-sale line must stand above the buy button");
need(/if rf_todo != blank -%}\s*\{%- continue/.test(list) && /unless p\.available -%}\s*\{%- continue/.test(list), "os26-refurb: sold and unfinished machines must be left out of the list");
need(/if rf_n == 0 and rf_draft/.test(list) && /if theme\.role != 'main' -%}\{%- assign rf_draft = true/.test(list), "os26-refurb: sample machines may be printed only when theme.role is not 'main'");
need(/collections\['refurbished'\]\.products limit: 50/.test(data) && /collection\.products limit: 50/.test(list), "the menu link and the list must look at the same machines (limit: 50 in both), or the link leads to an empty list or is missing");
need(/if theme\.role != 'main' and product\.type != 'Refurbished machine'[^%]*-%}\s*\{%- assign rf_sample = section/.test(item), "os26-refurb-item: the sample may be shown only when theme.role is not 'main'");
need(/os26-refurb-check/.test(data) && /os26_refurb == 'none'[^]*display:none/.test(data), "os26-data: the menu link must stay hidden while no refurbished machine can be bought");
need(/product\.type == 'Refurbished machine' and template\.suffix != 'os26-refurb'[^]*?location\.replace/.test(data), "os26-data: a refurbished machine opened with another template must be sent to its own, or it can be bought while unfinished");
need(/\["All laser machines", "\/collections\/machines"\], \.\.\.\(SHOP \? \[\["Refurbished", REFURB_URL\]\] : \[\]\)/.test(readFileSync("src/data/site.js", "utf8")) && (readFileSync("src/data/site.js", "utf8").match(/"Refurbished"/g) || []).length === 1, "site.js: Refurbished stands in the Lasers menu right under \"All laser machines\", and only there (the user, 12-21)");
need(/\.mobile-nav a\[href\*="\/collections\/refurbished"\]/.test(data), "os26-data: the menu link must be hidden on phones too while nothing is on sale");
need(!/warranty_days/.test(list + item + todo), "refurbished pages: the warranty is one length for all (snippets/os26-refurb-days.liquid); a length per machine would contradict the line above the list");
/* Fixed words of the pages in every language (data-t, src/shopify/refurb.js). */
{
  const js = readFileSync("src/shopify/refurb.js", "utf8"), all = list + item + ["buy", "more", "model"].map((f) => read(`snippets/os26-refurb-${f}.liquid`)).join("");
  const keys = [...new Set([...[...all.matchAll(/data-[ta]="([^"{]+(?:\{n\}[^"]*)?|\{n\}[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")), ...[...js.matchAll(/(?:(?:sold|retry): |data-a=)"([^"]+)"/g)].map((m) => m[1])])];
  for (const code of ["zh", "ja", "es", "fr", "de"]) {
    const dict = (await import(`../src/locales/${code}.js`)).default;
    for (const k of keys) need(dict[k], `src/locales/${code}.js: "${k}" (refurbished pages) has no translation`);
  }
}
/* Buy now is really pressed, against a pretend store. */
{
  const { build } = await import("esbuild");
  const r = await build({ entryPoints: ["src/shopify/refurb.js"], bundle: true, write: false, format: "esm", platform: "neutral", define: { __OS26_SHOP__: "true" }, mainFields: ["module", "main"], external: ["react"], logLevel: "error" });
  const { figure } = await import("../src/i18n.js");
  const { buy } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text.replace(/import \{[^}]*\} from "react";/, "const useSyncExternalStore = () => {};")).toString("base64"));
  for (const [s, code, want] of [["1,200 mm/s · 3G", "de", "1200 mm/s · 3G"], ["58 × 41 × 26 in (1,470 × 1,040 × 670 mm)", "fr", "58 × 41 × 26 in (1470 × 1040 × 670 mm)"], ["1,200 mm/s (vector 1,500)", "es", "1200 mm/s (vector 1500)"], ["$8,399", "de", "$8,399"], ["1,200 mm/s", "en", "1,200 mm/s"], ["1,200 mm/s", "zh", "1,200 mm/s"]]) need(figure(s, code) === want, `i18n.js figure("${s}", "${code}") gives "${figure(s, code)}", expected "${want}": a comma reads as a decimal point in German, Spanish and French`);
  delete AbortSignal.timeout; // browsers without it must be able to buy
  const store = (add, cart, page) => { globalThis.fetch = async (u) => { const a = /add/.test(u) ? add : /cart/.test(u) ? cart : page; if (a === "down") throw new Error("offline"); return typeof a === "number" ? { ok: a < 400, status: a, json: async () => ({}) } : { ok: true, status: 200, json: async () => (Array.isArray(a) ? { items: a.map((id) => ({ variant_id: id })) } : { variants: [{ id: 7, available: a.available }] }) }; }; };
  const HERE = { available: true }, GONE = { available: false };
  for (const [name, add, cart, page, want] of [["added", 200, [], HERE, "checkout"], ["already in this cart", 422, [7], GONE, "checkout"], ["someone else bought it", 422, [], GONE, "sold"], ["bought and taken down", 422, [], 404, "sold"],
    ["refused for another reason, still in stock", 422, [], HERE, "retry"], ["refused, stock unknown", 422, [], 500, "retry"], ["the answer got lost but it is in the cart", "down", [7], HERE, "checkout"], ["no connection", "down", "down", "down", "retry"],
    ["the store is busy", 429, [], HERE, "retry"], ["refused, and the cart cannot be read", 422, "down", GONE, "retry"], ["refused, and the cart answers an error", 422, 500, GONE, "retry"], ["refused, and the cart is busy", 422, 429, GONE, "retry"]]) {
    store(add, cart, page);
    const got = await buy("7", "/products/x");
    need(got === want, `Buy now, ${name}: got "${got}", expected "${want}"`);
  }
}
/* The assistant is really asked (its code bundled as in the theme build): on a refurbished page, with one in the cart,
   and as usual. New-machine promises (30 days, 3 years) may show only outside refurbished pages, after the refurbished terms. */
{
  const { build } = await import("esbuild");
  const out = join(mkdtempSync(join(tmpdir(), "os26-refurb-")), "assistant.mjs");
  await build({ entryPoints: ["src/components/Assistant.jsx"], bundle: true, format: "esm", platform: "node", outfile: out, jsx: "automatic", logLevel: "error",
    define: { __OS26_SHOP__: "true", "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".svg": "empty", ".css": "empty" },
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {}, append() {}, addEventListener() {} });
  globalThis.window = Object.assign(globalThis, { __OS26__: { cart: {} }, history: {}, location: { pathname: "/", search: "", hostname: "x", href: "https://x/" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
  for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, k, { value: store, configurable: true });
  globalThis.document = { documentElement: { ...el(), lang: "en" }, body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
  const { reply, normalize } = await import(pathToFileURL(out).href);
  rmSync(dirname(out), { recursive: true, force: true });
  const flat = (x) => (x == null || x === false ? "" : Array.isArray(x) ? x.map(flat).join(" ") : typeof x === "object" ? flat(x.tpl) : String(x));
  const ask = (q, data) => { window.__OS26__ = { cart: {}, ...data }; return flat(reply(normalize(q), null)?.text); };
  const NEW = /30 days|30-day|3-year|3 years/i, FINAL = /final sale/i;
  const page = { view: "os26-refurb" }, only = { cart: { refurb: "only" } }, mixed = { cart: { refurb: "mixed" } };
  for (const q of ["How much is shipping?", "When will it be delivered?", "Can I return this machine?", "Shipping and returns", "What warranty do I get?", "What warranties are included?", "Can I get a refund or exchange?",
    "What is your policy on sending it back?", "Can I ship it back?", "Money back?", "What if I don't like it?", "Is it covered if it breaks?", "这台能退吗", "翻新机可以退吗，运费谁出？", "质保多久"]) {
    const a = ask(q, page), o = ask(q, only), m = ask(q, mixed), u = ask(q, {});
    for (const [where, x] of [["on a refurbished page", a], ["with only a refurbished machine in the cart", o]]) {
      need(!NEW.test(x), `assistant ${where}, "${q}": promises the new machines' terms ("${x}")`);
      if (/shipping|deliver/i.test(q)) need(/freight/.test(x), `assistant ${where}, "${q}": does not answer about shipping ("${x}")`);
      if (/return|warrant|refund|back|退|质保/i.test(q)) need(FINAL.test(x), `assistant ${where}, "${q}": does not say final sale ("${x}")`);
    }
    if (NEW.test(m)) need(FINAL.test(m) && /For new machines:/.test(m) && m.search(FINAL) < m.search(/For new machines:/) && m.search(/For new machines:/) < m.search(NEW), `assistant with a mixed cart, "${q}": refurbished terms first, the usual ones marked as being for new machines ("${m}")`);
    if (!q.includes("翻新")) need(!FINAL.test(u), `assistant without any refurbished machine, "${q}": must answer as usual ("${u}")`);
  }
  need(FINAL.test(ask("Can I return a refurbished machine?", {})) && FINAL.test(ask("Can I ship a refurbished machine back?", {})), "assistant: a question that names refurbished machines must get their terms on any page");
}
/* One-tap Add buttons are drawn from the product data: a refurbished machine must not be in it. */
need(/unless p\.type == 'Refurbished machine'/.test(read("snippets/os26-product-data.liquid")), "os26-product-data: must print nothing for a refurbished machine, or listings and the assistant can add it to the cart");
need(/if p\.type == 'Refurbished machine' -%}\{%- continue/.test(read("sections/os26-collection.liquid")), "os26-collection: refurbished machines must be left out of the general listing");
need(/collection\.handle == 'refurbished' and template\.suffix != 'os26-refurb'[^]*?location\.replace/.test(data), "os26-data: /collections/refurbished opened with another template must be sent to its own");
need(/refurb: \{\{ os26_cart_refurb/.test(data) && /count = cart\.item_count[^;]*; noteRefurb\(/.test(readFileSync("src/shopify/cart.js", "utf8")), "os26-data and cart.js refresh(): the page must know, and keep knowing, that a refurbished machine is in the cart");
for (const w of ["price{%", "RMA number as the SKU", "what is included", "condition", "below the new machine", "stock of exactly 1"]) need(todo.includes(w), `os26-refurb-check: no longer checks "${w.replace("{%", "")}"`);
for (const [f, s] of [["os26-refurb", list], ["os26-refurb-item", item], ["os26-refurb-more", read("snippets/os26-refurb-more.liquid")]]) {
  const w = /\bas[- ]is\b|sold out|like new|certified|30-day returns/i.exec(s);
  need(!w, `${f}: says "${w?.[0]}". "As is" clashes with the written warranty, "sold out" must never show, and nothing promises more than "refurbished"`);
}
/* The RMA number as the store really reads it: the snippet is rendered with right and wrong numbers (gpt-review 12-21). */
const { Liquid } = await import("liquidjs");
const engine = new Liquid(), snippet = engine.parse(readFileSync("shopify-theme/snippets/os26-refurb-check.liquid", "utf8").replace(/\{% doc %\}[^]*?\{% enddoc %\}/, ""));
const missing = (sku) => engine.renderSync(snippet, { p: { type: "Refurbished machine", price: 100, featured_image: { alt: "This machine" }, metafields: { refurb: { condition: { value: "Good" }, included: { value: "Machine" } } }, variants: Object.assign([{ sku, inventory_management: "shopify", inventory_policy: "deny", inventory_quantity: 1 }], { first: { sku, inventory_management: "shopify", inventory_policy: "deny", inventory_quantity: 1 } }) } }).trim();
for (const sku of ["RE-OCL-HRA07-8038-US01-10656", "RE-X-US02-1000"]) need(!missing(sku), `os26-refurb-check: ${sku} is a right RMA number, but the page says "${missing(sku)}" is missing`);
for (const sku of ["RE-X-US-10656", "RE-X-USXYZ-10656", "RE-X-US1-10656", "RE-X-US011-10656", "RE-X-USA1-10656", "RE-X-US0A-10656", "RE-X-CA01-10656", "RE--US01-10656", "RE-US01-10656", "RE-X-US01-10656-2044", "RE-X-US01-10656A", "X-Y-US01-10656", "RE-X-US01", ""]) need(/RMA number/.test(missing(sku)), `os26-refurb-check: "${sku}" is no RMA number (RE-model-US and two digits-serial), but the machine could be sold with it`);
/* The figures shown must be those of the machine's own model, and none at all for a model nobody has written down. */
{
  const { REFURB_MODELS } = await import("../src/data/refurb.js");
  const icons = { "os26-feature-icon": readFileSync("shopify-theme/snippets/os26-feature-icon.liquid", "utf8") };
  const eng = new Liquid({ templates: icons }), model = eng.parse(readFileSync("shopify-theme/snippets/os26-refurb-model.liquid", "utf8").replace(/\{% doc %\}[^]*?\{% enddoc %\}/, ""));
  const show = (sku, m, part = "specs") => eng.renderSync(model, { sku, model: m, part }).trim();
  for (const [sku, want] of [["RE-OCL-HRA07-8038-US01-10656", "80W CO₂ glass + 38W RF"], ["RE-ODL-XRF-38-US01-11019", "38W RF CO₂"], ["RE-ODL-XT-55-US01-10443", "55W CO₂ glass tube"]]) need(show(sku).includes(want), `os26-refurb-model: ${sku} must show "${want}"`);
  for (const sku of ["RE-OCL-HRA09-10038-US01-10001", "RE-ODL-XRF2-38-US01-10001", "RE-ODL-XRF-38-GEN2-US01-11019", "RE-ODL-XRF-38-USBC-US01-11019", "RE-ODL-XRF-38-GEN2-11019", "RE-ODL-XRF-38-USBC-11019", "RE-ODL-XRF-38-US01-abc", "RE-ODL-XRF-38-US01-999", "RE-ODL-XRF-38", "US01-11019", ""]) need(!show(sku) && !show(sku, undefined, "points"), `os26-refurb-model: "${sku}" is no known model, but figures are shown`);
  need(show("RE-ODL-XRF-38-US01-11019", "cobra-10").includes("100W"), "os26-refurb-model: the refurb.model metafield must win over the RMA number");
  for (const part of ["specs", "points", "cards"]) for (const id of Object.keys(REFURB_MODELS)) need(!/30,000|Tube life/i.test(show("", id, part)), `os26-refurb-model, ${id} (${part}): how long a new laser tube lasts must not be said of a used machine`);
  need(/overflow-wrap: anywhere/.test(/\.rf-specs dt, \.rf-specs dd \{[^}]*\}/.exec(readFileSync("src/shopify/refurb.css", "utf8"))?.[0] || ""), "refurb.css: names and figures of the spec table must be able to break (overflow-wrap: anywhere), or a long German word runs over the figure beside it");
  for (const [id, m] of Object.entries(REFURB_MODELS)) { need(m.specs?.["Laser source"] && m.specs["Work area"], `src/data/refurb.js: ${id} has no laser source or work area`); const lines = show("", id, "points").split("<li>").slice(1); need(lines.length && lines.every((x) => /<svg[^>]*>\s*<(path|circle|rect)/.test(x)), `os26-refurb-model: ${id} has a line without its icon`); }
}
/* The zoomed photo (gpt-review 12-22, blocked twice): it works with the plain dialogs of older browsers (src/dialog.js), and
   keeps a place of its own, because the row behind it may still be gliding when it opens. */
{
  const js = readFileSync("src/shopify/refurb.js", "utf8"), zoom = js.slice(js.indexOf('box.className = "rf-zoom"'), js.indexOf("const open = "));
  need(zoom.length > 200 && /typeof box\.showModal === "function"/.test(js) && !/HTMLDialogElement/.test(js), "refurb.js: ask the dialog itself for showModal; HTMLDialogElement is missing in browsers src/dialog.js serves");
  need(/showModal\(\); box\.querySelector\("\.rf-shut"\)\.focus\(\)/.test(js), "refurb.js: opening the zoomed photo must move the focus into it, or the arrow keys do nothing in older browsers");
  need(!/show\(at |\bat = |slides\[at\]/.test(zoom), "refurb.js: inside the zoomed photo use its own place (now), not the gallery's (at)");
}
/* The page of one machine as the store prints it: on sale, sold, unfinished, and the draft theme's sample. */
{
  const plain = (f) => readFileSync(`shopify-theme/${f}`, "utf8").replace(/\{% (doc|schema) %\}[^]*?\{% end\1 %\}/g, "");
  const templates = Object.fromEntries(["buy", "check", "days", "model", "more"].map((n) => [`os26-refurb-${n}`, plain(`snippets/os26-refurb-${n}.liquid`)]).concat([["os26-feature-icon", plain("snippets/os26-feature-icon.liquid")]]));
  const eng = new Liquid({ templates });
  for (const f of ["asset_url", "payment_type_svg_tag", "money_without_trailing_zeros"]) eng.registerFilter(f, (x) => String(x));
  eng.registerFilter("image_url", (x) => x.src);
  const tpl = eng.parse(plain("sections/os26-refurb-item.liquid"));
  const draw = (over, role = "main", blocks = []) => {
    const v = { id: 9, sku: "RE-ODL-XRF-38-US01-11019", inventory_management: "shopify", inventory_policy: "deny", inventory_quantity: 1 }, pic = { src: "p.jpg", alt: "This machine", aspect_ratio: 1 };
    const product = { title: "Refurbished XRF", handle: "x", type: "Refurbished machine", available: true, price: 100, featured_image: pic, images: [pic, pic], variants: Object.assign([v], { first: v }), metafields: { refurb: { condition: { value: "Good" }, included: { value: ["Machine"] } } }, ...over };
    return eng.renderSync(tpl, { product, theme: { role }, shop: { enabled_payment_types: [] }, routes: {}, all_products: {}, section: { blocks: Object.assign(blocks, { first: blocks[0] }) } });
  };
  const HERE = "One available", BUY = "data-rf-buy", REAL = "The first photo is always";
  const other = { settings: { on: "y", name: "OTHER", rma: "RE-ODL-XT-55-US01-10443", pictures: "https://a/z.jpg" } };
  const sample = [{ settings: { on: "x", name: "S", rma: "RE-ODL-XRF-38-US01-11019", pictures: "https://a/b.jpg\nhttps://a/c.jpg?v=1" } }];
  for (const [what, html, yes, no] of [
    ["on sale", draw({}), [HERE, BUY, REAL, "38W RF CO₂", "rf-bar"], ["has been sold"]],
    ["sold", draw({ available: false }), ["has been sold"], [HERE, BUY, "rf-bar"]],
    ["unfinished", draw({ price: 0 }), ["Not available to buy yet"], [HERE, BUY, REAL, "rf-bar"]],
    ["the sample made for this product, among several", draw({ type: "Laser" }, "unpublished", [other, ...sample]), ["https://a/b.jpg"], ["OTHER", "55W CO₂ glass tube", BUY]],
    ["a sample", draw({ type: "Laser" }, "unpublished", sample), ["Sample page", "https://a/b.jpg?width=1400", "https://a/c.jpg?v=1&width=160"], [BUY, REAL]],
  ]) { for (const w of yes) need(html.includes(w), `os26-refurb-item, ${what}: "${w}" is missing`); for (const w of no) need(!html.includes(w), `os26-refurb-item, ${what}: must not show "${w}"`); }
}
if (bad.length) { console.error(`Refurbished machines:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log("refurbished machines: only complete, unsold machines can be bought");
