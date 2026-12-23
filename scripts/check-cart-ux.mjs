/* From "Add to cart" to checkout (src/shopify/cartux.js, the user 12-21): every add and Check out says at once that it is
   under way, a pre-order in the cart says when it ships, an item without a gift skips the gift script's extra reads.
   Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "os26-ux-")), out = join(dir, "ux.mjs");
const react = createRequire(join(process.cwd(), "package.json")).resolve("react");
execFileSync("npx", ["esbuild", "src/shopify/cartux.js", "--bundle", "--format=esm", "--platform=node", `--alias:react=${react}`, "--define:__OS26_SHOP__=true", "--log-level=error", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
globalThis.window = { location: { pathname: "/cart" } };
const { shipsOf, shipWords, withoutGiftReads } = await import(pathToFileURL(out).href);
const fails = [];
const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const plan = (description) => ({ selling_plan_allocation: { selling_plan: { name: "Preorder", description } } });
is("a pre-order's ship time", shipsOf(plan('{"displayCondition":"OUT_OF_STOCK","deliveryMessage":"Ships within 30 business days"}')), "Ships within 30 business days");
is("a pre-order without one", shipsOf(plan('{"displayCondition":"OUT_OF_STOCK"}')), "");
is("a subscription", shipsOf(plan("Every month")), null);
is("part of a line", shipWords("1 of 2, ships within 30 business days", (s, v) => [s, v.wait, v.all, v.n].join("|")), "{wait} of {all}, ships within {n} business days|1|2|30");
is("an item in stock", shipsOf({}), null);
is("the note on the line", shipsOf({ properties: { "Pre-order": "Ships within 30 business days" } }), "Ships within 30 business days");
is("the usual words", shipWords("Ships within 30 business days", (s, v) => `${s}|${v.n}`), "Ships within {n} business days|30");
is("other words stay", shipWords("Ships by March 3"), "Ships by March 3");
const went = [];
const gifts = { qualifies: (id) => id === "1", mutate: () => went.push("gift script") };
withoutGiftReads(gifts, () => went.push("store"));
const form = (id) => { const f = new FormData(); f.set("id", id); return f; };
gifts.mutate("/cart/add", { body: form("2") }); gifts.mutate("/cart/add", { body: form("1") }); gifts.mutate("/cart/change", { body: "{}" });
is("where an add goes", went, ["store", "gift script", "gift script"]);
const read = (f) => readFileSync(f, "utf8");
const cart = read("src/shopify/cart.js"), ux = read("src/shopify/cartux.js");
if (cart.indexOf("cartUx(add,") < 0 || cart.indexOf("cartUx(add,") > cart.indexOf("preorderWithExtras, true)")) fails.push("cart.js: cartUx() comes before the pre-order button's rerouting, or its press is never seen");
for (const s of ["#spb__pre-order-button", 'button[name="add"]', ".os26-bar-buy", 'button[name="checkout"]']) if (!ux.includes(s)) fails.push(`cartux.js: ${s} must say that it is under way`);
if (!/if \(err\) real\?\.removeAttribute\("aria-disabled"\)/.test(ux)) fails.push("cartux.js: after a refused add the button must work again");
if (!ux.includes('"Or pay faster with"') || !read("scripts/cart-drawer-snippets.mjs").includes('<p class="os26-or">Or pay faster with</p>')) fails.push("the line over the express buttons is missing on the cart page or in the drawer (.os26-or)");
if (/expressRow|EXPRESS/.test(ux.replace(/\/\*[^]*?\*\//g, ""))) fails.push("cartux.js: no express buttons of our own: the store draws the real ones (a cart without a selling plan)");
for (const f of ["src/shopify/cart.css", "src/shopify/pdp.css", "scripts/cart-drawer-snippets.mjs"]) if (!read(f).includes(".os26-busy-in")) fails.push(`${f}: the look of a button under way is missing (.os26-busy-in)`);
if (/setAdded\(true\)/.test(read("src/components/ui.jsx").split("const addNow")[1]?.split("};")[0].split("await")[0] || "")) fails.push('ui.jsx: a listing card may say "Added" only after the cart has answered');
for (const f of ["src/shopify/cart.css", "scripts/cart-drawer-snippets.mjs", "src/styles.css"]) {
  const css = read(f);
  if (!/os26-sweep 6s [^;]*os26-hop 6s/.test(css) || !/prefers-reduced-motion: reduce\) \{ [^{]*(cart__checkout-button|CartDrawer-Checkout|buy-now)[^{]*\{ animation: none/.test(css)) fails.push(`${f}: Check out has the light and the hop of the buy buttons, and none for readers who want less motion`);
}
if (!/cartUx\(add, \{/.test(cart) || !/pairsOnPage\(add\)/.test(ux) || !/cart-drawer \.os26-cd-pairs/.test(ux)) fails.push("the cart page offers the drawer's own list of what goes with the machine (pairsOnPage)");
if (fails.length) { console.error(`cart UX:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log("cart UX: adds and Check out say they are under way, pre-orders say when they ship");
