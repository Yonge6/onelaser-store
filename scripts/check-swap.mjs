/* "Show others" (the user, 12-22: "可以加一个 换一批 按钮，购物环节都可以加这个功能"): src/shopify/swap.js, run for real.
   - every offer gets its turn, none is out of reach; the drawer and the cart page draw the button when there is more;
   - on every machine's page the next ones (snippets/os26-picks.liquid) go with that machine: its filter by size, no lens on the
     150W Hydra 16, no flat acrylic on VertiGo, nothing booked, nothing sold out, never twice what the app offers;
   - what is ticked goes in the cart before the machine; when one does not go in, the machine is not sent without it.
   Run after scripts/shopify-theme.mjs. */
import { readFileSync } from "node:fs";
import { Liquid } from "liquidjs";
import { hideTwins, poolOf, showTurn, tickedOf, inView, turnOf, withPicks } from "../src/shopify/swap.js";
import { ACCESSORIES, VERSION_FOR } from "../src/data/supplies.js";
import { cartSnippets } from "./cart-drawer-snippets.mjs";
import { addOns as ADD, COMING_SOON, DRAWER_FINAL_SALE, DRAWER_FIRST, DRAWER_MACHINES, DRAWER_MATERIALS, OWN_PICKS } from "../src/data/site.js";

const bad = [], read = (f) => readFileSync(f, "utf8"), bare = (f) => read(f).replace(/\{%-? doc -?%\}[^]*?\{%-? enddoc -?%\}/, "");
for (let n = 1; n < 14; n += 1) for (const per of [2, 3]) {
  const seen = new Set();
  for (let at = 0; at < Math.ceil(n / per); at += 1) {
    const now = turnOf(n, per, at);
    if (new Set(now).size !== Math.min(n, per)) bad.push(`turnOf(${n}, ${per}, ${at}) shows ${now}`);
    now.forEach((i) => seen.add(i));
  }
  if (seen.size !== n) bad.push(`turnOf: of ${n} offers, ${per} at a time, ${n - seen.size} never come up`);
}

/* the drawer's list, with stand-ins for its elements */
{
  const li = (sheet) => {
    const c = new Set(sheet ? ["os26-cd-sheet"] : []);
    return { classList: { contains: (x) => c.has(x), toggle: (x, on) => (on ? c.add(x) : c.delete(x)) }, querySelector: () => null, shown: () => !c.has("os26-cd-more") };
  };
  const all = [...Array(6)].map(() => li(false)).concat([...Array(5)].map(() => li(true))), more = { hidden: null };
  const box = { dataset: {}, querySelectorAll: () => all, querySelector: () => more };
  const shown = () => all.map((x) => x.shown()), count = () => shown().filter(Boolean).length;
  showTurn(box, 2, 0);
  const first = shown().join();
  if (count() !== 4 || more.hidden) bad.push("showTurn: the drawer shows two add-ons and two materials, with the button");
  showTurn(box, 2, 1);
  if (shown().join() === first || count() !== 4) bad.push("showTurn: pressing the button must show four others");
  showTurn(box, 6, 0);
  if (!more.hidden) bad.push("showTurn: with everything on show the button must go");
}

const { products } = JSON.parse(read("src/data/catalog.json"));
const engine = new Liquid({ strictFilters: false });
engine.registerFilter("money", (x) => `$${x / 100}`);
engine.registerFilter("image_url", (x) => x || "");
const picksSrc = bare("shopify-theme/snippets/os26-picks.liquid");
const OUT = "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting"; // stands for a sold-out one
const stand = (p) => ({
  id: p.handle, handle: p.handle, title: p.title, url: `/products/${p.handle}`, available: p.handle !== OUT, featured_image: `https://x/${p.handle}.webp`, has_only_default_variant: p.variants.length < 2,
  variants: p.variants.map((v, i) => ({ id: i + 1, title: v.title, available: i > 0 || p.variants.length < 2, price: 100 })), // the first version of each is sold out
});
const shop = Object.fromEntries(products.filter((p) => p.kind !== "machine").map((p) => [p.handle, stand(p)]));
const full = Object.fromEntries(Object.entries(shop).map(([h, p]) => [h, { ...p, available: true, variants: p.variants.map((v) => ({ ...v, available: true })) }]));
const machines = products.filter((p) => p.kind === "machine").map((p) => p.handle).filter((h) => !h.includes("onelaser-xt"));
// a machine not for sale yet is checked once the page offers something beside it; one that is sold must offer something
for (const h of COMING_SOON) if (!machines.includes(h) && /<script/.test(await engine.parseAndRender(picksSrc, { product: { handle: h }, all_products: shop }))) machines.push(h);
for (const h of machines) {
  const html = await engine.parseAndRender(picksSrc, { product: { handle: h }, all_products: shop });
  let picks = [];
  try { picks = JSON.parse(/<script[^>]*>([^]*)<\/script>/.exec(html)[1]); } catch (e) { bad.push(`os26-picks on ${h}: no list, or one that cannot be read (${e.message})`); continue; }
  const has = (x) => picks.some((p) => p.h === x), size = Number(/hydra-(\d+)/.exec(h)?.[1] || 0);
  if (picks.length < 4) bad.push(`os26-picks on ${h}: only ${picks.length}`);
  if (has(OUT) || picks.some((p) => !p.v.length || (shop[p.h].variants.length > 1 && p.v.some((v) => v[0] === 1)))) bad.push(`os26-picks on ${h}: something sold out is offered`);
  if (picks.some((p) => ACCESSORIES[p.h]?.booked)) bad.push(`os26-picks on ${h}: a booked product is offered, it needs a time first`);
  if (size && (has("filtrabox-compact-x") !== size < 10 || has("filtrabox-expand-x-2") !== size > 9)) bad.push(`os26-picks on ${h}: Hydra 7 and 9 take the Compact X, 13 and 16 the Expand X-2 (FILTRA_FOR in supplies.js)`);
  if (size === 16 && has("2-inch-focal-lens-laser-engraver")) bad.push(`os26-picks on ${h}: the lens is rated below the 150W tube`);
  if (/vertigo/.test(h) && picks.some((p) => /acrylic|rotary|piburn/.test(p.h))) bad.push(`os26-picks on ${h}: flat acrylic or a rotary is no use on VertiGo`);
  const omni = picks.find((p) => p.h === "piburn-omni-for-onelaser"), want = VERSION_FOR["piburn-omni-for-onelaser"][/xrf/.test(h) ? "x" : "cobra"][0];
  if (omni && (omni.v.length !== 1 || omni.v[0][1] !== want)) bad.push(`os26-picks on ${h}: PiBurn OMNI must be offered as "${want}" only`);
  const pool = poolOf(picks, [{ name: picks[0].title.toUpperCase() }, { handle: picks[2].h }, { img: `${picks[1].img.replace(".webp", "_200x200.webp")}?v=1` }]);
  if (pool.length !== picks.length - 3 || pool.includes(picks[2]) || pool.includes(picks[0]) || pool.includes(picks[1])) bad.push(`os26-picks on ${h}: what the app already offers is offered twice (poolOf)`);
  /* Liquid answers all_products for 20 products a page; a Hydra's page asks for up to 7 machines too: the bar takes its own from the page (theme-patches/product-list-nav.liquid) */
  if (picks.length + 3 + (size ? 7 : 0) > 20) bad.push(`os26-picks on ${h}: ${picks.length} offers are more than a page can look up`);
}
/* a machine the app has no list for (the user, 12-24: "随手买 你添加一些"): our list in its order, marked so that the page draws it itself */
for (const h of machines) {
  const html = await engine.parseAndRender(picksSrc, { product: { handle: h }, all_products: shop }), own = / data-own>/.test(html), want = OWN_PICKS[h];
  if (own !== !!want) bad.push(`os26-picks on ${h}: data-own must stand there only for a machine of OWN_PICKS (src/data/site.js)`);
  if (want && JSON.parse(/<script[^>]*>([^]*)<\/script>/.exec(html)[1]).map((p) => p.h).join() !== want.join()) bad.push(`os26-picks on ${h}: not the list of OWN_PICKS`);
}
for (const [h, list] of Object.entries(OWN_PICKS)) for (const x of list) if (!shop[x] || ACCESSORIES[x]?.booked) bad.push(`OWN_PICKS of ${h}: "${x}" is no product of the shop, or one that is booked`);
if (!/dataset\.own === undefined \? null : ownAddons\(picks\)/.test(read("src/shopify/swap.js")) || !/if \(box\) \{ const kept = tickedOf\(own\); own\?\.remove\(\); swapAddons\(box, picks, kept\); \}/.test(read("src/shopify/swap.js")) || !/list\.append\(\.\.\.kept\);[^]*rows = \[\.\.\.kept, \.\.\.more\];/.test(read("src/shopify/swap.js"))) bad.push("swap.js: our own list is drawn for data-own, and goes when the app draws one, which takes over the rows that are ticked");
{ // it has the button too, as beside the app's rows (the user, 12-24: "缺 换一批"): three at a time, every offer has its turn, a ticked one stays
  for (const [h, list] of Object.entries(OWN_PICKS)) {
    if (list.length < 4) bad.push(`OWN_PICKS of ${h}: ${list.length} offers, nothing to show others of`);
    const turns = Math.ceil(list.length / 3), seen = new Set();
    for (let at = 0; at < turns; at += 1) { const on = inView(list.length, at); if (on.filter(Boolean).length !== 3) bad.push(`swap.js inView: ${on.filter(Boolean).length} of ${list.length} at turn ${at}, not three`); on.forEach((x, i) => x && seen.add(i)); }
    if (seen.size !== list.length) bad.push(`swap.js inView: only ${seen.size} of the ${list.length} offers of ${h} ever show`);
    if (!inView(list.length, 1, (i) => i === 0)[0]) bad.push("swap.js inView: a ticked offer must stay in sight");
  }
  const own = /function ownAddons\(picks\) \{[^]*?\n\}/.exec(read("src/shopify/swap.js"))?.[0] || "";
  if (!/if \(rows\.length > PER_PAGE\) \{\s*const btn = swapButton\(\);[^]*box\.append\(btn\);/.test(own)) bad.push('swap.js ownAddons: our own list needs the button "Show others" too');
}
{ // what is ticked in our own list is not lost when the app's list comes (gpt-review 12-24, blocked)
  const row = (checked) => ({ checked, querySelector: () => ({ checked }) }), all = [row(true), row(false), row(true)];
  if (tickedOf(null).length || tickedOf({ querySelectorAll: () => all }).length !== 2 || tickedOf({ querySelectorAll: () => all }).some((r, i) => r !== all[i * 2])) bad.push("swap.js tickedOf: the ticked rows of our own list, all of them and only them");
}
{ // and the app's row of the same product stays away, also when the app fills it late, and comes back when it becomes another (gpt-review 12-24, blocked)
  const li = (x, checked = false) => { const c = new Set(), t = { checked, click() { t.checked = !t.checked; } }; return { x, t, querySelector: () => t, classList: { contains: (k) => c.has(k), toggle: (k, on) => (on ? c.add(k) : c.delete(k)) }, off: () => c.has("os26-off") }; };
  const kept = [{ h: "lightburn", title: "LightBurn Pro", img: "https://x/lb.webp" }], rows = [li({ handle: "lightburn" }, true), li({ name: "lightburn pro" }), li({ img: "https://y/lb_200x200.webp?v=1" }), li({ handle: "other", name: "Other", img: "https://x/o.webp" }, true), li({})];
  const seen = () => { hideTwins(rows, kept, (r) => r.x); return rows.map((r) => `${r.off() ? "-" : "+"}${r.t.checked ? "x" : ""}`).join(" "); };
  if (seen() !== "- - - +x +") bad.push(`swap.js hideTwins: ${seen()}; the app's rows of what is ticked in ours must go, with their tick, and no other`);
  rows[4].x = { handle: "lightburn" }; rows[1].x = { handle: "lens" };
  if (seen() !== "- + - +x -") bad.push(`swap.js hideTwins, rows filled late: ${seen()}`);
  if (!/new MutationObserver\(once\)\.observe\(box/.test(read("src/shopify/swap.js")) || !/hideTwins\(all\(\), mine\)/.test(read("src/shopify/swap.js"))) bad.push("swap.js swapAddons: hideTwins must run when the app's list is there and after each of its changes");
}
{ // once such a machine is in the catalog, in whatever family, its list stays its own on the page and in the cart (gpt-review 12-24, blocked: five sheets came with the Cobra Galvo)
  const drawer = { addOns: ADD, first: DRAWER_FIRST, machines: DRAWER_MACHINES, returns: "", process: "", finalSale: DRAWER_FINAL_SALE, materials: DRAWER_MATERIALS, own: OWN_PICKS };
  for (const [h, want] of Object.entries(OWN_PICKS)) for (const family of Object.keys(ADD)) {
    const snips = cartSnippets(drawer, [...products.filter((p) => p.kind === "machine"), { handle: h, family }]);
    for (const [name, body] of Object.entries(snips)) for (const m of body.matchAll(/^ *when (.*)$/gm)) if (m[1].includes(`'${h}'`) && m[1] !== `'${h}'`) bad.push(`${name}: ${h} in family "${family}" gets that family's add-ons on top of its own (own in scripts/cart-drawer-snippets.mjs)`);
    const src = Object.values(snips).find((b) => b.includes('id="os26-picks"')).replace(/\{%-? doc -?%\}[^]*?\{%-? enddoc -?%\}/, "");
    const got = JSON.parse(/<script[^>]*>([^]*)<\/script>/.exec(await engine.parseAndRender(src, { product: { handle: h }, all_products: full }))[1]).map((p) => p.h);
    if (got.join() !== want.join()) bad.push(`os26-picks on ${h} in family "${family}": ${got}`);
  }
}
if (!read("shopify-theme/snippets/os26-pdp.liquid").includes("{%- unless product.handle contains 'onelaser-xt' -%}{%- render 'os26-picks', product: product -%}")) bad.push("os26-pdp.liquid: the machine's page must carry os26-picks (not XT's: the user leaves that page as it is)");

/* the ticked ones and the machine (gpt-review 12-22: late answers, a part that went in, changes on the way, the fast buttons) */
function stand2(answer) {
  const on = {}, log = [], event = (target) => ({ target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {} });
  const ticks = [11, 12].map((id) => ({ checked: true, disabled: false, dataset: { h: `h${id}`, id: String(id), name: `n${id}` } })), theirs = { checked: false };
  let late, n = 0, said = null, held = () => false;
  const choices = [{ inert: false }, { inert: false }]; // the machine's version and quantity, the app's list
  const node = () => ({ kids: [], append(...x) { this.kids.push(...x); }, setAttribute() {}, get text() { return this.textContent ?? this.kids.map((k) => (typeof k === "string" ? k : k.text)).join(""); } });
  globalThis.document = { createElement: node };
  const list = { after: (p) => { said = p; } };
  const b = { id: "", disabled: false, offsetParent: {}, getAttribute: () => null, closest: (q) => (q.includes("payment") ? null : b), click: () => { const e = event(b); const r = on.click(e); if (!e.defaultPrevented) log.push("machine"); return r; } };
  const pay = { closest: (q) => (q.includes("payment") ? pay : null) };
  const root = { addEventListener: (t, f) => { on[t] = f; }, dispatchEvent: (e) => { if (e.type === "os26:cart-adding") { let over = false; e.detail.done.then(() => { over = true; }); held = () => !over; } else log.push(e.type); }, querySelector: (q) => (q === ".os26-picks" ? list : said && { remove: () => { said = null; } }),
    querySelectorAll: (q) => (q.includes('name="add"') ? [b] : q.includes("quantity-input") && q.includes("variant-selects") && q.includes("selleasy") ? choices : q.includes(".os26-pick") ? ticks : [...ticks, theirs]) };
  withPicks(async (h, id) => { log.push(id); n += 1; return answer(n, ticks, choices); }, { onArrival: (f) => { late = f; }, refill: () => log.push("refill") }, root);
  return { log, ticks, theirs, choices, said: () => said && said.kids.map((k) => k.text).join(" / "), press: async (x = b, isTrusted = true) => { const e = { ...event(x), isTrusted }; on.click(e); await new Promise((r) => setTimeout(r, 5)); return e; }, late: (id) => late(id), refused: () => on["os26:machine-refused"](), held: () => held(), pay };
}
const expect = (what, got, want) => { if (String(got) !== String(want)) bad.push(`withPicks, ${what}: ${got}, expected ${want}`); };
{
  /* the drawer's Check out waits for the machine, not only for what was ticked (gpt-review 12-23) */
  const heard = {}; globalThis.subscribe = (name, f) => { heard[name] = f; return () => { delete heard[name]; }; };
  let x = stand2(() => true); await x.press(); expect("ticked ones in, the machine on its way: Check out is held", x.held(), true);
  heard["cart-update"](); await new Promise((r) => setTimeout(r, 1)); expect("the machine is in: let go", [x.held(), Object.keys(heard).length], "false,0");
  x = stand2(() => true); await x.press(); x.refused(); await new Promise((r) => setTimeout(r, 1)); expect("the machine is refused: let go", x.held(), false);
  x = stand2(() => false); await x.press(); expect("a ticked one is refused: let go", x.held(), false);
  x = stand2(() => true); await x.press();
  expect("both go in", x.log, "11,12,machine"); expect("both go in, ticks", x.ticks.map((t) => t.checked), "false,false");
  x.refused(); expect("the machine is refused after them: the drawer is drawn anew", x.log.at(-1), "refill"); expect("and it says what is in", x.said(), "In your cart now: n11, n12 / Not added yet: this machine");
  x = stand2(() => true); await x.press(); await x.press(undefined, false); x.refused(); expect("the app pressed once more, then the machine is refused", x.said(), "In your cart now: n11, n12 / Not added yet: this machine");
  x = stand2((n) => n === 1); await x.press();
  expect("the second is refused", x.log, "11,12,os26:add-stopped,refill"); expect("the second is refused, ticks", x.ticks.map((t) => t.checked), "false,true");
  expect("after it, nothing stays locked", x.choices.map((t) => t.inert), "false,false"); expect("the second is refused, the line", x.said(), "In your cart now: n11 / Not added yet: n12, this machine");
  x.ticks[1].checked = false; await x.press(); expect("taken off and pressed again: the line about the press before goes", x.said(), null);
  x = stand2((n) => (n === 1 ? true : null)); await x.press(); expect("no answer for the second: not said to be missing", x.said(), "In your cart now: n11 / We couldn't confirm, please check your cart: n12 / Not added yet: this machine");
  x = stand2((n) => (n === 1 ? null : true)); await x.press();
  expect("no answer for the first", x.log, "11,os26:add-stopped"); expect("no answer, ticks", x.ticks.map((t) => t.checked), "true,true");
  expect("its late answer: the page still has something to add", x.late("11"), true); expect("its late answer takes the tick off", x.ticks.map((t) => t.checked), "false,true");
  expect("another option's late answer is not ours", x.late("99"), false);
  await x.press(); expect("pressed again, it is not sent twice", x.log, "11,os26:add-stopped,refill,12,machine");
  let locked = null;
  x = stand2((n, ticks, choices) => { if (n === 1) { locked = choices.every((t) => t.inert); ticks[1].dataset.id = "77"; } return true; }); await x.press();
  expect("while adding, version, quantity and both lists are locked", locked, true); expect("what goes in is what was ticked when the button was pressed", x.log, "11,12,machine");
  x = stand2(() => true); await x.press(x.pay); expect("Buy it now with ticked ones", x.log, "11,12,machine");
  x = stand2(() => true); x.ticks.forEach((t) => { t.checked = false; }); x.theirs.checked = true;
  expect("Buy it now with one of the app's ticked is held", (await x.press(x.pay)).defaultPrevented, true); expect("and goes by Add to cart", x.log, "machine");
  x = stand2(() => true); x.ticks.forEach((t) => { t.checked = false; });
  expect("Buy it now with nothing ticked stays the store's own", (await x.press(x.pay)).defaultPrevented, false);
}
/* Every word the button brings is in the page's list, in all languages: names, versions, colors, packs. And the app's rows are known
   by the store's own words: on the Chinese page three of them came up a second time (12-22). */
{
  const { NUM, PAGES } = await import("../src/shopify/pagetext.js"), listed = (s) => { let i = 0; return s.replace(/\s+/g, " ").trim().replace(NUM, () => `{${(i += 1) - 1}}`); };
  for (const h of machines) {
    if (!PAGES[h]) continue;
    const keys = new Set(JSON.parse(read(`src/locales/pages/${PAGES[h]}/keys.json`)));
    // nothing sold out here: a version that is back in stock has its words too (gpt-review 12-24: "Micro Pre-Filter" was not in the list)
    const picks = JSON.parse(/<script[^>]*>([^]*)<\/script>/.exec(await engine.parseAndRender(picksSrc, { product: { handle: h }, all_products: full }))[1]);
    const words = new Set(["Show others", "In your cart now:", "Not added yet:", "We couldn't confirm, please check your cart:", "this machine", ...picks.flatMap((p) => [p.name, p.pack, ...(p.one ? [] : p.v.map((v) => v[1]))])].filter(Boolean).map(listed));
    const none = [...words].filter((w) => !keys.has(w));
    if (none.length) bad.push(`src/locales/pages/${PAGES[h]}: not in its list, so English in every language: ${none.slice(0, 6).join("; ")}`);
  }
  const js = read("src/shopify/swap.js");
  if (!js.includes(".src = v[4] || p.img;") || !/\{% if v\.featured_image %\},\{\{ v\.featured_image \| image_url: width: 200 \| json \}\}/.test(read("shopify-theme/snippets/os26-picks.liquid"))) bad.push("swap.js / os26-picks.liquid: the picture must be of the color that is offered (v.featured_image)");
  if (!/\.os26-pdp \.lb-upsell-ppa-card-product \.lb-spc-cont \{ z-index: 0 !important;/.test(read("src/shopify/pdp.css"))) bad.push("pdp.css: the app gives its rows z-index 400: without z-index 0 they lie over the top menu when the page scrolls");
  if (!/a\.href = `\$\{p\.url\}[^`]*variant=\$\{v\[0\]\}`/.test(js)) bad.push("swap.js: the links of an offered product must open the version that is offered (?variant=)");
  if (!js.includes("name: storeWords(") || !js.includes("if (!rows) choose();")) bad.push("swap.js: the app's rows are read when the button is pressed (it fills them late), by handle or the store's own words, never the translated ones");
}
const ux = read("src/shopify/cartux.js");
if (!ux.includes('drawTurn(box, "page")') || !ux.includes("swaps(add, cart)") || ux.lastIndexOf("addFeedback();") > ux.indexOf("swaps(add, cart)")) bad.push("cartux.js: the cart page shows three of each kind (drawTurn), and swaps(add, cart) runs after addFeedback()");
if (!ux.includes("os26:machine-refused") || !read("src/shopify/cart.js").includes("cartUx(add, { onArrival, refill: refillDrawer })")) bad.push("cartux.js / cart.js: the list must hear of late adds (onArrival) and draw the drawer anew after a part went in (refill)");
if (!ux.includes("const done = stopped ||")) bad.push('cartux.js: when a ticked item does not go in, the buttons must stop saying "Adding…"');
if (!read("shopify-theme/snippets/os26-cart-pairs.liquid").includes('os26_shown > 2 or os26_sheets > 2 %}<button type="button" class="os26-swap" data-os26-swap>')) bad.push("os26-cart-pairs.liquid: the button is missing");
for (const [f, place] of [["src/shopify/pdp.css", ".os26-pdp"], ["src/shopify/cart.css", ".os26-pairs"], ["scripts/cart-drawer-snippets.mjs", "cart-drawer"]]) if (!read(f).split("\n").some((l) => l.trim().startsWith(place) && /\.os26-swap ?\{[^}]*background: ?none/.test(l))) bad.push(`${f}: the button has no look of its own there (each page loads only its own style sheet)`);
if (!read("src/shopify/pdp.css").includes(".selleasy-block-product-addon:not(:has(.lb-spc-details-name)) > .os26-swap { display: none; }")) bad.push("pdp.css: the button must wait for the app's list (12-22: it stood there alone while the app was loading)");
if (bad.length) { console.error(`show others:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`show others: every offer comes up, on ${machines.length} machines' pages only what goes with the machine; ticked ones go in first`);
process.exit(0); // the presses above that nobody answered still wait their 10 seconds
