/* A machine on pre-order must always be buyable (src/shopify/preorder.js): the add carries the option's selling plan from
   every page, "already sold out" is asked again, and the visitor never reads "sold out" for it. Run by npm run theme.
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
let answers = [], sent = 0;
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, documentElement: {} };
globalThis.window = { location: { pathname: "/collections/x" }, __OS26__: { live: { m: { v: [[11, "Pro", 1, 0, true, 99], [12, "Hybrid", 1, 0, true]] } } }, fetch: async () => { sent += 1; return answers.length > 1 ? answers.shift() : answers[0].clone(); } };
const later = globalThis.setTimeout;
globalThis.setTimeout = (f) => later(f, 0);
const { guardPreorders, planOf } = await import(pathToFileURL(out).href);
guardPreorders();
const fails = [];
const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const add = async (name, list, body, want) => {
  answers = list; sent = 0;
  const r = await window.fetch("/cart/add.js", { method: "POST", body });
  is(`${name} → status`, r.status, want.status); is(`${name} → requests`, sent, want.sent);
  const said = r.status === 422 ? (await r.json()).description : "";
  if (want.clean && (/sold out/i.test(said) || !/\(626\) 800-4130/.test(said))) fails.push(`${name}: the visitor reads "${said}"`);
};
const one = (id) => JSON.stringify({ items: [{ id, quantity: 1 }] });
const form = new FormData(); form.set("id", "11");
is("plan of an option on pre-order", planOf("11"), 99);
is("no plan for one in stock", planOf("12"), null);
await add("refused once, then taken", [no(), yes()], one(11), { status: 200, sent: 2 });
await add("the theme's own form", [no(), no(), yes()], form, { status: 200, sent: 3 });
await add("refused every time", [no()], one(11), { status: 422, sent: 4, clean: true });
await add("another refusal is not repeated", [no("You can only add 1")], one(11), { status: 422, sent: 1 });
await add("an option in stock is not repeated", [no()], one(12), { status: 422, sent: 1 });
await add("several items at once are not repeated", [no()], JSON.stringify({ items: [{ id: 11 }, { id: 12 }] }), { status: 422, sent: 1 });
const cart = readFileSync("src/shopify/cart.js", "utf8"), data = readFileSync("shopify-theme/snippets/os26-product-data.liquid", "utf8");
if (!/^guardPreorders\(\)/m.test(cart)) fails.push("cart.js must call guardPreorders()");
if (!/selling_plan: planOf\(id\)/.test(cart)) fails.push("cart.js: the add request must carry the option's selling plan (planOf)");
if (!/inventory_quantity <= 0 and v\.selling_plan_allocations\.size > 0[^]*os26_plan\.id/.test(data)) fails.push("os26-product-data.liquid must give the selling plan of an option on pre-order");
if (fails.length) { console.error(`pre-orders:\n  ${fails.join("\n  ")}\nSee src/shopify/preorder.js.`); process.exit(1); }
console.log("pre-orders: the plan goes with every add, a mistaken \"sold out\" is asked again");
