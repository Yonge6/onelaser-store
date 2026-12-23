/* Old pages with the new menu (src/shopify/oldtheme.js): after an add from the new menu the old theme's cart drawer is
   filled with the store's answer. Two adds in a row ask the store twice and the answers may come back in the other
   order; the drawer must end up showing the newest cart, never an older answer on top of a newer one. Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// oldtheme.js is browser code: bundle it for Node, together with the list of open popups it asks (one shared copy).
const dir = mkdtempSync(join(tmpdir(), "os26-drawer-"));
const entry = join(dir, "entry.mjs");
const out = join(dir, "oldtheme.mjs");
writeFileSync(entry, `export * from ${JSON.stringify(resolve("src/shopify/oldtheme.js"))};\nexport { dialogs } from ${JSON.stringify(resolve("src/dialogs.js"))};\n`);
execFileSync("npx", ["esbuild", entry, "--bundle", "--format=esm", "--platform=node", "--define:__OS26_SHOP__=true", "--log-level=warning", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
writeFileSync(join(dir, "package.json"), "{}");

// A page of the old theme: the layer of the new menu is there, the redesign's own page root is not.
const shows = []; // what the drawer was told to show, in order ("open" = slid in by the theme, "quiet" = filled without opening)
const subs = []; // the old theme's "cart-update" listeners
let publishWhileDrawing = false;
const inner = { set innerHTML(v) { shows.push(["quiet", v]); } };
const marks = []; // the drawer's heading: true = "Added to your cart", false = "Your cart" (oldtheme.js, drawerExtras)
const drawer = {
  classList: { held: false, add(n) { if (n === "os26-adding") this.held = true; }, remove(n) { if (n === "os26-adding") this.held = false; }, contains: () => false, toggle(name, on) { if (name === "os26-added") marks.push(on); } },
  dataset: {},
  addEventListener(type, f, capture) { if (type === "input") onInput = f; if (type === "click" && capture) onHold = f; else if (type === "click") onDrawerClick = f; },
  querySelector: (sel) => (sel === "#CartDrawer" ? inner : sel === "[data-os26-cart]" && drawnCart !== null ? { dataset: { os26Cart: drawnCart } } : sel === 'textarea[name="note"]' ? box : null),
  renderContents({ sections }) { shows.push(["open", sections["cart-drawer"]]); if (publishWhileDrawing) subs.forEach((f) => f()); },
  getSectionsToRender: () => [{ id: "cart-drawer", selector: "#CartDrawer" }],
  getSectionInnerHTML: (html) => html,
};
let onAdded = null, onBack = null, onBehind = null, onAdding = null, onInput = null;
let box = null; // the order note's field; null: the theme shows none
const saved = []; // notes sent to the store
let noteFails = false;
let drawnCart = null; // what the drawer was drawn with (snippets/os26-cart-pay.liquid): "key:quantity,…|total"; null: not there
let storeCart = { items: [], total_price: 0 }; // /cart.js; null: it answers with an error
const cartIs = (total, ...items) => { storeCart = { items: items.map(([key, quantity]) => ({ key, quantity })), total_price: total }; };
const written = () => `${storeCart.items.map((i) => `${i.key}:${i.quantity}`).join(",")}|${storeCart.total_price}`;
let onDrawerClick = null;
let onHold = null;
let nextAdd = null; // when set, the next drawer Add waits for this promise
const adds = []; // what the drawer's own "Add" buttons asked cart.js to add
globalThis.window = { __OS26__: {}, subscribe: (name, f) => { if (name === "cart-update") subs.push(f); }, location: { reload() {} } };
globalThis.document = {
  getElementById: (id) => (id === "os26-layer" ? {} : null),
  querySelector: (sel) => (sel === "cart-drawer" ? drawer : sel === "#CartDrawer" ? inner : null),
  visibilityState: "visible",
  addEventListener: (type, f) => { if (type === "os26:cart-added") onAdded = f; if (type === "visibilitychange") onBack = f; if (type === "os26:cart-behind") onBehind = f; if (type === "os26:cart-adding") onAdding = f; },
};
const waiting = []; // drawer refreshes asked of the store and not answered yet, oldest first
globalThis.fetch = (url, o) => (String(url).endsWith("cart/update.js") ? Promise.resolve().then(() => { if (noteFails) return { ok: false }; const { note } = JSON.parse(o.body); saved.push(note); if (storeCart) storeCart.note = note; return { ok: true, json: async () => ({}) }; }) : String(url).endsWith("cart.js") ? Promise.resolve(storeCart ? { ok: true, json: async () => storeCart } : { ok: false, json: async () => ({}) }) : new Promise((res) => { waiting.push(res); }));
const cartWith = (n) => ({ ok: true, json: async () => ({ "cart-drawer": `${n} in the cart`, "cart-icon-bubble": "" }) });
const settle = () => new Promise((r) => { setImmediate(r); });

const { bridgeOldTheme, dialogs } = await import(pathToFileURL(out).href);
bridgeOldTheme(() => {}, async (handle, id, qty) => { adds.push([handle, id, qty]); return nextAdd ? nextAdd : null; });

const fails = [];
let cases = 0;
/* steps: "add" = an add from the new menu told to the page; ["answer", i, n] = the store answers the i-th open refresh
   with a cart of n (n = null: an error page); "theme" = the old theme changed the cart itself and redrew its drawer. */
const run = async (name, steps, want, { popup = false, publish = false } = {}) => {
  cases += 1; shows.length = 0; waiting.length = 0; publishWhileDrawing = publish;
  if (popup) dialogs.push({});
  for (const step of steps) {
    if (step === "add") onAdded({ detail: { variantId: 1 } });
    else if (step === "theme") subs.forEach((f) => f());
    else { const [, i, n] = step; waiting.splice(i, 1)[0](n === null ? { ok: false, json: async () => ({}) } : cartWith(n)); }
    await settle();
  }
  if (popup) dialogs.pop();
  if (JSON.stringify(shows) !== JSON.stringify(want)) fails.push(`${name}: the drawer was shown ${JSON.stringify(shows)}, expected ${JSON.stringify(want)}`);
};

await run("two adds, answers in order", ["add", "add", ["answer", 0, 1], ["answer", 0, 2]], [["open", "1 in the cart"], ["open", "2 in the cart"]]);
await run("two adds, the newer answer first: the older one is dropped", ["add", "add", ["answer", 1, 2], ["answer", 0, 1]], [["open", "2 in the cart"]]);
await run("two adds, the newer refresh fails: the older answer is still shown", ["add", "add", ["answer", 1, null], ["answer", 0, 1]], [["open", "1 in the cart"]]);
await run("a refresh fails and its second try fails: nothing old is shown", ["add", ["answer", 0, null], ["answer", 0, null]], []);
if (drawer.dataset.os26Stale !== "1") fails.push("a drawer that could not be redrawn after an add must be marked stale (dataset.os26Stale), so the cart symbol opens the cart page instead");
await run("a refresh fails once: the second try is shown", ["add", ["answer", 0, null], ["answer", 0, 4]], [["open", "4 in the cart"]]);
if (drawer.dataset.os26Stale) fails.push("a drawer redrawn after all must not stay marked stale");
await run("the old theme changed the cart meanwhile: the answer on its way is dropped", ["add", "theme", ["answer", 0, 1]], []);
await run("an add after that is shown again", ["add", ["answer", 0, 3]], [["open", "3 in the cart"]]);
await run("the theme announces a change while we fill the drawer: the newer answer still gets in", ["add", "add", ["answer", 0, 1], ["answer", 0, 2]], [["open", "1 in the cart"], ["open", "2 in the cart"]], { publish: true });
await run("a popup of ours is open, the newer answer first: filled once, not opened", ["add", "add", ["answer", 1, 2], ["answer", 0, 1]], [["quiet", "2 in the cart"]], { popup: true });

/* After an add the drawer opens with "Added to your cart" (its renderContents is wrapped to say so). */
marks.length = 0; shows.length = 0; waiting.length = 0; publishWhileDrawing = false;
onAdded({ detail: { variantId: 1 } }); await settle(); waiting.shift()(cartWith(1)); await settle();
if (marks.at(-1) !== true) { console.error(`src/shopify/oldtheme.js: after an add the cart drawer must open with "Added to your cart" (marks ${JSON.stringify(marks)}). drawerExtras wraps the drawer's renderContents to set the class os26-added; keep that wrapper.`); process.exit(1); }
/* "Add" in the drawer's list goes through cart.js's add (an add whose answer is lost is looked up before it is sent
   again), never a request of its own; a result that is not known frees the button. */
const button = { dataset: { os26Pair: "42", os26Handle: "lightburn-software-pro-license-key" }, isConnected: true, attrs: {},
  getAttribute(n) { return this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; }, removeAttribute(n) { delete this.attrs[n]; } };
await onDrawerClick({ target: { closest: (sel) => (sel === "[data-os26-pair]" ? button : null) } });
await settle();
if (JSON.stringify(adds) !== JSON.stringify([["lightburn-software-pro-license-key", 42, 1]])) fails.push(`the drawer's Add must call cart.js's add(handle, id, 1); it called ${JSON.stringify(adds)}`);
if (button.attrs["aria-busy"]) fails.push("after an add whose result is not known, the Add button must be free again");

/* Check out is held while a drawer Add runs, and until the drawer shows the cart with the item. */
const tryCheckout = () => { let stopped = false; onHold({ type: "click", target: { id: "", closest: (sel) => (sel.includes('[name="checkout"]') ? {} : null) }, preventDefault() { stopped = true; }, stopPropagation() {} }); return stopped; };
let finish; nextAdd = new Promise((r) => { finish = r; });
waiting.length = 0; shows.length = 0;
const pressed = onDrawerClick({ target: { closest: (sel) => (sel === "[data-os26-pair]" ? button : null) } });
await settle();
if (!tryCheckout() || !drawer.classList.held) fails.push("while a drawer Add waits for the store, Check out must be held (class os26-adding, clicks stopped)");
cartIs(5, ["a", 5]); drawnCart = written();
onAdded({ detail: { variantId: 42 } }); finish(true); await settle(); // the add landed; its redraw is on its way
if (!tryCheckout()) fails.push("after the add landed, Check out must stay held until the drawer shows the new cart");
waiting.shift()(cartWith(5)); await pressed; await settle();
if (tryCheckout() || drawer.classList.held) fails.push("once the drawer shows the new cart, Check out must be free again");
nextAdd = null;

/* A quantity change of the theme crossed the add: the drawer's total is not the store's. The drawer is filled again
   before Check out is released. */
button.attrs = {}; drawnCart = "a:1|10000"; cartIs(30000, ["a", 1], ["b", 2]); waiting.length = 0; shows.length = 0;
const quietly = [];
const was = Object.getOwnPropertyDescriptor(inner, "innerHTML");
Object.defineProperty(inner, "innerHTML", { set(v) { quietly.push(v); drawnCart = written(); }, configurable: true });
let finish2; nextAdd = new Promise((r) => { finish2 = r; });
const pressed2 = onDrawerClick({ target: { closest: (sel) => (sel === "[data-os26-pair]" ? button : null) } });
await settle(); onAdded({ detail: { variantId: 42 } }); finish2(true); await settle(); // as cart.js does: "added" is told before add() returns
waiting.shift()(cartWith(6)); await settle(); await settle();
if (!tryCheckout()) fails.push("while the drawer's total differs from the store's cart, Check out must stay held");
waiting.shift()?.(cartWith(7)); await pressed2; await settle();
if (!quietly.includes("7 in the cart")) fails.push("when the drawer's total differs from the store's cart after a drawer Add, the drawer must be filled again with the cart as it is now");
if (tryCheckout()) fails.push("once the drawer's total matches the store's cart, Check out must be free again");
Object.defineProperty(inner, "innerHTML", was); drawnCart = null; nextAdd = null;
/* Back from another tab: whatever changed there (a price, only the version of an item, all of it), and whenever nobody can tell,
   the drawer is filled again, and Check out waits for it. Still not known: the cart page takes over (stale). */
for (const [name, was2, cart, answers, want] of [
  ["another quantity", "a:1|10000", [20000, ["a", 2]], [8], { filled: true, stale: false }],
  ["another version at the same price", "lens2:1|4900", [4900, ["lens25:1", 1]], [8], { filled: true, stale: false }],
  ["the same item with another note", "a:x:1|4900", [4900, ["a:y", 1]], [8], { filled: true, stale: false }],
  ["filled from empty", "|0", [4900, ["a", 1]], [8], { filled: true, stale: false }],
  ["emptied there", "a:1|4900", [0], [8], { filled: true, stale: false }],
  ["nothing changed", "a:1|4900", [4900, ["a", 1]], [], { filled: false, stale: false }],
  ["the cart cannot be read", "a:1|4900", null, [8], { filled: true, stale: true }],
  ["the drawer cannot be filled", "a:1|4900", [9800, ["a", 2]], [null], { filled: false, stale: true }],
]) {
  cases += 1; drawnCart = was2; waiting.length = 0; quietly.length = 0; delete drawer.dataset.os26Stale;
  if (cart) cartIs(...cart); else storeCart = null;
  Object.defineProperty(inner, "innerHTML", { set(v) { quietly.push(v); drawnCart = storeCart ? written() : "?"; }, configurable: true });
  const back = onBack?.();
  if (!onBack || !tryCheckout()) fails.push(`back from another tab (${name}): Check out must wait until the drawer was compared with the store's cart`);
  await settle(); await settle();
  for (const n of answers) { waiting.shift()?.(n === null ? { ok: false, json: async () => ({}) } : cartWith(n)); await settle(); }
  await back; await settle();
  if (!!quietly.length !== want.filled) fails.push(`back from another tab (${name}): the drawer ${want.filled ? "must" : "need not"} be filled again`);
  if ((drawer.dataset.os26Stale === "1") !== want.stale) fails.push(`back from another tab (${name}): ${want.stale ? "nobody knows what the cart holds: the cart page must take over" : "the drawer shows the cart and must not be marked stale"}`);
  if (tryCheckout()) fails.push(`back from another tab (${name}): Check out must be free at the end`);
}
/* One of several options is in and the next one failed: the drawer takes in the first one, without opening. */
cases += 1; delete drawer.dataset.os26Stale; waiting.length = 0; quietly.length = 0; shows.length = 0;
onBehind?.(); await settle(); waiting.shift()?.(cartWith(9)); await settle();
if (!quietly.includes("9 in the cart") || shows.some(([k]) => k === "open")) fails.push('after "os26:cart-behind" the drawer must be filled quietly');
/* An older refill that answers after a newer one changes nothing. */
cases += 1; waiting.length = 0; quietly.length = 0;
onBehind?.(); await settle(); onBehind?.(); await settle(); waiting[1]?.(cartWith(11)); await settle(); waiting[0]?.(cartWith(10)); await settle();
if (quietly.join() !== "11 in the cart") fails.push(`two refills, the newer answer first: the drawer was given ${JSON.stringify(quietly)}, expected only the newer one`);
/* The drawer opened from the header while adds are on their way (gpt-review 12-23, blocked): one of two in, the other still going,
   and Check out was free. Held from the first to the last, and until the drawer shows them all. */
{
  cases += 1; waiting.length = 0; quietly.length = 0; delete drawer.dataset.os26Stale; drawnCart = "|0"; cartIs(3, ["a", 1], ["b", 1]);
  const turn = async () => { for (let i = 0; i < 5; i += 1) await settle(); };
  let one, two; const ones = new Promise((f) => { one = f; }), twos = new Promise((f) => { two = f; });
  onAdding?.({ detail: { done: ones, more: true } }); await turn();
  if (!tryCheckout()) fails.push("the first of two is on its way: Check out must be held");
  onBehind?.(); one(true); onAdding?.({ detail: { done: twos, more: false } }); waiting.shift()?.(cartWith(1)); await turn();
  if (!tryCheckout()) fails.push("one of two is in, the other on its way: Check out must stay held");
  onAdded({ detail: { variantId: 2 } }); two(true); await turn();
  if (!tryCheckout()) fails.push("both are in, the drawer not drawn yet: Check out must stay held");
  drawnCart = written(); waiting.shift()?.(cartWith(2)); await turn();
  if (tryCheckout() || drawer.classList.held) fails.push("both are in and shown: Check out must be free again");
  cases += 1; onAdding?.({ detail: { done: Promise.reject(new Error("x")), more: true } }); await turn();
  if (tryCheckout()) fails.push("an add that broke off must not hold Check out for ever");
  cases += 1; waiting.length = 0; onBehind?.(); await turn();
  if (!tryCheckout()) fails.push('after "os26:cart-behind" Check out must wait until the drawer shows it'); waiting.shift()?.(cartWith(2)); await turn();
  if (tryCheckout()) fails.push('after "os26:cart-behind" and the redraw Check out must be free');
}
/* The order note (gpt-review 12-23, blocked): changed in another tab only the note differs; what is being written here is never lost. */
{
  const write = (text) => { box.value = text; onInput?.({ target: box, stopPropagation() {} }); }, field = (value) => ({ name: "note", value, focus() {}, setSelectionRange() {} });
  Object.defineProperty(inner, "innerHTML", { set(v) { quietly.push(v); drawnCart = written(); box = field(storeCart.note || ""); }, configurable: true });
  const back = async (n) => { waiting.length = 0; quietly.length = 0; const b = onBack(); for (let i = 0; i < 6; i += 1) { await settle(); waiting.shift()?.(cartWith(n)); } await b; };
  const same = () => { cartIs(4900, ["a", 1]); drawnCart = written(); delete drawer.dataset.os26Stale; };
  cases += 1; same(); storeCart.note = "ring the bell"; box = field(""); await back(8);
  if (box.value !== "ring the bell" || drawer.dataset.os26Stale) fails.push(`back from another tab where only the order note changed: the field says "${box.value}"`);
  cases += 1; same(); storeCart.note = "a\nb"; box = field("a\r\nb"); await back(8); if (quietly.length) fails.push("the same note with other line ends is no change");
  cases += 1; same(); storeCart.note = ""; box = field(""); write("mine"); await back(8);
  if (box.value !== "mine" || saved.at(-1) !== "mine") fails.push("a note just written is saved before the drawer is compared, and stays");
  cases += 1; same(); storeCart.note = "mine"; box = field("mine"); noteFails = true; write("mine, longer"); drawnCart = "a:9|1"; await back(8);
  if (box.value !== "mine, longer") fails.push("a note that could not be saved must stay in the field when the drawer is drawn anew"); if (drawer.dataset.os26Stale) fails.push("a note that could not be saved is no reason to leave for the cart page");
  noteFails = false; box = null;
}
Object.defineProperty(inner, "innerHTML", was); drawnCart = null;
if (fails.length) { console.error(`src/shopify/oldtheme.js: the old cart drawer must end up showing the newest cart.\n  ${fails.join("\n  ")}\nEvery refresh asked of the store carries a number (bridgeOldTheme: asked / shown). Put an answer in the drawer only when its number is higher than the one the drawer shows, and count a change made by the old theme itself ("cart-update") as newer than every answer still on its way.`); process.exit(1); }
console.log(`old cart drawer: the newest cart wins in all ${cases} cases`);
