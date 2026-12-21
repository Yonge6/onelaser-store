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
const form = item.indexOf("form 'product'"), guard = item.lastIndexOf("if rf_todo == blank", form), final = item.indexOf("Final sale.");
need(form > 0 && guard > 0 && !item.slice(guard, form).includes("endif"), "os26-refurb-item: the buy form must sit inside {% if rf_todo == blank %}");
need(final > 0 && final < form, "os26-refurb-item: the final-sale line must stand above the buy button");
need(/if rf_todo != blank -%}\s*\{%- continue/.test(list) && /unless p\.available -%}\s*\{%- continue/.test(list), "os26-refurb: sold and unfinished machines must be left out of the list");
need(/if rf_n == 0 and rf_draft/.test(list) && /if theme\.role != 'main' -%}\{%- assign rf_draft = true/.test(list), "os26-refurb: sample machines may be printed only when theme.role is not 'main'");
need(/if theme\.role != 'main' and product\.type != 'Refurbished machine'[^%]*-%}\s*\{%- assign rf_sample = section/.test(item), "os26-refurb-item: the sample may be shown only when theme.role is not 'main'");
need(/os26-refurb-check/.test(data) && /os26_refurb == 'none'[^]*display:none/.test(data), "os26-data: the menu link must stay hidden while no refurbished machine can be bought");
need(/product\.type == 'Refurbished machine' and template\.suffix != 'os26-refurb'[^]*?location\.replace/.test(data), "os26-data: a refurbished machine opened with another template must be sent to its own, or it can be bought while unfinished");
{
  const menu = readFileSync("src/components/Chrome.jsx", "utf8"), phone = menu.slice(menu.indexOf('className="mnav-machines"'));
  need((phone.match(/n\.more(\.filter|\.map)/g) || []).length >= 2 && /mnav-links a\[href\*="\/collections\/refurbished"\]/.test(data), "Chrome.jsx: the phone menu's Lasers part must list n.more too (Refurbished is there), and os26-data must hide it there while nothing is on sale");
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
need(/refurb: \{\{ os26_cart_refurb/.test(data) && /count = cart\.item_count; noteRefurb\(/.test(readFileSync("src/shopify/cart.js", "utf8")), "os26-data and cart.js refresh(): the page must know, and keep knowing, that a refurbished machine is in the cart");
for (const w of ["price{%", "serial number", "condition", "warranty length", "below the new machine", "stock of exactly 1"]) need(todo.includes(w), `os26-refurb-check: no longer checks "${w.replace("{%", "")}"`);
for (const [f, s] of [["os26-refurb", list], ["os26-refurb-item", item]]) {
  const w = /\bas[- ]is\b|sold out|like new|certified|30-day returns/i.exec(s);
  need(!w, `${f}: says "${w?.[0]}". "As is" clashes with the written warranty, "sold out" must never show, and nothing promises more than "refurbished"`);
}
if (bad.length) { console.error(`Refurbished machines:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log("refurbished machines: only complete, unsold machines can be bought");
