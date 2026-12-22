/* A machine of COMING_SOON (src/data/site.js) cannot be bought anywhere (the user, 12-22: "XRF gen2 不能加购不能下单 按钮上写敬请期待吧"):
   the cards' button and the store cart's add, the theme's own product page, the buy bar, the assistant's answers. */
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Liquid } from "liquidjs";

const out = join(tmpdir(), `os26-soon-${process.pid}.mjs`), fails = [], read = (f) => readFileSync(f, "utf8");
await build({ stdin: { contents: `
  import { createElement } from "react"; import { renderToStaticMarkup } from "react-dom/server"; import { AddButton } from "./src/components/ui.jsx";
  export { COMING_SOON } from "./src/data/site.js"; import { CartProvider } from "./src/cart.jsx"; export { normalize, reply } from "./src/components/Assistant.jsx"; export { SPECS } from "./src/data/compare.js"; export { COMPARE_EXTRA } from "./src/data/site.js"; export { quickAnswers } from "./src/components/answers.js";
  export const button = (product, option) => renderToStaticMarkup(createElement(CartProvider, null, createElement(AddButton, { product, option })));`, resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", jsx: "automatic", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
try {
  const { COMING_SOON, COMPARE_EXTRA, SPECS, button, normalize, quickAnswers, reply } = await import(pathToFileURL(out));
  const v = (id) => ({ id, title: `${id}W`, price: 5999, compareAt: null, available: true });
  const product = (handle, n) => ({ handle, name: "XRF™ Gen2", kind: "machine", series: "xrf", images: [], specs: SPECS[handle] || {}, price: 5999, priceVaries: n > 1, available: true, variants: [v("38"), v("70")].slice(0, n) });
  const engine = new Liquid(), snippet = engine.parse(read("shopify-theme/snippets/os26-soon.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, ""));
  const soon = async (handle) => (await engine.render(snippet, { p: { handle } })).trim();
  for (const h of COMING_SOON) {
    for (const [p, o] of [[product(h, 2)], [product(h, 1)], [product(h, 2), v("70")]]) { const b = button(p, o); if (!/^<span[^>]*><button[^>]* disabled=""[^>]*>Coming soon<\/button><\/span>$/.test(b)) fails.push(`${h}: a card's button must read "Coming soon" and be off: ${b}`); }
    if (await soon(h) !== "soon") fails.push(`${h}: snippets/os26-soon.liquid does not know it; run npm run theme`);
    // as the page asks it (normalize), and as gpt-review did (12-22: a lease was offered, "return my order" got the price)
    const ask = (q) => { const a = reply(normalize(q), product(h, 2)) || {}; return [JSON.stringify(a), a]; };
    for (const q of ["how much is it", "How much is the XRF Gen2?", "How much is the 70W?", "can I buy it now", "Can I order it?", "when does it ship", "When will it be available?", "monthly payments", "Can I pay monthly?", "Can I lease it?", "Do you offer financing?", "Can I get a loan for this?", "is it on sale?", "add to cart", "多少钱", "可以分期吗", "现在能下单吗", "什么时候开售", "いつ発売", "¿Puedo comprar?", "Kann ich kaufen?"]) {
      const [a] = ask(q);
      if (!a.includes("can't be ordered yet") || /installment|loans?\b|lease|on sale today|by freight/i.test(a)) fails.push(`${h}: the assistant answers "${q}" as if it were for sale: ${a.slice(0, 200)}`);
    }
    for (const [q, want] of [["Can I return my order?", /30-day/], ["What is the warranty?", /warrant/i], ["Where is my order?", /order/i], ["Can I cancel my order?", /cancel/i], ["How much is the rotary?", /rotary/i], ["How much is shipping?", /freight/i], ["How much is the Cobra 10?", /Cobra/]]) {
      const [a] = ask(q);
      if (a.includes("can't be ordered yet") || !want.test(a)) fails.push(`${h}: the assistant answers "${q}" with the machine's price or not at all: ${a.slice(0, 200)}`);
    }
    for (const chip of ask("how much is it")[1].next || []) if (chip === "Key specs" && !/"specs":\[\[/.test(ask(chip)[0])) fails.push(`${h}: the assistant offers "Key specs" and has none`);
    if (!COMPARE_EXTRA[h] || !SPECS[h]) fails.push(`${h}: needs its short name (COMPARE_EXTRA) and its spec table (SPECS)`);
    if (quickAnswers(product(h, 2)).some(([x]) => /monthly/i.test(x))) fails.push(`${h}: answers.js offers monthly payments`);
  }
  for (const h of ["onelaser-xrf-desktop-laser-machine", "gen2", ""]) { if (await soon(h) !== "") fails.push(`snippets/os26-soon.liquid takes "${h}" for a machine not for sale yet`); }
  if (/disabled=""|Coming soon/.test(button(product("onelaser-xrf-desktop-laser-machine", 2)))) fails.push("a machine that is for sale lost its Add button");
} finally { rmSync(out, { force: true }); }

/* The theme's product page: every kind of block that sells, finances or ships is passed over; a new kind must be sorted here. */
const page = read("theme-patches/main-product.liquid"), loop = page.slice(page.indexOf("for block in section.blocks -%}\n            {%- if os26_soon"));
const skipped = /assign os26_sells = '([^']+)'/.exec(loop)?.[1].split(",") || [];
const shows = ["text", "title", "price", "product_configuration", "description", "feature-description", "Product-feature-label", "sku", "custom_liquid", "collapsible_tab", "popup", "share", "variant_picker", "activities_top_img", "activities_top", "trustpilot_rating", "rating", "icon-with-text", "activities", "variant_text", "Separator", "custom_text"];
for (const [, type] of loop.matchAll(/^ {14}\{%-? when '([^']+)'/gm)) if (!skipped.includes(type) && !shows.includes(type)) fails.push(`main-product.liquid: block "${type}" shows on a machine not for sale yet; add it to os26_sells, or to the list here if it sells nothing`);
for (const must of ["@app", "buy_buttons", "sticky-add-cart", "delivery_estimate", "shipping_cost", "group_buying"]) if (!skipped.includes(must)) fails.push(`main-product.liquid: os26_sells lost "${must}"`);
/* The apps' own buttons come without a form of ours: the pre-order app showed one as soon as 70W was picked (seen in the draft, 12-22). */
if (!/<style>\[id\^="spb__"\], \[class\*="ewck-s-atc"\], \.sticky-cart-bar \{ display: none !important; \}<\/style>/.test(loop)) fails.push("main-product.liquid: the apps' own buy buttons must be hidden for a machine not for sale yet");
if (!/\{%- if os26_soon == blank -%\}<div [^\n]*>\s*\{%- assign product_form_installment_id/.test(loop)) fails.push("main-product.liquid: the payment plan form must be left out for a machine not for sale yet");
if (!/<button type="button" class="os26-soon-button" disabled>Coming soon<\/button>/.test(loop)) fails.push('main-product.liquid: the "Coming soon" button is gone');
if (!/\{%- if os26_soon == blank -%\}[\s\S]*class="os26-bar"[\s\S]*\{%- endif -%\}/.test(read("shopify-theme/snippets/os26-pdp.liquid"))) fails.push("snippets/os26-pdp.liquid: the buy bar must be left out for a machine not for sale yet");
if (!/mergeLive\(catalog\.products\)\.map\(known\)/.test(read("src/lib.js"))) fails.push("src/lib.js: a machine only the store knows must get its short name and spec table (known)");
if (!/custom_liquid contains 'affirm' or block\.settings\.custom_liquid contains 'Financing For As Low As' -%\}\{%- continue/.test(loop)) fails.push("main-product.liquid: a payment plan block must be passed over for a machine not for sale yet");
if (!/async function add\([^)]*\) \{\n  if \(isBooked[^\n]*\n  if \(soon\(handle\)\) return false;/.test(read("src/shopify/cart.js"))) fails.push("src/shopify/cart.js: add() must refuse a machine of COMING_SOON before anything is sent");
if (fails.length) { console.error(`soon: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("soon: machines not for sale yet cannot be bought anywhere, and say so");
