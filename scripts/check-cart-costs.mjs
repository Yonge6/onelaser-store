/* Shipping and sales tax under the cart's total (src/shopify/costs.js): the figure is the store's own answer, and with no
   answer no total of ours is shown. The theme's own total must stay untouched: the drawer is checked against it
   (oldtheme.js, drawerMatchesCart). Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "os26-costs-"));
const out = join(dir, "costs.mjs");
const react = createRequire(join(process.cwd(), "package.json")).resolve("react");
execFileSync("npx", ["esbuild", "src/shopify/costs.js", "--bundle", "--format=esm", "--platform=node", `--alias:react=${react}`, "--define:__OS26_SHOP__=true", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
globalThis.window = {};
let reply = null, asked = 0;
globalThis.fetch = async () => { asked += 1; if (!reply) throw new Error("offline"); return reply; };
const { costLines, shippingOf } = await import(pathToFileURL(out).href);
const rates = (...p) => ({ ok: true, json: async () => ({ shipping_rates: p.map((price) => ({ price, currency: "USD" })) }) });
const cart = (id, more = {}) => ({ currency: "USD", total_price: 999900, requires_shipping: true, items: [{ variant_id: id, quantity: 1 }], ...more });
const fails = [];
const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const id = (s) => s, idf = (s, v) => s.replace("{phone}", v.phone);
const lines = async (name, r, c, want) => { reply = r; const l = costLines(c, await shippingOf(c), id, idf); is(name, [l.shipping, l.tax, l.total], want); };
const AT = "Calculated at checkout";
await lines("the store's rate", rates("499.00"), cart(1), ["$499.00", AT, "$10,498.00"]);
await lines("free shipping", rates("0.00"), cart(2), ["Free", AT, "$9,999.00"]);
await lines("two rates: the one checkout starts with", rates("699.00", "499.00"), cart(3), ["$499.00", AT, "$10,498.00"]);
await lines("no rate", rates(), cart(4), [AT, AT, null]);
await lines("no answer", null, cart(5), [AT, AT, null]);
await lines("refused (too many requests)", { ok: false }, cart(5), [AT, AT, null]);
await lines("a cart not in dollars", rates("499.00"), cart(6, { currency: "CAD" }), [AT, AT, null]);
await lines("nothing to ship", null, cart(7, { requires_shipping: false }), ["No shipping needed", AT, "$9,999.00"]);
asked = 0; await lines("asked once per cart", null, cart(1), ["$499.00", AT, "$10,498.00"]); is("asked again", asked, 0);
const src = readFileSync("src/shopify/costs.js", "utf8");
if (/totals__total-value"\)\s*\.(textContent|innerHTML|innerText)\s*=[^=]/.test(src) || /\bvalue\.(textContent|innerHTML)\s*=[^=]/.test(src)) fails.push("the theme's own total must not be rewritten (oldtheme.js compares it with the cart)");
if (!/OLD_PAGE\(\)\) cartCosts\(\)/.test(readFileSync("src/shopify/cart.js", "utf8"))) fails.push("cart.js must start cartCosts() on the old theme's pages");
if (!/costLines\(/.test(readFileSync("src/components/CartDrawer.jsx", "utf8"))) fails.push("the redesign's own cart drawer must show the same lines (costLines)");
if (fails.length) { console.error(`cart costs:\n  ${fails.join("\n  ")}\nSee src/shopify/costs.js.`); process.exit(1); }
console.log("cart costs: shipping from the store, tax named, no total without an answer");
