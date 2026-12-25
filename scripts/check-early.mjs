/* What somebody does before the page script is there is not lost (src/shopify/early.js and its other half in entry.jsx, cart.js, cartux.js,
   pdp.js). Found by gpt-review on 12-23. Run by npm run theme. */
import { readFileSync } from "node:fs";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
const code = readFileSync("src/shopify/early.js", "utf8"), entry = readFileSync("src/shopify/entry.jsx", "utf8");
const page = (on = false) => {
  const d = {}, w = {}, timers = [], boxes = [], gone = [];
  const win = { addEventListener: (t, f) => { w[t] = f; }, location: { assign: (u) => gone.push(u) } };
  const doc = { documentElement: { classList: { contains: () => on } }, addEventListener: (t, f) => { const was = d[t]; d[t] = was ? (e) => { was(e); f(e); } : f; }, querySelectorAll: (q) => boxes.filter((b) => q === `input[name="${b.name}"]`) };
  new Function("window", "document", "setTimeout", code)(win, doc, (f, ms) => timers.push([f, ms]));
  return { d, w, win, timers, boxes, gone };
};
const link = (handle) => { const a = { href: `/products/${handle}`, isConnected: true, busy: "", getAttribute: () => handle, setAttribute: (k, v) => { a.busy = `${k}=${v}`; }, querySelector: () => null }; a.closest = (q) => (q.startsWith("a[") ? a : null); return a; };
/* a button (or a tick) in a part of the page that is only drawn, or taken over by the page script already (live) */
const inside = (live, all) => { const root = { id: "os26-page", querySelectorAll: (q) => (q === "button" ? all : all.filter((x) => x.name)) }; all.forEach((x) => { x.closest = (q) => (q === "button" ? (x.name ? null : x) : q.startsWith("#os26-") ? (live ? null : root) : null); }); return root; };
const button = (look, attrs = []) => ({ type: "button", className: look, style: {}, busy: false, hasAttribute: (k) => attrs.includes(k), getAttribute: (k) => null, setAttribute() { this.busy = true; }, removeAttribute() { this.busy = false; } });
const tap = (a, more = {}) => { const e = { target: a, button: 0, stopped: false, preventDefault: () => { e.stopped = true; }, ...more }; return e; };
{
  const p = page(), a = link("x"), e = tap(a); p.d.click(e);
  need(e.stopped && p.win.__os26Want?.handle === "x" && a.busy === "aria-busy=true", "early.js: Add to cart on a drawn card must be noted and answered at once.");
  p.d.click(tap(link("y"))); need(p.win.__os26Want.handle === "x", "early.js: one add at a time.");
  p.timers[0][0](); need(p.gone[0] === "/products/x" && !p.win.__os26Want, "early.js: when the page script does not come, the tap leads to the product's page.");
  const q = page(), b = link("x"); q.d.click(tap(b)); b.isConnected = false; q.timers[0][0](); need(!q.gone.length, "early.js: once the page script has drawn the page, nobody is sent away.");
  const r = page(), f = tap(link("x"), { metaKey: true }); r.d.click(f); need(!f.stopped, "early.js: a click for a new tab stays a link.");
}
{
  const p = page(); for (const v of ["s", "xl"]) p.boxes.push({ name: "os26-size", value: v, checked: v === "xl" });
  inside(false, p.boxes);
  p.boxes[0].checked = true; p.d.change({ target: p.boxes[0] }); need(p.boxes[0].checked && !p.boxes[1].checked, "early.js: of the sizes, the last one ticked counts.");
  const late = page(true); for (const v of ["s", "xl"]) late.boxes.push({ name: "os26-size", value: v, checked: true }); inside(false, late.boxes); late.d.change({ target: late.boxes[0] }); need(!late.boxes[1].checked, "early.js: also when the rest of the page works already (class os26-on) and only the list is still drawn.");
  const live = page(true); for (const v of ["s", "xl"]) live.boxes.push({ name: "os26-size", value: v, checked: true }); inside(true, live.boxes); live.d.change({ target: live.boxes[0] }); need(live.boxes[1].checked, "early.js: once the page script has the list, it alone decides.");
  const q = page(); for (const v of ["a", "b"]) q.boxes.push({ name: "os26-price", value: v, checked: true }); inside(false, q.boxes); q.d.change({ target: q.boxes[0] }); need(q.boxes[1].checked, "early.js: prices take several answers.");
}
{
  const p = page(), all = [button("il-open"), button("il-chip"), button("il-chip")]; inside(false, all); p.d.click({ target: all[2] });
  need(p.win.__os26Tap?.root === "os26-page" && p.win.__os26Tap.look === "il-chip" && p.win.__os26Tap.n === 1 && all[2].busy, "early.js: a button that is only drawn must be noted (which one) and look pressed.");
  p.timers[0][0](); need(!p.win.__os26Tap && !all[2].busy, "early.js: and be let go when the page script does not come.");
  const q = page(true), one = [button("x")]; inside(true, one); q.d.click({ target: one[0] }); need(!q.win.__os26Tap, "early.js: a button that works is left alone.");
  const r = page(), reset = button("", ["data-os26-reset"]), tick = { name: "os26-price", checked: true }; inside(false, [reset, tick]); r.d.click({ target: reset }); need(!tick.checked && !r.win.__os26Tap, "early.js: Reset clears the ticks at once.");
}
{
  const p = page(); p.w["onelaser:finder-open"]({ type: "onelaser:finder-open" }); need(p.win.__os26Ask?.kind === "finder", "early.js: a popup asked for early must be kept for the page script.");
  const q = page(true); q.w["onelaser:popup"]({ type: "onelaser:popup", detail: { kind: "book" } }); need(!q.win.__os26Ask, "early.js: once the page script works, it opens popups itself.");
}
{ // the laser settings: a choice with a name is kept, all of them in the order of the taps (gpt-review 12-23, blocked twice: Rubber brought Cherry Wood's numbers; 70W, then Rubber brought the 38W ones)
  const p = page(), named = ["laser|xrf|70w", "material|Rubber"].map((name) => { const b = button(""); b.getAttribute = (k) => (k === "data-os26-tap" ? name : null); return b; });
  inside(false, named); named.forEach((b) => p.d.click({ target: b }));
  need((p.win.__os26Picks || []).map((x) => x.name).join() === "laser|xrf|70w,material|Rubber" && !p.win.__os26Tap && named.every((b) => b.busy), "early.js: every choice with a name (data-os26-tap) is kept, in order, and never pressed again by its place.");
  const src = readFileSync("src/pages/Settings.jsx", "utf8"), picks = src.match(/<button [^\n]*?aria-pressed/g) || [];
  need(picks.length === 5 && picks.every((x) => /data-os26-tap=|className="lset-bar-b"/.test(x)), "Settings.jsx: every machine, laser and material button needs a data-os26-tap (those of the slim bar, which is never drawn ahead, the class lset-bar-b).");
  need(/useState\(\(\) => \{[\s\S]{0,200}tapped\(\{ \.\.\.start, \.\.\.fromSaved\(saved\(\)\) \}, window\.__os26Picks\)/.test(src), "Settings.jsx: last time's choice, then the early taps, must be in the first drawing: put in later, the old choice wins over the tap.");
  need((src.match(/className="lset-empty" ref=\{nothing\}/g) || []).length === 2, "Settings.jsx: both \"no settings\" messages (no table for the laser, none for the material) need ref={nothing}, or a pick in the slim bar leaves them out of sight.");
}
need(/<script>[^\n]*__os26Want/.test(readFileSync("shopify-theme/snippets/os26-script.liquid", "utf8")), "snippets/os26-script.liquid must hold early.js in the page itself.");
need(/earlyAdd\(\);/.test(entry) && /data-os26-adds=\{product\.handle\}/.test(readFileSync("src/components/ui.jsx", "utf8")), "entry.jsx must do the add that was tapped early (earlyAdd, data-os26-adds on AddButton).");
need(/if \(b\) b\.click\(\); else window\.location\.assign\(was\.href\);/.test(entry), "entry.jsx, earlyAdd: a product a filter has hidden meanwhile must lead to its own page, not to nothing.");
need(/dataset\.os26Live = "1";[^\n]*\n\s*flushSync/.test(entry) && /replay\(el\);\n\}/.test(entry), "entry.jsx, mount: must say that the part is live (data-os26-live) and press what was tapped before (replay).");
need(/data-os26-reset=""/.test(readFileSync("src/pages/Collection.jsx", "utf8")) && /data-os26-reset/.test(readFileSync("shopify-theme/snippets/os26-pre-list-other.liquid", "utf8")), "Collection.jsx: the drawn Reset button needs data-os26-reset (early.js).");
need(/reading = [^\n]*\n\s*document\.documentElement\.classList\.add\("os26-revs-on"\);[\s\S]{0,120}if \(reading\) revSpot\.scrollIntoView/.test(entry), "entry.jsx: somebody reading the review app's list when ours takes its place must be led to ours.");
for (const f of ["os26-pre-list-1", "os26-pre-list-2", "os26-pre-list-other"]) {
  const text = readFileSync(`shopify-theme/snippets/${f}.liquid`, "utf8");
  need(!/(?<!-%\})<label><input type="checkbox" name="os26-(price|fit|thick)"/.test(text), `${f}.liquid: a price, fit or thickness no product of the collection has must not be drawn (os26-list-opts): it would vanish with the visitor's tick.`);
}
need(/data-os26-want|os26-list-opts/.test(readFileSync("shopify-theme/sections/os26-collection.liquid", "utf8")), "sections/os26-collection.liquid must gather the options its products answer to (os26-list-opts).");
need(/@font-face[\s\S]*document\.fonts\.load/.test(readFileSync("scripts/chrome-compare.browser.js", "utf8")), "chrome-compare.browser.js must bring Poppins along (snippets/os26-fonts.liquid) and wait for it, or the sizes it compares are of another font.");
need(/window\.__os26Ask/.test(entry), "entry.jsx (Popups) must open the popup that was asked for early.");
need(/export function run\(parts, key\) \{\s*syncCart\(\);/.test(entry), "entry.jsx: the cart is read once when the script starts: something added before that left the count in the menu at 0.");
need(/pageLater\(parts\.page\)\.then\(takeOver\)/.test(entry), "entry.jsx: a page whose code failed must come to life when the signal is back (pageLater), or Send on the contact page stays off.");
const ux = readFileSync("src/shopify/cartux.js", "utf8"), fin = ux.slice(ux.indexOf("export function payOverTime"));
need(/contains\("os26-on"\)\) return;\s*e\.preventDefault\(\)/.test(fin), "cartux.js: until somebody listens for the financing popup, the line must stay a link.");
const pdp = readFileSync("src/shopify/pdp.js", "utf8");
need((pdp.match(/toOwners\(\)/g) || []).length >= 2 && /const to = document\.querySelector\("#os26-revs > \*"\) \|\| reviewList\(\);/.test(pdp), "pdp.js: \"See all owner reviews\" must lead to the review app's list while our own block is not there (toOwners).");
need(/const hasOwners = \(\) => !!\(document\.getElementById\("os26-revs"\) \|\| reviewList\(\)\);/.test(pdp) && (pdp.match(/class="os26-proof-all"/g) || []).length === 1 && /\(hasOwners\(\) \? '<button type="button" class="os26-proof-all">/.test(pdp), "pdp.js: \"See all owner reviews\" is drawn only where there are reviews to lead to (hasOwners): a page may leave them out (hide_owners).");
if (bad.length) { console.error(`early taps: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("early taps: what is tapped before the page script is there still happens");
