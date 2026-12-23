/* What somebody does before the page script is there is not lost (src/shopify/early.js and its other half in entry.jsx, cart.js, cartux.js,
   pdp.js). Found by gpt-review on 12-23. Run by npm run theme. */
import { readFileSync } from "node:fs";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
const code = readFileSync("src/shopify/early.js", "utf8"), entry = readFileSync("src/shopify/entry.jsx", "utf8");
const page = (on = false) => {
  const d = {}, w = {}, timers = [], boxes = [], gone = [];
  const win = { addEventListener: (t, f) => { w[t] = f; }, location: { assign: (u) => gone.push(u) } };
  const doc = { documentElement: { classList: { contains: () => on } }, addEventListener: (t, f) => { d[t] = f; }, querySelectorAll: (q) => boxes.filter((b) => q === `input[name="${b.name}"]`) };
  new Function("window", "document", "setTimeout", code)(win, doc, (f, ms) => timers.push([f, ms]));
  return { d, w, win, timers, boxes, gone };
};
const link = (handle) => { const a = { href: `/products/${handle}`, isConnected: true, busy: "", getAttribute: () => handle, setAttribute: (k, v) => { a.busy = `${k}=${v}`; }, querySelector: () => null }; a.closest = () => a; return a; };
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
  p.boxes[0].checked = true; p.d.change({ target: p.boxes[0] }); need(p.boxes[0].checked && !p.boxes[1].checked, "early.js: of the sizes, the last one ticked counts.");
  const q = page(); for (const v of ["a", "b"]) q.boxes.push({ name: "os26-price", value: v, checked: true }); q.d.change({ target: q.boxes[0] }); need(q.boxes[1].checked, "early.js: prices take several answers.");
}
{
  const p = page(); p.w["onelaser:finder-open"]({ type: "onelaser:finder-open" }); need(p.win.__os26Ask?.kind === "finder", "early.js: a popup asked for early must be kept for the page script.");
  const q = page(true); q.w["onelaser:popup"]({ type: "onelaser:popup", detail: { kind: "book" } }); need(!q.win.__os26Ask, "early.js: once the page script works, it opens popups itself.");
}
need(/<script>[^\n]*__os26Want/.test(readFileSync("shopify-theme/snippets/os26-script.liquid", "utf8")), "snippets/os26-script.liquid must hold early.js in the page itself.");
need(/earlyAdd\(\);/.test(entry) && /data-os26-adds=\{product\.handle\}/.test(readFileSync("src/components/ui.jsx", "utf8")), "entry.jsx must do the add that was tapped early (earlyAdd, data-os26-adds on AddButton).");
need(/window\.__os26Ask/.test(entry), "entry.jsx (Popups) must open the popup that was asked for early.");
need(/export function run\(parts, key\) \{\s*syncCart\(\);/.test(entry), "entry.jsx: the cart is read once when the script starts: something added before that left the count in the menu at 0.");
need(/pageLater\(parts\.page\)\.then\(takeOver\)/.test(entry), "entry.jsx: a page whose code failed must come to life when the signal is back (pageLater), or Send on the contact page stays off.");
const ux = readFileSync("src/shopify/cartux.js", "utf8"), fin = ux.slice(ux.indexOf("export function payOverTime"));
need(/contains\("os26-on"\)\) return;\s*e\.preventDefault\(\)/.test(fin), "cartux.js: until somebody listens for the financing popup, the line must stay a link.");
const pdp = readFileSync("src/shopify/pdp.js", "utf8");
need((pdp.match(/toOwners\(\)/g) || []).length >= 2 && /const ours = [^\n]*list = \[/.test(pdp), "pdp.js: \"See all owner reviews\" must lead to the review app's list while our own block is not there (toOwners).");
if (bad.length) { console.error(`early taps: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("early taps: what is tapped before the page script is there still happens");
