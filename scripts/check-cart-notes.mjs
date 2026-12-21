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
if (!/contains 'Warranty' -%\}\{% render 'os26-cart-warranty' %\}/.test(drawer)) bad.push("theme-patches/cart-drawer.liquid: the warranty badge must come from os26-cart-warranty");
if (bad.length) { console.error(`${f}:\n  ${bad.join("\n  ")}\nFix the "notes" snippet in scripts/cart-drawer-snippets.mjs.`); process.exit(1); }
console.log("cart notes: the returns promise is shown only with returnable items");
