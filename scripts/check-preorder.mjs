/* A machine on pre-order must always be buyable (src/shopify/preorder.js): the add carries a note with the ship time and no selling plan (Shopify draws no express buttons on a cart with one), from
   every page, and the visitor never reads "sold out" for it. A refusal is not repeated: its reason is the cart's address. Run by npm run theme.
   Fix: keep guardPreorders() in cart.js, noteOf() in its add request, the note in os26-product-data.liquid and in
   theme-patches/preorder-selling-plan-guard.liquid. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "os26-pre-"));
const out = join(dir, "pre.mjs");
const react = createRequire(join(process.cwd(), "package.json")).resolve("react");
execFileSync("npx", ["esbuild", "src/shopify/preorder.js", "--bundle", "--format=esm", "--platform=node", `--alias:react=${react}`, "--define:__OS26_SHOP__=true", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
const no = (text = "The product 'X' is already sold out.") => new Response(JSON.stringify({ status: 422, description: text }), { status: 422 });
const yes = () => new Response("{}", { status: 200 });
let answers = [], sent = 0, body = null;
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, documentElement: {} };
globalThis.window = { location: { pathname: "/collections/x" }, __OS26__: { live: { m: { v: [[11, "Pro", 1, 0, true, "Ships within 30 business days"], [12, "Hybrid", 1, 0, true]] } } }, fetch: async (u, o) => { sent += 1; body = o.body; return answers.length > 1 ? answers.shift() : answers[0].clone(); } };
const { guardPreorders, noteOf, noteOldPreorders, preorderWithExtras } = await import(pathToFileURL(out).href);
guardPreorders();
const fails = [];
const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const add = async (name, list, body, want) => {
  answers = list; sent = 0;
  const r = await window.fetch("/cart/add.js", { method: "POST", body });
  is(`${name} → status`, r.status, want.status); is(`${name} → requests`, sent, want.sent);
  const said = r.status === 422 ? (await r.json()).description : "";
  if (want.says) is(`${name} → words`, said, want.says);
  if (want.clean && (/sold out/i.test(said) || !/\(626\) 800-4130/.test(said))) fails.push(`${name}: the visitor reads "${said}"`);
};
const one = (id) => JSON.stringify({ items: [{ id, quantity: 1 }] });
const form = new FormData(); form.set("id", "11");
const SHIPS = "Ships within 30 business days";
is("note of an option on pre-order", noteOf("11"), SHIPS);
is("no note for one in stock", noteOf("12"), null);
await add("taken", [yes()], one(11), { status: 200, sent: 1 });
await add("refused", [no()], one(11), { status: 422, sent: 1, clean: true });
await add("refused, the theme's own form", [no()], form, { status: 422, sent: 1, clean: true });
await add("another refusal keeps the store's words", [no("You can only add 1")], one(11), { status: 422, sent: 1, says: "You can only add 1" });
await add("an option in stock keeps the store's words", [no()], one(12), { status: 422, sent: 1, says: "The product 'X' is already sold out." });
await add("a request gets the note", [yes()], one(11), { status: 200, sent: 1 }); is("note in the request", JSON.parse(body).items[0].properties, { "Pre-order": SHIPS });
await add("several items: each pre-order gets its note, none keeps the app's plan", [yes()], JSON.stringify({ items: [{ id: 11, selling_plan: 5, properties: { a: "b" } }, { id: 12 }] }), { status: 200, sent: 1 });
is("notes in the request", JSON.parse(body).items, [{ id: 11, properties: { a: "b", "Pre-order": SHIPS } }, { id: 12 }]);
const planned = new FormData(); planned.set("id", "11"); planned.set("selling_plan", "99");
await add("the form gets it", [yes()], planned, { status: 200, sent: 1 }); is("note in the form", [body.get("properties[Pre-order]"), body.get("selling_plan")], [SHIPS, null]);
// the pre-order button goes through the theme's add button, or "Frequently bought together" loses what is ticked
const press = ({ id = "11", loading = false, off = false, form = true } = {}) => {
  const did = [];
  const real = { disabled: off, form: { querySelector: () => ({ value: id }), querySelectorAll: () => [{ remove: () => did.push("-plan") }] }, classList: { contains: (c) => c === "loading" && loading }, removeAttribute: (a) => did.push(`-${a}`), click: () => did.push("click") };
  const pre = { disabled: false, closest: () => (form ? { querySelector: (q) => (q === 'button[name="add"]' ? real : null) } : null) };
  preorderWithExtras({ target: { closest: (q) => (q === "#spb__pre-order-button" ? pre : null) }, preventDefault: () => did.push("held"), stopImmediatePropagation() {} });
  return did.join(" ");
};
is("pre-order button → the theme's button", press(), "held -aria-disabled -plan click");
is("pressed again while adding", press({ loading: true }), "held");
is("not on pre-order: the app's own way", press({ id: "12" }), "");
is("the theme's button is off: the app's own way", press({ off: true }), "");
is("no form around it: the app's own way", press({ form: false }), "");
const cart = readFileSync("src/shopify/cart.js", "utf8"), data = readFileSync("shopify-theme/snippets/os26-product-data.liquid", "utf8");
if (!/^guardPreorders\(\)/m.test(cart)) fails.push("cart.js must call guardPreorders()");
if (!/addEventListener\("click", preorderWithExtras, true\)/.test(cart)) fails.push("cart.js must send the pre-order button through the theme's own add button (preorderWithExtras)");
if (!/properties: \{ \[NOTE\]: noteOf\(id\) \}/.test(cart)) fails.push("cart.js: the add request must carry the option's note (noteOf)");
if (!/inventory_quantity <= 0 and v\.selling_plan_allocations\.size > 0[^]*os26_note \| json/.test(data)) fails.push("os26-product-data.liquid must give the note of an option on pre-order");
for (const f of ["src/shopify/cart.js", "src/shopify/pdp.js"]) if (/selling_plan:/.test(readFileSync(f, "utf8"))) fails.push(`${f}: an add must not carry a selling plan: the store then draws no express buttons`);
// a cart from before the note: its pre-order lines are changed, nothing else in it
{
  const plan = (description) => ({ selling_plan_allocation: { selling_plan: { name: "x", description } } });
  const items = [{ key: "a", quantity: 1, properties: {} }, { key: "b", quantity: 2, properties: { c: "d" }, ...plan(`{"displayCondition":"OUT_OF_STOCK","deliveryMessage":"${SHIPS}"}`) }, { key: "e", quantity: 1, ...plan("Every month") }];
  const sentTo = [];
  const shop = (ok) => async (url, o) => { if (/change/.test(url)) { sentTo.push(JSON.parse(o.body)); return { ok }; } return { ok: true, json: async () => ({ items }) }; };
  is("old pre-order lines changed", await noteOldPreorders(shop(true)), true);
  is("only those, with the same quantity", sentTo, [{ id: "b", quantity: 2, selling_plan: null, properties: { c: "d", "Pre-order": SHIPS } }]);
  is("a refused change", await noteOldPreorders(shop(false)), false);
  is("no answer", await noteOldPreorders(async () => { throw new Error("offline"); }), false);
}
if (!/cart: \{ planned: \{\{ os26_cart_planned \}\}/.test(readFileSync("shopify-theme/snippets/os26-data.liquid", "utf8")) || !/shopData\(\)\.cart\?\.planned/.test(cart) || !/Date\.now\(\) - tried > /.test(cart)) fails.push("cart.js must change old pre-order lines once (planned in os26-data.liquid, the mark os26-noted)");
// the guard of the machine pages and the campaign page, run as it is
{
  const guard = readFileSync("theme-patches/preorder-selling-plan-guard.liquid", "utf8");
  const code = guard.slice(guard.lastIndexOf("<script>") + 8, guard.lastIndexOf("</script>")).replace("{{ plans_json }}", '{"11":99}').replace("{{ ship_json }}", `{"11":"${SHIPS}"}`).replace("{{ soldout_json }}", "{}");
  const out = [];
  class X { open() {} send(d) { out.push(d); } }
  const win = { fetch: (u, o) => { out.push(o.body); } };
  new Function("window", "document", "XMLHttpRequest", "requestAnimationFrame", "MutationObserver", code)(win, { addEventListener() {} }, X, () => {}, class { observe() {} });
  const f = new FormData(); f.set("id", "11"); f.set("selling_plan", "99");
  win.fetch("/cart/add", { body: f }); is("guard, form", [out[0].get("properties[Pre-order]"), out[0].get("selling_plan")], [SHIPS, null]);
  win.fetch("/cart/add.js", { body: '{"items":[{"id":11,"selling_plan":99},{"id":12}]}' }); is("guard, list", JSON.parse(out[1]), { items: [{ id: 11, properties: { "Pre-order": SHIPS } }, { id: 12 }] });
  const x = new X(); x.open("POST", "/cart/add.js"); x.send("id=11&quantity=1"); is("guard, older request", new URLSearchParams(out[2]).get("properties[Pre-order]"), SHIPS);
  is("guard, note for the page", [win.OneLaserPreorderNote(11), win.OneLaserPreorderNote(12)], [SHIPS, ""]);
}
if (fails.length) { console.error(`pre-orders:\n  ${fails.join("\n  ")}\nSee src/shopify/preorder.js.`); process.exit(1); }
console.log("pre-orders: the note goes with every add and no selling plan, never \"sold out\"");
