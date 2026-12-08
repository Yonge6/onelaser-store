/* The store cart of the redesign (src/shopify/cart.js): "added" is decided by the store's answer to the add request alone.
   A failed refresh of the cart count afterwards must never turn a successful add into a reported failure, and an add
   whose answer got lost on the way back must not be reported as failed when the item is in the cart (either way the
   visitor would add the item a second time). Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// cart.js is browser code: bundle it for Node first (react stays external).
const dir = mkdtempSync(join(tmpdir(), "os26-cart-"));
const out = join(dir, "cart.mjs");
execFileSync("npx", ["esbuild", "src/shopify/cart.js", "--bundle", "--format=esm", "--platform=node", "--external:react", "--define:__OS26_SHOP__=true", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
writeFileSync(join(dir, "package.json"), "{}");

const toasts = [];
const el = () => ({ append() {}, remove() {}, setAttribute() {}, set textContent(v) { if (v) toasts.push(v); } });
globalThis.window = { __OS26__: { cart: { count: 0, lines: [] } } };
globalThis.document = { createElement: el, querySelectorAll: () => [], body: { append() {} }, dispatchEvent() {} };
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
const answer = (ok, body, status = ok ? 200 : 422) => ({ ok, status, json: async () => body });
let plan = {};
globalThis.fetch = async (url) => { const step = String(url).includes("/cart/add.js") ? plan.add : plan.cart; if (step instanceof Error) throw step; return step; };

// react is resolved from the repository, not from the temp folder
const { createRequire } = await import("node:module");
const reactPath = createRequire(resolve("package.json")).resolve("react");
writeFileSync(out, (await import("node:fs")).readFileSync(out, "utf8").replace(/from "react"/g, `from ${JSON.stringify(pathToFileURL(reactPath).href)}`));
const { addToShopCart } = await import(pathToFileURL(out).href);

const fails = [];
const expect = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const run = async (name, p, want) => { toasts.length = 0; plan = p; const ok = await addToShopCart("x", 1, 1); expect(`${name} → result`, ok, want.ok); expect(`${name} → message`, toasts[0], want.toast); };

const cartOf = (q) => answer(true, { item_count: q, items: q ? [{ variant_id: 1, quantity: q }] : [] });
const lost = new Error("Failed to fetch"); // the request went out, its answer never came back
const ADDED = "Added to your cart.";
const FAILED = "This item could not be added to the cart.";
const UNSURE = "We could not confirm this item was added. Check your cart before adding it again.";
const timeout = answer(false, {}, 504); // the store's servers answered with an error; the add may have gone through
// the cart starts empty (window.__OS26__.cart.lines); each case goes on from the cart the case before it read
await run("store added it, count refresh fails", { add: answer(true, {}), cart: new Error("offline") }, { ok: true, toast: ADDED });
await run("answer lost right after that (what the cart held is not known)", { add: lost, cart: cartOf(2) }, { ok: null, toast: UNSURE });
await run("store added it, count refresh answers 500", { add: answer(true, {}), cart: answer(false, {}, 500) }, { ok: true, toast: ADDED });
await run("store added it", { add: answer(true, {}), cart: cartOf(3) }, { ok: true, toast: ADDED });
await run("store refused it", { add: answer(false, { description: "Sold out." }), cart: cartOf(3) }, { ok: false, toast: "Sold out." });
await run("answer lost, the cart holds one more (3 → 4)", { add: lost, cart: cartOf(4) }, { ok: true, toast: ADDED });
await run("answer lost, the cart holds the same (4 → 4)", { add: lost, cart: cartOf(4) }, { ok: false, toast: FAILED });
await run("answer lost, the cart cannot be read", { add: lost, cart: new Error("offline") }, { ok: null, toast: UNSURE });
await run("store added it (cart read again)", { add: answer(true, {}), cart: cartOf(5) }, { ok: true, toast: ADDED });
await run("504 from the store, the cart holds one more (5 → 6)", { add: timeout, cart: cartOf(6) }, { ok: true, toast: ADDED });
await run("504 from the store, the cart holds the same (6 → 6)", { add: timeout, cart: cartOf(6) }, { ok: false, toast: FAILED });

if (fails.length) { console.error(`src/shopify/cart.js: add() must report whether the item is in the store's cart.\n  ${fails.join("\n  ")}\nA clear answer to the add request decides (2xx added, 4xx refused); when none arrives (no answer, 5xx), compare the cart before and after (true / false), and return null with the "check your cart" message when the cart cannot be read. Refreshing the count must never change the result.`); process.exit(1); }
console.log("shop cart: add() reports what the store's cart holds in all 11 cases");
