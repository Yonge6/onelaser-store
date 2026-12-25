/* Shipping and sales tax under the cart's total (src/shopify/costs.js): the figure is the store's own answer, and with no
   answer no total of ours is shown. The theme's own total must stay untouched: the drawer is checked against it
   (oldtheme.js, drawerMatchesCart). Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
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
let last = null;
globalThis.fetch = async (url, init) => { asked += 1; last = { url: String(url), init }; if (!reply) throw new Error("offline"); return reply; };
const { costLines, shippingOf } = await import(pathToFileURL(out).href);
// the answer as the Storefront API sends it: the cart first, its rates in a second part; p: one list of prices per shipment
let goods = null, warnings = []; // the question's cart: its items' price (null: the same as the buyer's) and the store's warnings
let price = 0;
const rates = (...p) => ({ ok: true, text: async () => `--graphql\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ data: { cartCreate: { cart: { id: "x", cost: { subtotalAmount: { amount: String((goods ?? price) / 100) } }, discountAllocations: [] }, userErrors: [], warnings } }, hasNext: true })}\r\n--graphql\r\n\r\n${JSON.stringify({ incremental: [{ path: ["cartCreate", "cart"], data: { deliveryGroups: { nodes: p.map((g) => ({ deliveryOptions: g.map((amount) => ({ estimatedCost: { amount, currencyCode: "USD" } })) })) } } }], hasNext: false })}\r\n--graphql--` });
const cart = (id, more = {}) => ({ currency: "USD", total_price: 999900, requires_shipping: true, items: [{ variant_id: id, quantity: 1 }], ...more });
const fails = [];
const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const id = (s) => s, idf = (s, v) => s.replace("{phone}", v.phone);
const lines = async (name, r, c, want) => { reply = r; price = c.total_price; const l = costLines(c, await shippingOf(c), id, idf); is(name, [l.shipping, l.tax, l.total], want); };
const AT = "Calculated at checkout", TAX = "Added at checkout";
await lines("the store's rate", rates(["499.0"]), cart(1), ["$499.00", TAX, "$10,498.00"]);
await lines("free shipping", rates(["0.0"]), cart(2), ["Free", TAX, "$9,999.00"]);
await lines("two rates: the one checkout starts with", rates(["699.0", "499.0"]), cart(3), ["$499.00", TAX, "$10,498.00"]);
await lines("two shipments", rates(["499.0"], ["25.5"]), cart(8), ["$524.50", TAX, "$10,523.50"]);
await lines("no shipment in the answer", rates(), cart(4), [AT, TAX, null]);
await lines("one shipment without a rate", rates(["499.0"], []), cart(9), [AT, TAX, null]);
await lines("no answer", null, cart(5), [AT, TAX, null]);
await lines("refused (too many requests)", { ok: false }, cart(5), [AT, TAX, null]);
await lines("a cart not in dollars", rates(["499.0"]), cart(6, { currency: "CAD" }), [AT, TAX, null]);
await lines("nothing to ship", null, cart(7, { requires_shipping: false }), ["No shipping needed", TAX, "$9,999.00"]);
asked = 0; await lines("asked once per cart", null, cart(1), ["$499.00", TAX, "$10,498.00"]); is("asked again", asked, 0);
// a discount changes the price, not the lines: free shipping kept from before would be wrong (gpt-review 12-21, blocked)
await lines("free over the line", rates(["0.0"]), cart(20, { total_price: 10797 }), ["Free", TAX, "$107.97"]);
await lines("a code takes it below: asked again", rates(["12.0"]), cart(20, { total_price: 9797, discount_codes: [{ code: "TEN", applicable: true }] }), ["$12.00", TAX, "$109.97"]);
is("the code goes with the question", JSON.parse(last.init.body).variables.codes, ["TEN"]);
goods = 10797; await lines("a member's price the question's cart does not get", rates(["0.0"]), cart(22, { total_price: 9797 }), [AT, TAX, null]); goods = null;
warnings = [{ message: "code refused" }]; await lines("the store warned", rates(["0.0"]), cart(23), [AT, TAX, null]); warnings = [];
await lines("a rate without a price is not free", rates([""], [null]), cart(21), [AT, TAX, null]);
window.__OS26__ = { signedIn: true }; await lines("a signed-in customer (may ship free where others do not)", rates(["12.0"]), cart(30), [AT, TAX, null]); window.__OS26__ = {};
// never with the buyer's own cart: an address asked about stays on it and can empty it (12-21)
reply = rates(["499.0"]); await shippingOf({ ...cart(10), items: [{ variant_id: 10, quantity: 2, selling_plan_allocation: { selling_plan: { id: 77 } } }] });
is("asked without the buyer's cookies", last.init.credentials, "omit");
is("asked with the same items", JSON.parse(last.init.body).variables.lines, [{ merchandiseId: "gid://shopify/ProductVariant/10", quantity: 2, sellingPlanId: "gid://shopify/SellingPlan/77" }]);
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.(jsx?|liquid|mjs)$/.test(e.name) ? [join(d, e.name)] : []));
for (const f of [...files("src"), ...files("theme-patches"), ...files("shopify-theme/snippets"), ...files("shopify-theme/sections")]) {
  if (/["'`][^"'`\n]*(shipping_rates\.json|(prepare|async)_shipping_rates)/.test(readFileSync(f, "utf8").replace(/\/\*[^]*?\*\//g, ""))) fails.push(`${f}: asks for shipping with the buyer's own cart; use shippingOf (src/shopify/costs.js)`);
}
const src = readFileSync("src/shopify/costs.js", "utf8");
if (/totals__total-value"\)\s*\.(textContent|innerHTML|innerText)\s*=[^=]/.test(src) || /\bvalue\.(textContent|innerHTML)\s*=[^=]/.test(src)) fails.push("the theme's own total must not be rewritten (oldtheme.js compares it with the cart)");
if (!/STORE_CART\(\)\) cartCosts\(\)/.test(readFileSync("src/shopify/cart.js", "utf8"))) fails.push("cart.js must start cartCosts() wherever the store's cart is (STORE_CART)");
/* Free shipping is green wherever it stands at a price's place (the user, 12-23). */
is("free is marked", [costLines(cart(10), 0, id, idf).free, costLines(cart(10), 49900, id, idf).free, costLines(cart(10), null, id, idf).free, costLines(cart(10), undefined, id, idf).free, costLines({ ...cart(10), requires_shipping: false }, 0, id, idf).free], [true, false, false, false, false]);
for (const [f, re] of [["src/shopify/cart.css", /\.os26-cost b\.os26-free \{ color: #1a7f45/], ["scripts/cart-drawer-snippets.mjs", /\.os26-cost b\.os26-free\{color:#1a7f45/], ["src/shopify/pdp.css", /\.ol-shipping-cost__value\.os26-free, \.os26-total-row b\.os26-free, \.os26-needs-price b\.os26-free \{ color: #1a7f45/],
  ["src/shopify/pdp.js", /classList\.toggle\("os26-free", FREE\.test[^]*classList\.toggle\("os26-free", c\.freight === 0\)[^]*price === "Free"[^\n]*os26-free/]]) if (!re.test(readFileSync(f, "utf8"))) fails.push(`${f}: free shipping must be green (.os26-free)`);
/* While the store is asked, the total line stays, with a moving block at each figure's place: it left and came back for
   two seconds after every changed quantity before (12-24). */
{ const src = readFileSync("src/shopify/costs.js", "utf8");
  if (costLines(cart(10), undefined, id, idf).asking !== true || costLines(cart(10), 0, id, idf).asking !== false) fails.push("costLines: asking must be true only while the store has not answered (ship undefined)");
  if (!/l\.asking && cart\.requires_shipping !== false \? row\(" os26-cost-total os26-cost-asking", say\("Total before tax"\), "", WAIT\)/.test(src)) fails.push("costs.js rows(): while asking, the \"Total before tax\" line must be drawn with the waiting block (WAIT), not left out");
  // the bars at the bottom (cart page, side cart) take their figure from that line: a waiting one has none, they keep the items' total meanwhile
  for (const f of ["src/shopify/cartux.js", "src/shopify/oldtheme.js"]) { const t = readFileSync(f, "utf8"); if (/querySelector\("\.os26-cost-total b"\)/.test(t) || !/\.os26-cost-total:not\(\.os26-cost-asking\) b/.test(t)) fails.push(`${f}: read the total as ".os26-cost-total:not(.os26-cost-asking) b": the waiting line has no figure, the bar would show "Total" with nothing beside it`); }
  for (const [f, re] of [["src/shopify/cart.css", /\.os26-cost-wait \{[^}]*animation: os26-cost-wait/], ["scripts/cart-drawer-snippets.mjs", /\.os26-cost-wait\{[^}]*animation:os26-cost-wait/]]) if (!re.test(readFileSync(f, "utf8"))) fails.push(`${f}: the waiting block of the cart's figures (.os26-cost-wait) needs its moving light`); }
if (fails.length) { console.error(`cart costs:\n  ${fails.join("\n  ")}\nSee src/shopify/costs.js.`); process.exit(1); }
console.log("cart costs: shipping from the store, tax named, no total without an answer");
