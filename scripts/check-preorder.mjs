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
globalThis.window = { location: { pathname: "/collections/x" }, __OS26__: { live: { m: { v: [[11, "Pro", 1, 0, true, "Ships within 30 business days", 0], [12, "Hybrid", 1, 0, true], [13, "Last one", 1, 0, true, "Ships within 30 business days", 1]] } } }, fetch: async (u, o) => { sent += 1; body = o.body; return answers.length > 1 ? answers.shift() : answers[0].clone(); } };
const { guardPreorders, noteOf, planWords, preorderWithExtras, settleNotes } = await import(pathToFileURL(out).href);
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
window.OneLaserPreorderPlans = { 11: 99 }; window.OneLaserPreorderAppPlans = ",77,99,";
await add("an old campaign's plan goes too, another app's stays", [yes()], JSON.stringify({ items: [{ id: 11, selling_plan: 77 }, { id: 11, selling_plan: 55 }] }), { status: 200, sent: 1 });
is("plans in the request", JSON.parse(body).items, [{ id: 11, properties: { "Pre-order": SHIPS } }, { id: 11, selling_plan: 55 }]);
delete window.OneLaserPreorderPlans; delete window.OneLaserPreorderAppPlans;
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
if (!/\.os26-pdp #spb__payment-plan-container \{ display: none !important; \}/.test(readFileSync("src/shopify/pdp.css", "utf8"))) fails.push("pdp.css: the pre-order app's list of campaigns (Pre-Sale / Preorder) never shows: the cart takes no plan, so there is nothing to choose");
if (!/^guardPreorders\(\)/m.test(cart)) fails.push("cart.js must call guardPreorders()");
if (!/addEventListener\("click", preorderWithExtras, true\)/.test(cart)) fails.push("cart.js must send the pre-order button through the theme's own add button (preorderWithExtras)");
if (!/properties: \{ \[NOTE\]: noteOf\(id\) \}/.test(cart)) fails.push("cart.js: the add request must carry the option's note (noteOf)");
for (const f of ["src/shopify/cart.js", "src/shopify/pdp.js"]) if (/selling_plan:/.test(readFileSync(f, "utf8"))) fails.push(`${f}: an add must not carry a selling plan: the store then draws no express buttons`);
// the notes of a whole cart (settleNotes), against a store that behaves as Shopify's does: a change names its line, a plan
// goes only with "selling_plan": null, a property that is not sent stays (tried on the real store, 12-21)
{
  const synced = { selling_plan_allocation: { selling_plan: { name: "x", description: `{"displayCondition":"OUT_OF_STOCK","deliveryMessage":"${SHIPS}"}` } } };
  const line = (variant_id, quantity, more = {}) => ({ variant_id, quantity, properties: {}, ...more });
  const store = (items, { deaf = false, refuse = false } = {}) => {
    const cart = { items, item_count: items.reduce((n, i) => n + i.quantity, 0) }, asked = [];
    return { cart, asked, ask: async (url, o) => {
      const b = JSON.parse(o.body); asked.push(b);
      if (refuse || !/cart\/change\.js$/.test(url) || !(b.line >= 1) || "id" in b) return { ok: false };
      if (!deaf) cart.items = cart.items.map((it, n) => { if (n !== b.line - 1) return it; const { selling_plan_allocation: plan, ...rest } = it; return { ...rest, ...(plan && b.selling_plan !== null && { selling_plan_allocation: plan }), quantity: b.quantity, properties: { ...it.properties, ...b.properties } }; });
      return { ok: true, json: async () => structuredClone(cart) };
    } };
  };
  const settle = async (name, items, want, changed = true, how) => {
    const s = store(structuredClone(items), how), done = await settleNotes(structuredClone(s.cart), s.ask);
    is(name, [done.changed, done.cart.items.map((i) => [i.quantity, i.properties["Pre-order"] || null, !!i.selling_plan_allocation])], [changed, want]);
    return s.asked.length;
  };
  await settle("an old line with the plan", [line(12, 1), line(11, 2, synced)], [[1, null, false], [2, SHIPS, false]]);
  await settle("an option the page does not know keeps the plan's words", [line(99, 1, synced)], [[1, SHIPS, false]]);
  await settle("more than in stock", [line(13, 2)], [[2, "1 of 2, ships within 30 business days", false]]);
  await settle("two lines share the stock", [line(13, 1, { properties: { a: "b" } }), line(13, 1)], [[1, null, false], [1, SHIPS, false]]);
  await settle("back within the stock", [line(13, 1, { properties: { "Pre-order": "1 of 2, ships within 30 business days" } })], [[1, null, false]]);
  is("nothing to do asks nothing", await settle("all right", [line(13, 1), line(11, 1, { properties: { "Pre-order": SHIPS } })], [[1, null, false], [1, SHIPS, false]], false), 0);
  await settle("a subscription is left alone", [line(11, 1, { selling_plan_allocation: { selling_plan: { name: "m", description: "Every month" } } })], [[1, null, true]], false);
  await settle("a refused change", [line(11, 1, synced)], [[1, null, true]], false, { refuse: true });
  is("a change that is not kept is asked for once", await settle("not kept", [line(11, 1, synced)], [[1, null, true]], false, { deaf: true }), 1);
}
is("a date still to come", planWords('{"displayCondition":"x","deliveryDate":"2099-03-03T20:00:00Z"}'), "Ships by Mar 3, 2099");
is("a date gone by", planWords('{"displayCondition":"x","deliveryDate":"2020-03-03T20:00:00Z"}'), "Yes");
if (!/settleNotes\(cart\)/.test(readFileSync("src/shopify/costs.js", "utf8")) || !/settleNotes\(cart\)/.test(cart)) fails.push("the notes must be settled when a page loads (cart.js) and after every change of the cart (costs.js)");
if (!/inventory_policy == 'continue'[^]*render 'os26-preorder-plan'[^]*os26_note \| json \}\},\{\{ v\.inventory_quantity/.test(data)) fails.push("os26-product-data.liquid must give the ship words (message or date) and how many are left");
if (!/v\.inventory_quantity < 20 and/.test(data)) fails.push("os26-product-data.liquid: how many are left is needed up to 20 in stock, or six bought with five there are not marked as part pre-order (gpt-review 12-23, blocked)");
// the guard of the machine pages and the campaign page, run as it is
{
  const guard = readFileSync("theme-patches/preorder-selling-plan-guard.liquid", "utf8");
  const code = guard.slice(guard.lastIndexOf("<script>") + 8, guard.lastIndexOf("</script>")).replace("{{ plans_json }}", '{"11":99}').replace("{{ ship_json }}", `{"11":"${SHIPS}"}`).replace("{{ soldout_json }}", "{}").replace("{{ app_plans | json }}", '",77,99,"');
  const out = [];
  class X { open() {} send(d) { out.push(d); } }
  const win = { fetch: (u, o) => { out.push(o.body); } };
  new Function("window", "document", "XMLHttpRequest", "requestAnimationFrame", "MutationObserver", code)(win, { addEventListener() {} }, X, () => {}, class { observe() {} });
  const f = new FormData(); f.set("id", "11"); f.set("selling_plan", "99");
  win.fetch("/cart/add", { body: f }); is("guard, form", [out[0].get("properties[Pre-order]"), out[0].get("selling_plan")], [SHIPS, null]);
  win.fetch("/cart/add.js", { body: '{"items":[{"id":11,"selling_plan":99},{"id":12}]}' }); is("guard, list", JSON.parse(out[1]), { items: [{ id: 11, properties: { "Pre-order": SHIPS } }, { id: 12 }] });
  const x = new X(); x.open("POST", "/cart/add.js"); x.send("id=11&quantity=1"); is("guard, older request", new URLSearchParams(out[2]).get("properties[Pre-order]"), SHIPS);
  // an old campaign of the app still on the product (77) is a pre-order too (Hydra 13, 12-21: "为啥有2个？"); a plan of another app (55) stays
  win.fetch("/cart/add.js", { body: '{"items":[{"id":11,"selling_plan":77},{"id":11,"selling_plan":55}]}' }); is("guard, an old campaign's plan", JSON.parse(out[3]), { items: [{ id: 11, properties: { "Pre-order": SHIPS } }, { id: 11, selling_plan: 55 }] });
  is("guard, note for the page", [win.OneLaserPreorderNote(11), win.OneLaserPreorderNote(12)], [SHIPS, ""]);
}
// the line under the button is translated by pagetext.js; the guard must leave the translation alone, and still follow the option
{
  const guard = readFileSync("theme-patches/preorder-selling-plan-guard.liquid", "utf8");
  const code = guard.slice(guard.lastIndexOf("<script>") + 8, guard.lastIndexOf("</script>")).replace("{{ plans_json }}", '{"11":99,"12":99}').replace("{{ ship_json }}", `{"11":"${SHIPS}","12":"Ships within 5 business days"}`).replace("{{ soldout_json }}", "{}").replace("{{ app_plans | json }}", '",99,"');
  const main = { value: "11" };
  let note = null, ready, again, writes = 0;
  const box = { insertAdjacentElement: (_, el) => { note = el; } };
  const doc = {
    addEventListener: (type, fn) => { if (type === "DOMContentLoaded") ready = fn; },
    querySelectorAll: () => [], querySelector: (q) => (q.includes("cart/add") ? main : null),
    getElementById: (id) => (id === "spb__pre-order-button-container" ? box : id === "ol-preorder-ship" ? note : null),
    createElement: () => { let words = ""; return { dataset: {}, style: {}, remove() { note = null; }, get textContent() { return words; }, set textContent(v) { words = v; writes++; } }; },
  };
  new Function("window", "document", "XMLHttpRequest", "requestAnimationFrame", "MutationObserver", code)({ fetch() {} }, doc, class { open() {} send() {} }, (fn) => fn(), class { constructor(fn) { again = fn; } observe() {} });
  ready(); is("the line under the button", note?.textContent, `${SHIPS}.`);
  note.textContent = "30 个工作日内发货。"; writes = 0;
  again(); again();
  is("the line under the button, translated: preorder-selling-plan-guard.liquid must not write the English back", [note.textContent, writes], ["30 个工作日内发货。", 0]);
  main.value = "12"; again(); is("the line under the button, another option", note.textContent, "Ships within 5 business days.");
}
// which campaign speaks for a product that carries several, run through the theme's own files (gpt-review 12-21, blocked: an
// old campaign's shorter promise was written on the order)
{
  const { Liquid } = await import("liquidjs");
  const file = (n) => readFileSync(n, "utf8").replace(/\{% doc %\}[^]*?\{% enddoc %\}/, "").replace(/^\s*(end)?paginate\b.*$/gm, "");
  const engine = new Liquid({ templates: { "os26-preorder-plan": file("shopify-theme/snippets/os26-preorder-plan.liquid"), data: file("shopify-theme/snippets/os26-product-data.liquid"), guard: file("theme-patches/preorder-selling-plan-guard.liquid") } });
  const plan = (id, o) => ({ selling_plan: { id, description: typeof o === "string" ? o : JSON.stringify({ displayCondition: "OUT_OF_STOCK", endDate: null, ...o }) } });
  const D30 = { deliveryMessage: SHIPS }, D15 = { deliveryMessage: "Ships within 15 business days" }, GONE = { endDate: "2020-01-01T00:00:00.000Z" }, AHEAD = { endDate: "2099-01-01T00:00:00.000Z" };
  for (const [name, plans, want] of [
    ["one campaign", [plan(99, D30)], [99, SHIPS]],
    ["an ended one first", [plan(77, { ...D15, ...GONE }), plan(99, D30)], [99, SHIPS]],
    ["an ended one last, with the larger id", [plan(77, D30), plan(99, { ...D15, ...GONE })], [77, SHIPS]],
    ["two running, the newer first", [plan(99, D30), plan(77, D15)], [99, SHIPS]],
    ["two running, the newer last", [plan(77, D15), plan(99, { ...D30, ...AHEAD })], [99, SHIPS]],
    ["the newer one's date, not the older one's words", [plan(77, D15), plan(99, { deliveryDate: "2099-03-03T20:00:00Z" })], [99, "Ships by Mar 3, 2099"]],
    ["the newer one says nothing: no promise of the older one", [plan(77, D15), plan(99, {})], [99, "Yes"]],
    ["a bar and quotes in the words", [plan(99, { deliveryMessage: "Ships within 15 business days | 30 for Hybrid" })], [99, "Ships within 15 business days | 30 for Hybrid"]],
    ["empty words, a date", [plan(99, { deliveryMessage: "", deliveryDate: "2099-03-03T20:00:00Z" })], [99, "Ships by Mar 3, 2099"]],
    ["an empty end is no end", [plan(99, { ...D30, endDate: "" })], [99, SHIPS]],
    ["a date only", [plan(99, { deliveryDate: "2099-03-03T20:00:00Z" })], [99, "Ships by Mar 3, 2099"]],
    ["a date gone by", [plan(99, { deliveryDate: "2020-03-03T20:00:00Z" })], [99, "Yes"]],
    ["only an ended one", [plan(77, { ...D15, ...GONE })], [77, "Yes"]],
    ["another app's plan beside it", [plan(100, "Every month"), plan(99, D30)], [99, SHIPS]],
    ["another app's plan only", [plan(100, "Every month")], null],
  ]) {
    const v = { id: 11, title: "Pro", price: 1, available: true, inventory_management: "shopify", inventory_policy: "continue", inventory_quantity: 0, selling_plan_allocations: plans };
    const p = { id: 1, handle: "m", title: "M", available: true, type: "Laser", variants: [v] };
    const row = new Function(`return ({${await engine.renderFile("data", { p, kind: "machine" })}})`)().m.v[0]; // the data of the menu, the listings and the cart
    is(`${name} → the site's data`, row[5] ?? null, want && want[1]);
    for (const [where, given] of [["the product page", { guard_product: p }], ["the campaign page", { collections: { all: { products: [p] } } }]]) {
    const html = await engine.renderFile("guard", given);
    const win = { fetch() {} };
    new Function("window", "document", "XMLHttpRequest", "requestAnimationFrame", "MutationObserver", html.slice(html.lastIndexOf("<script>") + 8, html.lastIndexOf("</script>")))(win, { addEventListener() {} }, class { open() {} send() {} }, () => {}, class { observe() {} });
    is(`${name} → ${where}`, [win.OneLaserPreorderPlans[11] ?? null, win.OneLaserPreorderNote(11).toLowerCase()], [want && want[0], want ? want[1].toLowerCase() : ""]);
    }
  }
  is("an ended campaign in an old cart promises nothing", planWords(JSON.stringify({ displayCondition: "x", ...D15, ...GONE })), "Yes");
}
if (fails.length) { console.error(`pre-orders:\n  ${fails.join("\n  ")}\nSee src/shopify/preorder.js.`); process.exit(1); }
console.log("pre-orders: the note goes with every add and no selling plan, never \"sold out\"");
