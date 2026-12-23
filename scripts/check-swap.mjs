/* "Show others" (the user, 12-22: "可以加一个 换一批 按钮，购物环节都可以加这个功能"): src/shopify/swap.js, run for real.
   - every offer gets its turn, none is out of reach; the drawer and the cart page draw the button when there is more;
   - on every machine's page the next ones (snippets/os26-picks.liquid) go with that machine: its filter by size, no lens on the
     150W Hydra 16, no flat acrylic on VertiGo, nothing booked, nothing sold out, never twice what the app offers;
   - what is ticked goes in the cart before the machine; when one does not go in, the machine is not sent without it.
   Run after scripts/shopify-theme.mjs. */
import { readFileSync } from "node:fs";
import { Liquid } from "liquidjs";
import { poolOf, showTurn, turnOf, withPicks } from "../src/shopify/swap.js";
import { ACCESSORIES, VERSION_FOR } from "../src/data/supplies.js";
import { COMING_SOON } from "../src/data/site.js";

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
const machines = [...products.filter((p) => p.kind === "machine").map((p) => p.handle), ...COMING_SOON].filter((h) => !h.includes("onelaser-xt"));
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
  /* Liquid answers all_products for 20 products a page; a Hydra's page asks for up to 8 machines too (theme-patches/product-list-nav.liquid) */
  if (picks.length + 2 + (size ? 8 : 0) > 20) bad.push(`os26-picks on ${h}: ${picks.length} offers are more than a page can look up`);
}
if (!read("shopify-theme/snippets/os26-pdp.liquid").includes("{%- unless product.handle contains 'onelaser-xt' -%}{%- render 'os26-picks', product: product -%}")) bad.push("os26-pdp.liquid: the machine's page must carry os26-picks (not XT's: the user leaves that page as it is)");

/* the ticked ones and the machine */
for (const answers of [[true, true], [true, false], [null, true]]) {
  let click, n = 0;
  const log = [];
  const event = (target) => ({ target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {} });
  const ticks = [11, 12].map((id) => ({ checked: true, dataset: { h: `h${id}`, id: String(id) } }));
  const root = { addEventListener: (_, f) => { click = f; }, querySelectorAll: () => ticks, dispatchEvent: (e) => log.push(e.type) };
  const b = { id: "", disabled: false, getAttribute: () => null, closest() { return b; }, click: () => { const again = event(b); click(again); log.push(again.defaultPrevented ? "machine held" : "machine"); } };
  withPicks(async (h, id) => { log.push(id); n += 1; return answers[n - 1]; }, root);
  await click(event(b));
  const went = answers.findIndex((x) => x !== true), all = went < 0;
  const want = all ? "11,12,machine" : [...[11, 12].slice(0, went + 1), "os26:add-stopped"].join();
  if (log.join() !== want) bad.push(`withPicks with answers ${answers}: ${log.join()}, expected ${want}`);
  if (ticks.map((x) => x.checked).join() !== [0, 1].map((i) => !all && i >= went).join()) bad.push(`withPicks with answers ${answers}: what went in must lose its tick, what did not must keep it`);
}
/* Every word the button brings is in the page's list, in all languages: names, versions, colors, packs. And the app's rows are known
   by the store's own words: on the Chinese page three of them came up a second time (12-22). */
{
  const { NUM, PAGES } = await import("../src/shopify/pagetext.js"), listed = (s) => { let i = 0; return s.replace(/\s+/g, " ").trim().replace(NUM, () => `{${(i += 1) - 1}}`); };
  for (const h of machines) {
    if (!PAGES[h]) continue;
    const keys = new Set(JSON.parse(read(`src/locales/pages/${PAGES[h]}/keys.json`)));
    const picks = JSON.parse(/<script[^>]*>([^]*)<\/script>/.exec(await engine.parseAndRender(picksSrc, { product: { handle: h }, all_products: shop }))[1]);
    const words = new Set(["Show others", ...picks.flatMap((p) => [p.name, p.pack, ...(p.one ? [] : p.v.map((v) => v[1]))])].filter(Boolean).map(listed));
    const none = [...words].filter((w) => !keys.has(w));
    if (none.length) bad.push(`src/locales/pages/${PAGES[h]}: not in its list, so English in every language: ${none.slice(0, 6).join("; ")}`);
  }
  const js = read("src/shopify/swap.js");
  if (!js.includes("name: storeWords(") || !js.includes("if (!rows) choose();")) bad.push("swap.js: the app's rows are read when the button is pressed (it fills them late), by handle or the store's own words, never the translated ones");
}
const ux = read("src/shopify/cartux.js");
if (!ux.includes('drawTurn(box, "page")') || !ux.includes("swaps(add)") || ux.lastIndexOf("addFeedback();") > ux.indexOf("swaps(add)")) bad.push("cartux.js: the cart page shows three of each kind (drawTurn), and swaps(add) runs after addFeedback()");
if (!ux.includes("const done = stopped ||")) bad.push('cartux.js: when a ticked item does not go in, the buttons must stop saying "Adding…"');
if (!read("shopify-theme/snippets/os26-cart-pairs.liquid").includes('os26_shown > 2 or os26_sheets > 2 %}<button type="button" class="os26-swap" data-os26-swap>')) bad.push("os26-cart-pairs.liquid: the button is missing");
for (const [f, place] of [["src/shopify/pdp.css", ".os26-pdp"], ["src/shopify/cart.css", ".os26-pairs"], ["scripts/cart-drawer-snippets.mjs", "cart-drawer"]]) if (!read(f).split("\n").some((l) => l.trim().startsWith(place) && /\.os26-swap ?\{[^}]*background: ?none/.test(l))) bad.push(`${f}: the button has no look of its own there (each page loads only its own style sheet)`);
if (bad.length) { console.error(`show others:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`show others: every offer comes up, on ${machines.length} machines' pages only what goes with the machine; ticked ones go in first`);
