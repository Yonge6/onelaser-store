/* A machine on pre-order must always be buyable (src/shopify/preorder.js): the add carries the option's selling plan from
   every page, and the visitor never reads "sold out" for it. A refusal is not repeated: its reason is the cart's address. Run by npm run theme.
   Fix: keep guardPreorders() in cart.js, planOf() in its add request, and the plan in os26-product-data.liquid. */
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
globalThis.window = { location: { pathname: "/collections/x" }, __OS26__: { live: { m: { v: [[11, "Pro", 1, 0, true, 99], [12, "Hybrid", 1, 0, true]] } } }, fetch: async (u, o) => { sent += 1; body = o.body; return answers.length > 1 ? answers.shift() : answers[0].clone(); } };
const { guardPreorders, planOf, preorderWithExtras } = await import(pathToFileURL(out).href);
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
is("plan of an option on pre-order", planOf("11"), 99);
is("no plan for one in stock", planOf("12"), null);
await add("taken", [yes()], one(11), { status: 200, sent: 1 });
await add("refused", [no()], one(11), { status: 422, sent: 1, clean: true });
await add("refused, the theme's own form", [no()], form, { status: 422, sent: 1, clean: true });
await add("another refusal keeps the store's words", [no("You can only add 1")], one(11), { status: 422, sent: 1, says: "You can only add 1" });
await add("an option in stock keeps the store's words", [no()], one(12), { status: 422, sent: 1, says: "The product 'X' is already sold out." });
await add("a request without the plan gets it", [yes()], one(11), { status: 200, sent: 1 }); is("plan in the request", JSON.parse(body).items[0].selling_plan, 99);
await add("several items: each pre-order gets its plan", [yes()], JSON.stringify({ items: [{ id: 11 }, { id: 12 }, { id: 11, selling_plan: 5 }] }), { status: 200, sent: 1 }); is("plans in the request", JSON.parse(body).items.map((i) => i.selling_plan ?? null), [99, null, 5]);
await add("the form without the plan gets it", [yes()], form, { status: 200, sent: 1 }); is("plan in the form", body.get("selling_plan"), "99");
// the pre-order button goes through the theme's add button, or "Frequently bought together" loses what is ticked
const press = ({ id = "11", loading = false, off = false, form = true } = {}) => {
  const did = [];
  const real = { disabled: off, form: { querySelector: () => ({ value: id }) }, classList: { contains: (c) => c === "loading" && loading }, removeAttribute: (a) => did.push(`-${a}`), click: () => did.push("click") };
  const pre = { disabled: false, closest: () => (form ? { querySelector: (q) => (q === 'button[name="add"]' ? real : null) } : null) };
  preorderWithExtras({ target: { closest: (q) => (q === "#spb__pre-order-button" ? pre : null) }, preventDefault: () => did.push("held"), stopImmediatePropagation() {} });
  return did.join(" ");
};
is("pre-order button → the theme's button", press(), "held -aria-disabled click");
is("pressed again while adding", press({ loading: true }), "held");
is("no plan known: the app's own way", press({ id: "12" }), "");
is("the theme's button is off: the app's own way", press({ off: true }), "");
is("no form around it: the app's own way", press({ form: false }), "");
const cart = readFileSync("src/shopify/cart.js", "utf8"), data = readFileSync("shopify-theme/snippets/os26-product-data.liquid", "utf8");
if (!/^guardPreorders\(\)/m.test(cart)) fails.push("cart.js must call guardPreorders()");
if (!/addEventListener\("click", preorderWithExtras, true\)/.test(cart)) fails.push("cart.js must send the pre-order button through the theme's own add button (preorderWithExtras)");
if (!/selling_plan: planOf\(id\)/.test(cart)) fails.push("cart.js: the add request must carry the option's selling plan (planOf)");
if (!/inventory_quantity <= 0 and v\.selling_plan_allocations\.size > 0[^]*os26_plan\.id/.test(data)) fails.push("os26-product-data.liquid must give the selling plan of an option on pre-order");
if (fails.length) { console.error(`pre-orders:\n  ${fails.join("\n  ")}\nSee src/shopify/preorder.js.`); process.exit(1); }
console.log("pre-orders: the plan goes with every add, never \"sold out\"");
