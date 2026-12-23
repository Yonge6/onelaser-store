/* The store cart of the redesign (src/shopify/cart.js): "added" is decided by the store's answer to the add request alone.
   A failed refresh of the cart count afterwards must never turn a successful add into a reported failure. An add whose
   answer got lost (no answer, 5xx, time-out) is "added" when the cart shows the item and "not known" otherwise, never
   "failed": the request may still reach the cart, and a visitor told "failed" adds the item a second time. The same
   option is then not sent again, however long the visitor waits, until the cart shows it or the visitor has opened the
   cart and adds it again. This holds across pages of the same tab; and when the first request still lands after the
   visitor added it again, the visitor is asked to check the quantity. Run by npm run theme. */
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
const kept = new Map(); // the tab's sessionStorage, which outlives a page
globalThis.sessionStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); } };
let reloads = 0;
globalThis.location = { pathname: "/", reload() { reloads += 1; } };
globalThis.document = { createElement: el, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, body: { append() {} }, dispatchEvent() {} };
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
const answer = (ok, body, status = ok ? 200 : 422) => ({ ok, status, json: async () => body });
let plan = {};
let posts = 0; // add requests that really went out
let events = 0; // "os26:cart-added" told to the page
globalThis.document.dispatchEvent = (e) => { if (e.type === "os26:cart-added") events += 1; };
const next = (x) => (Array.isArray(x) ? (x.length > 1 ? x.shift() : x[0]) : x); // a list of answers is used up in order
const changes = []; // what /cart/change.js was asked to set
globalThis.fetch = async (url, o) => {
  if (String(url).includes("/cart/change.js")) { changes.push(JSON.parse(o.body)); return next(plan.change); }
  const add = String(url).includes("/cart/add.js"); if (add) posts += 1; const step = next(add ? plan.add : plan.cart); if (step instanceof Error) throw step; return step;
};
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

const cartOf = (q, id = 1) => answer(true, { item_count: q, items: q ? [{ variant_id: id, quantity: q }] : [] });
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

/* Across pages (the reviewer's case): a 504 add, the visitor opens the store's cart page and does not find it, comes back
   and adds it again, then the first request lands after all. The page never changes the cart by itself (the store's cart
   cannot tell a late copy from one added on purpose); it asks the visitor once to check the quantity. Each page is a
   fresh copy of the script; what it knows comes from the page's cart and the tab's sessionStorage. */
const TWICE = "This item may have gone into your cart twice. Please check the quantity before checkout.";
const page = async (path, cartLines, n) => { location.pathname = path; window.__OS26__.cart = { count: cartLines.reduce((a, [, q]) => a + q, 0), lines: cartLines }; const m = await import(`${pathToFileURL(out).href}?page=${n}`); await new Promise((r) => { setImmediate(r); }); return m; };
const on = async (name, m, p, want) => { cases += 1; toasts.length = 0; plan = p; const sent = posts; const ok = await m.addToShopCart("y", 7, 1); expect(`${name} → result`, ok, want.ok); expect(`${name} → message`, toasts[0], want.toast); expect(`${name} → add request sent`, posts - sent, want.sent ?? 1); };
const asked = (name, n) => { cases += 1; expect(`${name} → asked to check`, toasts.filter((x) => x === TWICE).length, n); toasts.length = 0; };
kept.clear(); timers.length = 0; changes.length = 0;
let m = await page("/products/y", [], 1);
await on("504, the cart does not show it", m, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
m = await page("/products/y", [], 2);
await on("next page, same option again before opening the cart: nothing is sent", m, { add: answer(true, {}), cart: cartOf(0, 7) }, { ok: null, toast: UNSURE, sent: 0 });
await page("/cart", [], 3); // the store's own cart page: the visitor sees it is empty
m = await page("/products/y", [], 4);
await on("back from the cart page, adds again: sent", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(1, 7)] }, { ok: true, toast: ADDED });
toasts.length = 0;
await page("/collections/all", [[7, 2]], 5); // the first request landed late: the next page's cart holds two
asked("late first request", 1);
await page("/collections/all", [[7, 2]], 6);
asked("late first request, next page", 0);
// the same, but the visitor stays on the page: the page reads the cart again by itself and asks
kept.clear();
m = await page("/products/y", [], 21);
await on("504, the cart does not show it (stays on the page)", m, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
await page("/cart", [], 22);
m = await page("/products/y", [], 23);
timers.length = 0;
await on("adds again, stays on this page", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(1, 7)] }, { ok: true, toast: ADDED });
toasts.length = 0; plan = { cart: cartOf(2, 7) };
for (const f of timers.splice(0)) await f();
await new Promise((r) => { setImmediate(r); });
asked("late first request, found by the page's own look", 1);
/* A reading sent before an add (the one at the start of the page) comes back with the number from before it: the count in the menu
   must keep the add, also when the reading after it fails; a later reading alone says how many there are. */
{
  cases += 1; kept.clear(); timers.length = 0; toasts.length = 0;
  const c = await page("/collections/all", [], 41);
  const waits = []; const real = globalThis.fetch;
  globalThis.fetch = (u) => new Promise((ok, no) => { waits.push({ add: String(u).includes("add.js"), ok, no }); });
  const tick = () => new Promise((r) => { setImmediate(r); });
  c.syncCart(); const going = c.addToShopCart("y", 7, 1); await tick();
  expect("count at once", c.cartCount(), 1);
  waits.find((w) => !w.add).ok(cartOf(0, 7)); await tick(); await tick();
  expect("a reading from before the add arrives → count", c.cartCount(), 1);
  const n = waits.length; waits.find((w) => w.add).ok(answer(true, {})); await tick(); await tick();
  waits.slice(n).forEach((w) => w.no(new Error("offline"))); await going;
  expect("and the reading after it fails → count", c.cartCount(), 1);
  c.syncCart(); await tick(); waits.at(-1).ok(cartOf(1, 7)); await tick(); await tick();
  expect("a later reading → count, not one too many", c.cartCount(), 1);
  globalThis.fetch = real; toasts.length = 0; timers.length = 0;
}
// an add whose request never answers: after the time limit it is "not known" (the button is free again), never stuck
kept.clear(); timers.length = 0; toasts.length = 0;
m = await page("/products/y", [], 24);
cases += 1; plan = { add: new Promise(() => {}), cart: cartOf(0, 8) };
const hanging = m.addToShopCart("z", 8, 1);
await new Promise((r) => { setImmediate(r); });
for (const f of timers.splice(0)) f(); // the time limit passes
const stuck = new Promise((r) => { let n = 0; const tick = () => (++n > 200 ? r("still waiting: the add has no time limit") : setImmediate(tick)); tick(); });
expect("request never answers → result", await Promise.race([hanging, stuck]), null); expect("request never answers → message", toasts[0], UNSURE);
// both requests land before the cart is read after the second one: still two where one was wanted
kept.clear();
m = await page("/products/y", [], 7);
await on("504, nothing in the cart", m, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
await page("/cart", [], 8);
m = await page("/products/y", [], 9);
await on("added again, and the cart read after it already holds both", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(2, 7)] }, { ok: true, toast: ADDED });
asked("both landed before the read: asked right after the add", 1);
await page("/", [[7, 2]], 10);
asked("both landed before the read, next page: not again", 0);
// the visitor adds one more on purpose through the page: no question
kept.clear();
m = await page("/products/y", [], 11);
await on("504 again", m, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
await page("/cart", [], 12);
m = await page("/products/y", [], 13);
await on("adds again after the cart page", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(1, 7)] }, { ok: true, toast: ADDED });
await on("adds one more on purpose", m, { add: answer(true, {}), cart: cartOf(2, 7) }, { ok: true, toast: ADDED });
toasts.length = 0;
await page("/", [[7, 2]], 14);
asked("one more on purpose", 0);
// the visitor reloads the page while an add is still on its way (the reviewer's case): the new page's cart does not show
// it yet. The same option is not sent again until the cart shows it or the visitor has looked at the cart; when it is
// sent again after that and the first one lands too, the visitor is asked to check the quantity.
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 31);
cases += 1; plan = { add: new Promise(() => {}), cart: cartOf(0, 7) };
m.addToShopCart("y", 7, 1); // never answers on this page: the page is reloaded first
await new Promise((r) => { setImmediate(r); });
timers.length = 0;
m = await page("/products/y", [], 32);
await on("reloaded while the add was on its way, adds again: nothing is sent", m, { add: answer(true, {}), cart: cartOf(0, 7) }, { ok: null, toast: UNSURE, sent: 0 });
timers.length = 0;
m = await page("/products/y", [[7, 1]], 33);
await on("reloaded, the next page's cart already shows it: settled there, a click after that is a new add", m, { add: answer(true, {}), cart: cartOf(2, 7) }, { ok: true, toast: ADDED });
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 34);
cases += 1; plan = { add: new Promise(() => {}), cart: cartOf(0, 7) };
m.addToShopCart("y", 7, 1);
await new Promise((r) => { setImmediate(r); });
timers.length = 0;
await page("/products/y", [], 35); // reloaded; the first add is still on its way
cases += 1; toasts.length = 0; plan = { cart: cartOf(1, 7) }; told = events;
for (const f of timers.splice(0)) await f(); // the page looks at the cart by itself: it has landed
m = await page("/products/y", [[7, 1]], 36);
await on("reloaded, the add landed and the page found it: the option adds normally", m, { add: answer(true, {}), cart: cartOf(2, 7) }, { ok: true, toast: ADDED });
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 37);
cases += 1; plan = { add: new Promise(() => {}), cart: cartOf(0, 7) };
m.addToShopCart("y", 7, 1);
await new Promise((r) => { setImmediate(r); });
timers.length = 0;
await page("/cart", [], 38); // reloaded, then the cart page: empty
m = await page("/products/y", [], 39);
timers.length = 0;
await on("reloaded, cart opened and empty, adds again: sent", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(1, 7)] }, { ok: true, toast: ADDED });
toasts.length = 0;
await page("/", [[7, 2]], 40); // the add from before the reload landed late
asked("reloaded mid-add, sent again, the first landed late", 1);
// added again after the cart page, then the visitor goes on to another page; the first request lands only after that
// page was drawn (its cart shows one): that page reads the cart again by itself and asks
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 51);
await on("504, the cart does not show it (then moves on)", m, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
await page("/cart", [], 52);
m = await page("/products/y", [], 53);
await on("adds again, then goes to another page", m, { add: answer(true, {}), cart: [cartOf(0, 7), cartOf(1, 7)] }, { ok: true, toast: ADDED });
timers.length = 0; toasts.length = 0;
await page("/collections/all", [[7, 1]], 54); // drawn before the first request landed
asked("next page drawn with one", 0);
plan = { cart: cartOf(2, 7) }; // now it has landed
for (const f of timers.splice(0)) await f();
await new Promise((r) => { setImmediate(r); });
asked("late first request, found by the next page's own look", 1);
// the reviewer's next case: the add answers 504 and the page is reloaded while the cart is being read back
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 41);
cases += 1; plan = { add: timeout, cart: new Promise(() => {}) };
m.addToShopCart("y", 7, 1); // 504, then the read-back never finishes on this page
await new Promise((r) => { setImmediate(r); });
timers.length = 0;
m = await page("/products/y", [], 42);
await on("504, reloaded while the cart was read back, adds again: nothing is sent", m, { add: answer(true, {}), cart: cartOf(0, 7) }, { ok: null, toast: UNSURE, sent: 0 });
cases += 1; expect("the page never changes the cart by itself", changes, []);
location.pathname = "/";

/* 12-21: three more ways the page and the cart could disagree. */
const EARLIER = "Your earlier add is now in your cart. Please check the quantity before checkout.";
const buy = async (name, m, qty, p, want, more) => { cases += 1; toasts.length = 0; plan = p; const sent = posts, was = events; const ok = await m.addToShopCart("y", 7, qty, more); expect(`${name} → result`, ok, want.ok); expect(`${name} → message`, toasts[0], want.toast); if ("sent" in want) expect(`${name} → sent`, posts - sent, want.sent); if ("told" in want) expect(`${name} → told`, events - was, want.told); };
// three were asked for and got lost on the way, then the visitor changes to one and presses Buy Now: the cart holds three, so not straight to checkout
kept.clear(); timers.length = 0; location.pathname = "/products/y";
m = await page("/products/y", [], 61);
await buy("three packs, no answer", m, 3, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
await buy("then one pack, the three have landed", m, 1, { add: answer(true, {}), cart: cartOf(3, 7) }, { ok: null, toast: EARLIER, sent: 0 });
// five asked for, two left: the store puts in two and answers with an error
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 62);
await buy("five asked for, two in stock", m, 5, { add: answer(false, { description: "Only 2 left." }), cart: cartOf(2, 7) }, { ok: null, toast: "We could only add 2 of 5. That's all we have in stock right now." });
expect("five asked for, two in stock → no longer counted towards free shipping", m.gone(7), true); expect("another option still counts", m.gone(8), false);
// several colours together: only the last one opens the cart
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 63);
await buy("first of two colours", m, 1, { add: answer(true, {}), cart: cartOf(1, 7) }, { ok: true, toast: undefined, told: 0 }, true);
await buy("last of two colours", m, 1, { add: answer(true, {}), cart: cartOf(2, 7) }, { ok: true, toast: ADDED, told: 1 });
// the Back button brings a page back as it was left: an add that got lost on a later page is known there
kept.clear(); timers.length = 0; let back = null;
window.addEventListener = (k, f) => { if (k === "pageshow") back = f; }; document.addEventListener = () => {};
m = await page("/products/y", [], 64);
const older = back;
const later = await page("/products/y", [], 65);
await buy("an add gets lost on the later page", later, 1, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
timers.length = 0; older({ persisted: true }); await new Promise((r) => { setImmediate(r); });
await buy("back on the earlier page: not sent a second time", m, 1, { add: answer(true, {}), cart: cartOf(0, 7) }, { ok: null, toast: UNSURE, sent: 0 });
toasts.length = 0; plan = { cart: cartOf(1, 7) }; for (const f of timers.splice(0)) await f(); await new Promise((r) => { setImmediate(r); }); // it lands while the visitor is back on that page
await buy("back on the earlier page, it has landed since: a new add goes out", m, 1, { add: answer(true, {}), cart: cartOf(2, 7) }, { ok: true, toast: ADDED, sent: 1 });
/* gpt-review 12-21, second round (blocked): two colours picked, the red one's answer got lost and it lands later. It must
   leave the list by itself: pressing the button again may send the blue one only. Run with the page's own list (src/addPicked.js). */
const { pickList } = await import(pathToFileURL(resolve("src/addPicked.js")).href);
const twoColours = async (name, n, change, settled) => { // change: what the visitor does before pressing the button again
  kept.clear(); timers.length = 0; toasts.length = 0; cases += 1;
  const m = await page("/products/y", [], n), cart = { 71: 0, 72: 0 }; let late = true; const sent = [];
  const list = pickList(); list.edit({ 71: 1, 72: 1 });
  m.onArrival(list.arrived);
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (String(u).includes("/cart/add")) { const [i] = JSON.parse(o.body).items; sent.push(i.id); if (i.id === 71 && late) return timeout; cart[i.id] += i.quantity; return answer(true, {}); } return answer(true, { item_count: 0, items: Object.entries(cart).filter(([, q]) => q).map(([id, q]) => ({ variant_id: Number(id), quantity: q })) }); };
  const press = () => list.send({ add: (id, q, more) => m.addToShopCart("y", id, q, more), gone: m.gone });
  expect(`${name}: first press`, await press(), false); expect(`${name}: both still to be added`, list.now(), { 71: 1, 72: 1 });
  cart[71] = 1; late = false; const was = events; toasts.length = 0; // now the red one lands
  list.edit(change);
  if (settled) { for (const f of timers.splice(0)) await f(); expect(`${name}: said, and the cart is not opened over a half-added list`, [toasts[0], events - was], [EARLIER, 0]); }
  await press(); await press();
  globalThis.fetch = real; return { cart, sent, picks: list.now() };
};
expect("red lands later, then pressed again", await twoColours("red lands later", 71, (p) => p, true), { cart: { 71: 1, 72: 1 }, sent: [71, 72], picks: {} });
expect("red has landed unnoticed, then pressed again", await twoColours("red unnoticed", 72, (p) => p, false), { cart: { 71: 1, 72: 1 }, sent: [71, 72], picks: {} });
expect("red raised to 2 meanwhile", (await twoColours("red raised", 73, (p) => ({ ...p, 71: 2 }), true)).cart, { 71: 2, 72: 1 });
{ // found by a later page, then the Back button brings the list back
  kept.clear(); timers.length = 0; back = null; cases += 1;
  const m = await page("/products/y", [], 74), told = []; m.onArrival((id, q) => told.push([id, q])); const older2 = back;
  await buy("lost, then on to the next page", m, 1, { add: timeout, cart: cartOf(0, 7) }, { ok: null, toast: UNSURE });
  await page("/collections/all", [[7, 1]], 75); older2({ persisted: true }); expect("Back button: the list hears of it", told, [["7", 1]]);
}
/* gpt-review 12-21 (blocked): 5 red and 1 blue, "Only 2 available" and nothing put in: red left the list as if sold out, and Buy
   Now went to checkout with the blue one. A colour leaves the list when it is in the cart, or when there is no more of it. */
const fewLeft = async (name, n, words, putIn, want) => {
  kept.clear(); timers.length = 0; toasts.length = 0; cases += 1;
  const m = await page("/products/y", [], n), cart = { 71: 0, 72: 0 }, sent = [], list = pickList(), real = globalThis.fetch;
  list.edit({ 71: 5, 72: 1 });
  globalThis.fetch = async (u, o) => { if (String(u).includes("/cart/add")) { const [i] = JSON.parse(o.body).items; sent.push(i.id); if (i.id === 71 && i.quantity > 2) { cart[71] += putIn; return answer(false, { description: words }); } cart[i.id] += i.quantity; return answer(true, {}); } return answer(true, { item_count: 0, items: Object.entries(cart).filter(([, q]) => q).map(([id, q]) => ({ variant_id: Number(id), quantity: q })) }); };
  const press = () => list.send({ add: (id, q, more) => m.addToShopCart("y", id, q, more), gone: m.gone });
  const first = await press(), left = list.now(); await press(); const again = list.now();
  if (want.fixed) { list.edit((p) => ({ ...p, 71: 2 })); want.fixed = false; expect(`${name}: two asked for instead, both colours go in`, [await press(), { ...cart }], [true, { 71: 2, 72: 1 }]); }
  globalThis.fetch = real; expect(name, [first, left, again], [false, want.left, want.again]);
};
await fewLeft("only 2 available, none put in: red stays on the list", 81, "Only 2 available", 0, { left: { 71: 5, 72: 1 }, again: { 71: 5, 72: 1 }, fixed: true });
await fewLeft("only 2 left, both put in: red is done, blue follows", 82, "Only 2 left", 2, { left: { 72: 1 }, again: {} });
await fewLeft("sold out: red leaves the list, blue follows", 83, "The product is already sold out.", 0, { left: { 72: 1 }, again: {} });
const supply = (await import("node:fs")).readFileSync("src/pages/Supply.jsx", "utf8");
if (!/pickList\(/.test(supply) || !/\.send\(\{/.test(supply)) fails.push("src/pages/Supply.jsx: several colours are added with pickList(...).send (src/addPicked.js), not a loop of its own");
if (!/<input type="checkbox" checked=\{withIt\}/.test(supply) || !/const \[withIt, setWithIt\] = useState\(false\);/.test(supply) || (supply.match(/\.send\(\{/g) || []).length < 2) fails.push("src/pages/Supply.jsx: what goes with an accessory can be ticked (never ticked by itself) and is added with it through pickList(...).send");
if ((supply.match(/disabled=\{busy/g) || []).length < 6) fails.push("src/pages/Supply.jsx: swatches, amounts and the mode button are disabled={busy} while colours are being added");
/* gpt-review 12-21, third round (blocked): the list emptied while the first colour was on its way counted as "all added", and Buy Now went to checkout with that one. */
{ cases += 1; const list = pickList(), got = []; list.edit({ 71: 1, 72: 2 });
  const ok = await list.send({ add: async (id, n) => { list.edit({}); list.edit((l) => ({ ...l, 72: 9 })); got.push([id, n]); return true; }, gone: () => false });
  expect("changed while adding: what was picked is added", [ok, got, list.now()], [true, [["71", 1], ["72", 2]], {}]);
  list.edit({ 73: 1 }); expect("after that the list takes changes again", list.now(), { 73: 1 });
  let let2; const hold = new Promise((f) => { let2 = f; }); const first = list.send({ add: () => hold, gone: () => false });
  expect("pressed twice: the second press adds nothing", await list.send({ add: async () => { got.push("twice"); return true; }, gone: () => false }), false); let2(true); await first; expect("pressed twice", got.includes("twice"), false); }
if (!/return true;\n    \};\n    const toggle/.test((await import("node:fs")).readFileSync("src/cart.jsx", "utf8"))) fails.push("src/cart.jsx: the preview's add() answers true like the store's, or a second colour is never added and Buy Now goes nowhere");
/* An accessory with what goes with it (gpt-review 12-23, blocked twice): the feeder in and its base sold out → a second press added
   the feeder again; the feeder sold out → the base was bought alone; the filter unit in, its filters refused for now, the tick
   taken off → the unit went in twice; the item taken out of the cart in the drawer → Check out without it. */
{
  const { pairBuy } = await import("../src/addPicked.js");
  // a cart, and a page: steps are "buy", "untick", "tick", ["qty", n], ["remove", id] (in the drawer), ["late", id, n] (an unknown add turns up), "blind" (the cart can't be read)
  const walk = async (answers, steps) => { // answers: "in", "out" (sold out), "?" (no answer), "429" (refused for now)
    const cart = { 71: 0, 72: 0 }, sold = new Set(), ends = []; let i = 0, blind = false, qty = 1, tick = true;
    const buy = pairBuy(), gone = (id) => sold.has(String(id)), holds = (id) => (blind ? null : cart[id]), draw = () => { buy.check(holds); buy.wish([[71, qty], ...(tick && !gone(72) ? [[72, 1]] : [])]); };
    draw();
    for (const s of steps) {
      const [what, a, b] = [].concat(s);
      if (what === "buy") {
        const end = await buy.send({ gone, holds, look: async () => !blind, add: async (id, n) => { const x = answers[i]; i += 1; if (x === "out") sold.add(String(id)); if (x === "in") cart[id] += n; return x === "in" ? true : x === "?" ? null : false; } });
        ends.push(end); if (end) tick = false; if (end && end !== "alone") qty = 1;
      } else if (what === "untick") tick = false; else if (what === "tick") tick = true; else if (what === "qty") qty = a; else if (what === "blind") blind = true;
      else if (what === "remove") cart[a] = 0; else if (what === "late") { cart[a] += b; ends.push(`more:${buy.arrived(String(a), b)}`); }
      draw();
    }
    return [ends.join(), cart[71], cart[72], buy.rest().map(([id, n]) => `${id}x${n}`).join()];
  };
  for (const [name, answers, steps, want] of [
    ["both in", ["in", "in"], ["buy"], ["paid", 1, 1, "71x1"]],
    ["bought once more afterwards: a new purchase", ["in", "in", "in"], ["buy", "buy"], ["paid,paid", 2, 1, "71x1"]],
    ["the other one sold out: nothing left to add, on to checkout", ["in", "out"], ["buy", "buy"], ["alone,paid", 1, 0, "71x1"]],
    ["the item itself sold out: the other one is not bought", ["out"], ["buy"], ["out", 0, 0, "71x1"]],
    ["no answer for the other one: the next press sends only that", ["in", "?", "in"], ["buy", "buy"], [",paid", 1, 1, "71x1"]],
    ["no answer for the item: nothing else is sent before it", ["?", "in", "in"], ["buy", "buy"], [",paid", 1, 1, "71x1"]],
    ["the other one refused for now, its tick taken off: the item is not added again", ["in", "429"], ["buy", "untick", "buy"], [",paid", 1, 0, "71x1"]],
    ["the other one refused for now, two of the item wanted: one more", ["in", "429", "in", "in"], ["buy", ["qty", 2], "buy"], [",paid", 2, 1, "71x1"]],
    ["the other one sold out, the item taken out of the cart: it is to be added again", ["in", "out"], ["buy", ["remove", 71]], ["alone", 0, 0, "71x1"]],
    ["the other one refused, the item taken out: both are added", ["in", "429", "in", "in"], ["buy", ["remove", 71], "buy"], [",paid", 1, 1, "71x1"]],
    ["the item's unknown add turns up: only the other one is left", ["?", "in"], ["buy", ["late", 71, 1], "buy"], [",more:true,paid", 1, 1, "71x1"]],
    ["the other one's unknown add turns up: nothing is left", ["in", "?"], ["buy", ["late", 72, 1]], [",more:false", 1, 1, ""]],
    ["the cart can't be read before checkout: the cart page first", ["in", "out"], ["buy", "blind", "buy"], ["alone,unread", 1, 0, "71x1"]],
  ]) { cases += 1; expect(`with what goes with it: ${name}`, await walk(answers, steps), want); }
  { // taken out in the drawer at the very moment of the press that said "Check out"
    const cart = { 71: 0 }; let adds = 0; const buy = pairBuy(), go = () => buy.send({ gone: (id) => id === "72", holds: (id) => cart[id] ?? 0, look: async () => true, add: async (id, n) => { adds += 1; if (id === "72") return false; cart[id] += n; return true; } });
    buy.wish([[71, 1], [72, 1]]); await go(); buy.wish([[71, 1]]); cart[71] = 0;
    cases += 1; expect("Check out pressed for an item just taken out: no checkout, nothing added", [await go(), adds, buy.rest().length], ["", 2, 1]);
  }
  { // the same moment, with the other one still to be added: the item goes in again first, then the other one
    const cart = { 71: 0, 72: 0 }, sent = []; let no = true; const buy = pairBuy(), go = () => buy.send({ gone: () => false, holds: (id) => cart[id], look: async () => true, add: async (id, n) => { sent.push(id); if (id === "72" && no) { no = false; return false; } cart[id] += n; return true; } });
    buy.wish([[71, 1], [72, 1]]); await go(); cart[71] = 0;
    cases += 1; expect("the item just taken out, the other one still to be added", [await go(), sent.join()], ["paid", "71,72,71,72"]);
  }
  if (!/pairBuy\(/.test(supply) || !/if \(thenCheckout && end === "paid"\) go\("\/checkout"\)/.test(supply) || (supply.match(/go\("\/checkout"\)/g) || []).length !== 2) fails.push("src/pages/Supply.jsx: what happens after the press is decided by pairBuy (src/addPicked.js); checkout only when it says \"paid\"");
  if (!/buy\.check\(holds\)/.test(supply)) fails.push("src/pages/Supply.jsx: what this purchase has in the cart is compared with the cart whenever it changes (buy.check(holds))");
  if (!/\{needV && a\.needs\[1\] && <>/.test(supply) || !/const inStock = \(v\) => !!v &&/.test(supply)) fails.push("src/pages/Supply.jsx: \"Goes with it\" only when a version of it goes with this item (needV): with none left the page broke");
  /* Which version goes with it: the lens holder takes 2″ and 2.5″ lenses, the 1.5″ one was added with it. */
  const { ACCESSORIES, companions } = await import("../src/data/supplies.js");
  const cat = JSON.parse((await import("node:fs")).readFileSync("src/data/catalog.json", "utf8")), all = Array.isArray(cat) ? cat : cat.products || Object.values(cat);
  for (const [handle, a] of Object.entries(ACCESSORIES)) {
    const need = a.needs?.[1] && all.find((p) => p.handle === a.needs[0]);
    if (!need) continue;
    cases += 1;
    for (const x of a.needs[2] || []) if (!need.variants.some((v) => v.title === x)) fails.push(`src/data/supplies.js: ${handle} names the version "${x}", which ${need.handle} does not have`);
    if (!a.needs[2] && need.variants.some((v) => /series|hydra|cobra|xrf/i.test(v.title))) fails.push(`src/data/supplies.js: ${need.handle} has versions for certain machines: say in "needs" of ${handle} which ones go with it`);
    if (!companions(handle, need, "").length) fails.push(`src/data/supplies.js: no version of ${need.handle} goes with ${handle}`);
  }
  const lens = all.find((p) => p.handle === "2-inch-focal-lens-laser-engraver");
  for (const m of ["", "x", "hg1"]) expect(`lenses for the magnetic holder, machine "${m}"`, companions("magswitch-lens-holder-replacement-kit", lens, m).map((v) => v.title.split('"')[0]), ["2", "2.5"]);
}
/* The first of several is in: the page is told at once (the drawer would otherwise show the old cart when the next one fails). */
{
  kept.clear(); timers.length = 0; m = await page("/products/y", [], 91);
  const told = document.dispatchEvent, got = []; document.dispatchEvent = (e) => { got.push(e.type); };
  plan = { add: answer(true, {}), cart: cartOf(1, 7) }; await m.addToShopCart("y", 7, 1, true);
  plan = { add: answer(false, { description: "Sold out." }), cart: cartOf(1, 7) }; await m.addToShopCart("z", 8, 1); document.dispatchEvent = told;
  cases += 1; expect("one in, the next refused: what the page is told", got, ["os26:cart-adding", "os26:cart-behind", "os26:cart-adding"]);
}
/* What went in without an "added" (gpt-review 12-23, blocked): the drawer would show the old items and total over a Check out that charges the new ones. */
{
  const told = document.dispatchEvent, hear = async (f) => { const got = []; document.dispatchEvent = (e) => { got.push(e.type); }; await f(); document.dispatchEvent = told; return got.includes("os26:cart-behind"); };
  kept.clear(); timers.length = 0; m = await page("/products/y", [], 92);
  cases += 1; expect("two asked for, one put in and refused (422): the drawer is told", await hear(async () => { plan = { add: answer(false, { description: "Only 1 left" }), cart: cartOf(1, 7) }; await m.addToShopCart("y", 7, 2); }), true);
  cases += 1; expect("refused with nothing put in: it is not", await hear(async () => { plan = { add: answer(false, { description: "Sold out." }), cart: cartOf(1, 7) }; await m.addToShopCart("y", 7, 1); }), false);
  kept.clear(); timers.length = 0; m = await page("/products/y", [], 93);
  plan = { add: timeout, cart: cartOf(0, 7) }; await m.addToShopCart("y", 7, 1);
  cases += 1; expect("an earlier add turned up, now another quantity is asked for: the drawer is told", await hear(async () => { plan = { cart: cartOf(1, 7) }; await m.addToShopCart("y", 7, 3); }), true);
  // the add tells the page at once, with what it will come to
  let going = null; document.dispatchEvent = (e) => { if (e.type === "os26:cart-adding") going = e.detail; };
  kept.clear(); m = await page("/products/y", [], 94); plan = { add: answer(true, {}), cart: cartOf(1, 7) }; const first = m.addToShopCart("y", 7, 1, true);
  cases += 1; expect("an add tells the page that it is on its way", [!!going, going?.more, await going?.done, await first], [true, true, true, true]); document.dispatchEvent = told;
  cases += 1; expect("what the cart holds of an option", [m.cartHolds(7), m.cartHolds(8), await m.readCart()], [1, 0, true]);
}
// too many requests (429) says nothing about the stock; sold out (422) does
kept.clear(); timers.length = 0;
m = await page("/products/y", [], 76);
await buy("429: refused for now", m, 1, { add: answer(false, {}, 429), cart: cartOf(0, 7) }, { ok: false, toast: FAILED }); expect("429 → still in stock", m.gone(7), false);
await buy("422: sold out", m, 1, { add: answer(false, { description: "Sold out." }), cart: cartOf(0, 7) }, { ok: false, toast: "Sold out." }); expect("422 → no more of it", m.gone(7), true);
/* fourth round (blocked): a purchase limit is a 422 too. The refused colour stays on the list; it is not sold out. */
for (const [n, description, out] of [["a purchase limit", "You can only add 3 of this item to the cart.", false], ["a limit, other words", "Quantity must be 2 or less per order.", false], ["a minimum", "You must add at least 2 of this item.", false], ["no reason given", "", false],
  ["sold out, the store's words", "The product 'Red' is already sold out.", true], ["all of it is in the cart", "All 2 Red - 12 x 20 are in your cart.", true]]) {
  kept.clear(); timers.length = 0; m = await page("/products/y", [], 78);
  plan = { add: answer(false, { description }), cart: cartOf(0, 7) }; toasts.length = 0;
  const list = pickList(); list.edit({ 7: 5, 8: 1 }); const all = await list.send({ add: (id, q, more) => m.addToShopCart("x", id, q, more), gone: m.gone });
  cases += 1; expect(`422, ${n}`, [all, m.gone(7), "7" in list.now(), list.now()[8]], [false, out, !out, 1]);
}
/* third round (blocked): coming back to the tab forgot what was sold out, and "ships free" counted it again. Forgotten only when the cart holds less of it than then. */
const tab = async (cart) => { plan = { cart }; document.visibilityState = "visible"; for (const f of shows) f(); await new Promise((r) => { setImmediate(r); }); await new Promise((r) => { setImmediate(r); }); };
const shows = []; const listen = document.addEventListener; document.addEventListener = (k, f) => { if (k === "visibilitychange") shows.push(f); };
kept.clear(); timers.length = 0; m = await page("/products/y", [[7, 2]], 77);
await buy("422 with two in the cart", m, 1, { add: answer(false, { description: "Sold out." }), cart: cartOf(2, 7) }, { ok: false, toast: "Sold out." });
await tab(cartOf(2, 7)); expect("back to the tab: still sold out", [shows.length > 0, m.gone(7)], [true, true]);
await tab(cartOf(1, 7)); expect("one taken out of the cart: there is stock again", m.gone(7), false);
document.addEventListener = listen;
delete window.addEventListener; delete document.addEventListener;
/* last round (blocked): two adds one after the other, the first one's cart reading comes back last: the drawer must never get the older cart. */
{
  kept.clear(); timers.length = 0; m = await page("/products/y", [], 88);
  const wait = () => { let go; const p = new Promise((r) => { go = r; }); return [p, go]; }, turn = async () => { for (let i = 0; i < 4; i += 1) await new Promise((r) => { setImmediate(r); }); };
  const told = document.dispatchEvent, carts = []; document.dispatchEvent = (e) => { if (e.type === "os26:cart-added") carts.push(e.detail?.cart?.item_count); };
  const [first, goFirst] = wait(), [second, goSecond] = wait(); plan = { add: answer(true, {}), cart: [first, second] };
  const one = m.addToShopCart("y", 7, 1); await turn(); const two = m.addToShopCart("z", 8, 1); await turn();
  goSecond(answer(true, { item_count: 2, items: [{ variant_id: 7, quantity: 1 }, { variant_id: 8, quantity: 1 }] })); await turn();
  goFirst(cartOf(1, 7)); await Promise.all([one, two]); document.dispatchEvent = told;
  cases += 1; expect("the first add's reading comes back last: the cart handed to the drawer", carts, [2, 2]);
}
// the store's cart page: a second copy that lands later is not in its list, so the page is drawn anew, then the question comes once
kept.clear(); timers.length = 0; reloads = 0; toasts.length = 0;
kept.set("os26-cart-unsure", JSON.stringify({ u: [], d: [["7", { keep: 1, extra: 1, until: clock + 600000 }]], s: [] }));
await page("/cart", [[7, 1]], 66);
plan = { cart: cartOf(2, 7) }; for (const f of timers.splice(0)) await f(); await new Promise((r) => { setImmediate(r); });
expect("cart page out of date → drawn anew", reloads, 1); asked("cart page out of date, before it is drawn anew", 0);
timers.length = 0; await page("/cart", [[7, 2]], 67);
asked("cart page drawn anew", 1); expect("cart page drawn anew → not again", reloads, 1);
location.pathname = "/";

/* A one-click "Add" puts in the option whose price the card shows: the cheapest in stock (lowestOption in
   src/shopify/shop.js), never simply the first option, which may be sold out. */
const { readdirSync, readFileSync, statSync } = await import("node:fs");
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : /\.(jsx?|mjs)$/.test(f) ? [p] : []; });
for (const f of walk("src")) readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (/\badd\([^)]*variants\[0\]/.test(l)) fails.push(`${f}:${i + 1} adds variants[0] to the cart: use lowestOption(product.variants).id`); });

if (fails.length) { console.error(`src/shopify/cart.js: add() must report whether the item is in the store's cart.\n  ${fails.join("\n  ")}\nA clear answer to the add request decides (2xx added, 4xx refused). When none arrives (no answer, 5xx): added if the cart now holds more of the option; otherwise return null with the "check your cart" message (never "failed": the request may still arrive), and do not send the same option again, however much time passes, until the cart shows it or the visitor has opened the cart (cartLookedAt) and adds it again. That state is kept in sessionStorage across pages (opening the cart page counts as opening the cart); when an add sent again after that is followed by the first one landing late (the cart holds more than counted), the visitor is asked once to check the quantity; the page never changes the cart itself. An add request with no answer within its time limit counts as no answer; an add still on its way when the page is left is written down before it is sent and counts as unsure on the next page. Refreshing the count must never change the result.`); process.exit(1); }
console.log(`shop cart: add() reports what the store's cart holds in all ${cases} cases`);
