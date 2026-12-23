/* The quick-pay buttons in the cart drawer (src/shopify/wallets.js). The first thing added from a list page showed "Or pay faster with"
   and no buttons under it. Run by npm run theme. */
import { readFileSync } from "node:fs";
import { walletScript } from "../src/shopify/wallets.js";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
const page = (scripts, known) => { const added = []; return [{ querySelector: () => scripts.find((x) => x.includes("/portable-wallets/")) || null, createElement: () => ({}), head: { append: (s) => added.push(s) } }, { customElements: { get: () => known } }, added]; };
let [doc, win, added] = page([], null); need(walletScript(doc, win) && added[0]?.type === "module" && /portable-wallets/.test(added[0].src), "a page opened with an empty cart must get the buttons' script.");
[doc, win, added] = page(["https://x/cdn/shopifycloud/portable-wallets/latest/portable-wallets.en.js"], null); need(!walletScript(doc, win) && !added.length, "a page that has the script must not get it twice.");
[doc, win, added] = page([], {}); need(!walletScript(doc, win) && !added.length, "a page whose buttons already work must not get the script again.");

const old = readFileSync("src/shopify/oldtheme.js", "utf8");
need((old.match(/^\s*walletScript\(\);/gm) || []).length === 2, "src/shopify/oldtheme.js: both ways of drawing the drawer (redraw, refillDrawer) must call walletScript().");
need(/ask\("\?sections=cart-drawer,cart-icon-bubble", \{ cache: "no-store" \}\)/.test(old), 'src/shopify/oldtheme.js: askSections must not send "Accept: application/json": the store then leaves the quick-pay buttons out of the drawer.');
need(/\.os26-cd-wallets:not\(:has\(shopify-accelerated-checkout-cart:defined,\.dynamic-checkout__content iframe\)\)\{display:none\}/.test(readFileSync("scripts/cart-drawer-snippets.mjs", "utf8")), 'scripts/cart-drawer-snippets.mjs: "Or pay faster with" must hide while there is no button under it (the place alone, without the script that draws them, is not a button).');
need(/\.cart__dynamic-checkout-buttons:not\(:has\(shopify-accelerated-checkout-cart:defined,[^{]*\.os26-or \{ visibility: hidden; \}/.test(readFileSync("src/shopify/cart.css", "utf8")), 'src/shopify/cart.css: the same on the cart page.');
if (bad.length) { console.error(`wallets: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("wallets: the quick-pay buttons are there after the first add, and the line above them never stands alone");
