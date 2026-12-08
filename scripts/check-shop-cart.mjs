/* The store cart of the redesign (src/shopify/cart.js): "added" is decided by the store's answer to the add request alone.
   A failed refresh of the cart count afterwards must never turn a successful add into a reported failure. An add whose
   answer got lost (no answer, 5xx, time-out) is "added" when the cart shows the item and "not known" otherwise, never
   "failed": the request may still reach the cart, and a visitor told "failed" adds the item a second time. The same
   option is then not sent again, however long the visitor waits, until the cart shows it or the visitor has opened the
   cart and adds it again. Run by npm run theme. */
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
globalThis.document = { createElement: el, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, body: { append() {} }, dispatchEvent() {} };
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
const answer = (ok, body, status = ok ? 200 : 422) => ({ ok, status, json: async () => body });
let plan = {};
let posts = 0; // add requests that really went out
let events = 0; // "os26:cart-added" told to the page
globalThis.document.dispatchEvent = () => { events += 1; };
const next = (x) => (Array.isArray(x) ? (x.length > 1 ? x.shift() : x[0]) : x); // a list of answers is used up in order
globalThis.fetch = async (url) => { const add = String(url).includes("/cart/add.js"); if (add) posts += 1; const step = next(add ? plan.add : plan.cart); if (step instanceof Error) throw step; return step; };
// time and timers are driven by hand, so the waits of cart.js can be walked through
let clock = 1_000_000;
Date.now = () => clock;
const timers = [];
globalThis.setTimeout = (f) => { timers.push(f); return 0; };
const pass = (ms) => { clock += ms; };

// react is resolved from the repository, not from the temp folder
const { createRequire } = await import("node:module");
const reactPath = createRequire(resolve("package.json")).resolve("react");
writeFileSync(out, (await import("node:fs")).readFileSync(out, "utf8").replace(/from "react"/g, `from ${JSON.stringify(pathToFileURL(reactPath).href)}`));
const { addToShopCart, cartLookedAt } = await import(pathToFileURL(out).href);

const fails = [];
const expect = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
let cases = 0;
const run = async (name, p, want, id = 1) => {
  cases += 1; toasts.length = 0; plan = p; const sent = posts;
  const ok = await addToShopCart("x", id, 1);
  expect(`${name} → result`, ok, want.ok); expect(`${name} → message`, toasts[0], want.toast);
  expect(`${name} → add request sent`, posts - sent, want.sent ?? 1);
};

const cartOf = (q) => answer(true, { item_count: q, items: q ? [{ variant_id: 1, quantity: q }] : [] });
const lost = new Error("Failed to fetch"); // the request went out, its answer never came back
const ADDED = "Added to your cart.";
const FAILED = "This item could not be added to the cart.";
const UNSURE = "We couldn't confirm this was added. Check your cart before adding again.";
const timeout = answer(false, {}, 504); // the store's servers answered with an error; the add may have gone through
// the cart starts empty (window.__OS26__.cart.lines); each case goes on from the cart the case before it read
await run("store added it, count refresh fails", { add: answer(true, {}), cart: new Error("offline") }, { ok: true, toast: ADDED });
await run("answer lost right after that (what the cart held is not known)", { add: lost, cart: cartOf(2) }, { ok: null, toast: UNSURE });
await run("same option again at once: nothing is sent", { add: answer(true, {}), cart: cartOf(2) }, { ok: null, toast: UNSURE, sent: 0 });
await run("another option meanwhile is not held back", { add: answer(true, {}), cart: cartOf(2) }, { ok: true, toast: ADDED }, 2);
pass(600000);
await run("ten minutes later, cart not opened: still nothing is sent (the lost add may yet arrive)", { add: answer(true, {}), cart: cartOf(2) }, { ok: null, toast: UNSURE, sent: 0 });
cartLookedAt();
await run("the visitor opened the cart and adds again: sent", { add: answer(true, {}), cart: cartOf(3) }, { ok: true, toast: ADDED });
await run("store added it, count refresh answers 500", { add: answer(true, {}), cart: answer(false, {}, 500) }, { ok: true, toast: ADDED });
await run("store added it", { add: answer(true, {}), cart: cartOf(3) }, { ok: true, toast: ADDED });
await run("store refused it", { add: answer(false, { description: "Sold out." }), cart: cartOf(3) }, { ok: false, toast: "Sold out." });
await run("answer lost, the cart holds one more (3 → 4)", { add: lost, cart: cartOf(4) }, { ok: true, toast: ADDED });
await run("answer lost, the cart holds the same (4 → 4): not known, never failed", { add: lost, cart: cartOf(4) }, { ok: null, toast: UNSURE });
await run("same option again at once, cart still the same: nothing is sent", { add: answer(true, {}), cart: cartOf(4) }, { ok: null, toast: UNSURE, sent: 0 });
await run("same option again, the lost add has arrived meanwhile (4 → 5): added, nothing sent", { add: answer(true, {}), cart: cartOf(5) }, { ok: true, toast: ADDED, sent: 0 });
await run("answer lost, the cart cannot be read", { add: lost, cart: new Error("offline") }, { ok: null, toast: UNSURE });
cartLookedAt();
await run("cart opened, but it cannot be read now: nothing is sent", { add: answer(true, {}), cart: new Error("offline") }, { ok: null, toast: UNSURE, sent: 0 });
await run("cart opened and readable, it holds the same (5): sent", { add: answer(true, {}), cart: [cartOf(5), cartOf(6)] }, { ok: true, toast: ADDED });
await run("504 from the store, the cart holds one more (6 → 7)", { add: timeout, cart: cartOf(7) }, { ok: true, toast: ADDED });
timers.length = 0;
await run("504 from the store, the cart holds the same (7 → 7): not known, never failed", { add: timeout, cart: cartOf(7) }, { ok: null, toast: UNSURE });
// the cart is read again by itself a little later: the add arrived after all (7 → 8), the page says so once
cases += 1; toasts.length = 0; plan = { cart: cartOf(8) }; let told = events; let sentBefore = posts;
for (const f of timers.splice(0)) await f();
expect("the 504 add arrived later → message", toasts[0], ADDED); expect("the 504 add arrived later → told to the page once", events - told, 1); expect("the 504 add arrived later → nothing sent", posts - sentBefore, 0);
await run("after that the option is added normally again", { add: answer(true, {}), cart: cartOf(9) }, { ok: true, toast: ADDED });
// the visitor clicks again in the very moment the cart is read by itself: one message, one event, nothing sent
timers.length = 0;
await run("504 again, the cart holds the same (9 → 9)", { add: timeout, cart: cartOf(9) }, { ok: null, toast: UNSURE });
cases += 1; toasts.length = 0; plan = { add: answer(true, {}), cart: cartOf(10) }; told = events; sentBefore = posts;
const due = timers.splice(0); // the automatic looks that are due, taken before the click starts its own timers
const both = await Promise.all([addToShopCart("x", 1, 1), ...due.map((f) => f())]);
expect("click and automatic look at once → result", both[0], true); expect("click and automatic look at once → one message", toasts.filter((x) => x === ADDED).length, 1);
expect("click and automatic look at once → told to the page once", events - told, 1); expect("click and automatic look at once → nothing sent", posts - sentBefore, 0);

if (fails.length) { console.error(`src/shopify/cart.js: add() must report whether the item is in the store's cart.\n  ${fails.join("\n  ")}\nA clear answer to the add request decides (2xx added, 4xx refused). When none arrives (no answer, 5xx): added if the cart now holds more of the option; otherwise return null with the "check your cart" message (never "failed": the request may still arrive), and do not send the same option again, however much time passes, until the cart shows it or the visitor has opened the cart (cartLookedAt) and adds it again. Refreshing the count must never change the result.`); process.exit(1); }
console.log(`shop cart: add() reports what the store's cart holds in all ${cases} cases`);
