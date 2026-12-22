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
  export { COMING_SOON } from "./src/data/site.js"; import { CartProvider } from "./src/cart.jsx"; export { reply } from "./src/components/Assistant.jsx";
  export const button = (product, option) => renderToStaticMarkup(createElement(CartProvider, null, createElement(AddButton, { product, option })));`, resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", jsx: "automatic", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
try {
  const { COMING_SOON, button, reply } = await import(pathToFileURL(out));
  const v = (id) => ({ id, title: `${id}W`, price: 5999, compareAt: null, available: true });
  const product = (handle, n) => ({ handle, name: "XRF™ Gen2", kind: "machine", series: "xrf", images: [], specs: {}, price: 5999, priceVaries: n > 1, available: true, variants: [v("38"), v("70")].slice(0, n) });
  const engine = new Liquid(), snippet = engine.parse(read("shopify-theme/snippets/os26-soon.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, ""));
  const soon = async (handle) => (await engine.render(snippet, { p: { handle } })).trim();
  for (const h of COMING_SOON) {
    for (const [p, o] of [[product(h, 2)], [product(h, 1)], [product(h, 2), v("70")]]) { const b = button(p, o); if (!/^<span[^>]*><button[^>]* disabled=""[^>]*>Coming soon<\/button><\/span>$/.test(b)) fails.push(`${h}: a card's button must read "Coming soon" and be off: ${b}`); }
    if (await soon(h) !== "soon") fails.push(`${h}: snippets/os26-soon.liquid does not know it; run npm run theme`);
    for (const q of ["how much is it", "can I buy it now", "when does it ship", "monthly payments", "is it on sale?", "add to cart"]) {
      const a = JSON.stringify(reply(q, product(h, 2)) || {});
      if (!a.includes("can't be ordered yet") || /installment|on sale today|by freight/i.test(a)) fails.push(`${h}: the assistant answers "${q}" as if it were for sale: ${a.slice(0, 200)}`);
    }
  }
  for (const h of ["onelaser-xrf-desktop-laser-machine", "gen2", ""]) { if (await soon(h) !== "") fails.push(`snippets/os26-soon.liquid takes "${h}" for a machine not for sale yet`); }
  if (/disabled=""|Coming soon/.test(button(product("onelaser-xrf-desktop-laser-machine", 2)))) fails.push("a machine that is for sale lost its Add button");
} finally { rmSync(out, { force: true }); }

if (!/async function add\([^)]*\) \{\n  if \(isBooked[^\n]*\n  if \(soon\(handle\)\) return false;/.test(read("src/shopify/cart.js"))) fails.push("src/shopify/cart.js: add() must refuse a machine of COMING_SOON before anything is sent");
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
if (fails.length) { console.error(`soon: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("soon: machines not for sale yet cannot be bought anywhere, and say so");
