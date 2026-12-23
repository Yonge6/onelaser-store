/* Every popup looks alike (the user, 12-21: "所有弹窗的关闭统一下", "弹窗的圆角 样式 都统一"). Run by npm run theme.
   Fix: give a new popup's box and close button the shared look: add their classes to the lists at the end of
   src/styles.css (and here), or for a popup of the theme or an app on machine pages to the last part of src/shopify/pdp.css. */
import { readFileSync, readdirSync } from "node:fs";

const BOXES = ["tdlg", "tp-dialog", "ic-ask", "ic-offer", "qx", "lead-box"]; // cards over the page
const WHOLE = ["cd", "cm-sheet", "addbtn-sheet", "ai-panel", "is-modal", "lead"]; // side panel, whole page, chat, video, a card's veil
const CLOSES = ["tdlg-x", "tp-close", "cm-sheet-x", "ff-x", "ic-terms-x", "qx-x", "cd-x", "addbtn-close", "lead-x", "lb-x"];
const BARS = ["promo-bar-close", "icon-btn", "icon-btn only-mobile", "ai-icon"]; // the promo bar, the header's menus, the chat: no popups
const fails = [];
const css = readFileSync("src/styles.css", "utf8"), pdp = readFileSync("src/shopify/pdp.css", "utf8");
/* The added-to-cart message sits in the middle: without its own width it was squeezed to half the screen, one word a line (12-21) */
const toast = /\.os26-toast \{([^}]*)\}/.exec(readFileSync("src/shopify/shop.css", "utf8"))?.[1] || "";
if (!/[; ]width: max-content;/.test(toast) || !/max-width: min\(/.test(toast)) fails.push("src/shopify/shop.css .os26-toast: give it width: max-content and a max-width of min(…vw, …px), or the message breaks into a narrow column");
const shared = css.slice(css.indexOf("/* Every popup alike"));
for (const dir of ["src/components", "src/pages"]) for (const f of readdirSync(dir).filter((n) => n.endsWith(".jsx"))) {
  const code = readFileSync(`${dir}/${f}`, "utf8");
  for (const [tag] of code.matchAll(/<[a-z]+ [^\n]*?role="dialog"/g)) {
    const cls = /className=(?:"|\{`)([a-z-]+)/.exec(tag)?.[1];
    if (![...BOXES, ...WHOLE].includes(cls)) fails.push(`${f}: the popup "${cls}" is not in the shared look`);
  }
  for (const m of code.matchAll(/<button type="button"(?: className="([^"]*)")? aria-label=\{t\("Close[^\n]*/g)) {
    if (m[1] && ![...CLOSES, ...BARS].includes(m[1])) fails.push(`${f}: the close button "${m[1]}" has a look of its own`);
    if (/>×</.test(m[0])) fails.push(`${f}: a close button draws a letter "×"; use <Icon name="close" size={18} />`);
  }
}
for (const c of BOXES) if (!new RegExp(`\\.${c}[^{}]*\\{ border-radius: 24px;`).test(shared)) fails.push(`styles.css: .${c} is missing from the shared corners`);
for (const c of [...CLOSES, "is-modal > button"]) if (!new RegExp(`\\.${c}[^{}]*\\{ display: grid;[^}]*width: 40px; height: 40px;[^}]*border-radius: 50%`).test(shared)) fails.push(`styles.css: .${c} is missing from the shared close button`);
for (const [what, re] of [["feature popup", /dialog\.os26-sheet \{[^}]*border-radius: 24px/], ["ways to pay", /dialog\.ol-options__dialog \{[^}]*border-radius: 24px/], ["add-ons' product", /\.lb-prod-prev-cont \{[^}]*border-radius: 24px/], ["back in stock", /#spb__bis-modal \{ border-radius: 24px/], ["close buttons of the theme", /:is\(\.ol-options__close, \.modal-close\) \{[^}]*width: 40px/], ["the app's close button", /\.lb-prod-prev-close-icon \{[^}]*width: 40px/]]) if (!re.test(pdp)) fails.push(`pdp.css: ${what} lost the shared look`);
// the drawer's pay-over-time line always opens something: Affirm's popup up to $20,000, ours above
const drawer = readFileSync("theme-patches/cart-drawer.liquid", "utf8");
if (!/cart\.total_price > 2000000[\s\S]*data-os26-fin[\s\S]*os26-cd-fin-go/.test(drawer) || !/addEventListener\("click", payOverTime\)/.test(readFileSync("src/shopify/cartux.js", "utf8"))) fails.push("the cart drawer's Affirm line must open the ways-to-pay popup above $20,000, where Affirm has none");
if (!/:is\(#os26-header,#os26-layer\) \.tdlg-scrim\{z-index:1000000001\}/.test(readFileSync("scripts/cart-drawer-snippets.mjs", "utf8"))) fails.push("a popup opened from the cart drawer must lie over the drawer (cart-drawer-snippets.mjs)");
// the coupon popup of the mail app: our look on every page, whichever layout draws it, and its tab never over an open panel
const kl = readFileSync("shopify-theme/snippets/os26-klaviyo.liquid", "utf8");
for (const f of ["layout/os26.liquid", "snippets/os26-chrome.liquid"]) if (!readFileSync(`shopify-theme/${f}`, "utf8").includes("{% render 'os26-klaviyo' %}")) fails.push(`${f} must render os26-klaviyo: without it the coupon popup keeps the mail app's look there, and its tab lies over the chat and the cart`);
for (const [what, s] of [["24px corners", "border-radius:24px!important"], ["the popups' shadow", "0 32px 96px -24px rgba(0,0,0,.45)"], ["the popups' veil", "rgba(17,17,20,.5)!important"], ["the sheet's corners on phones", "20px 20px 0 0"], ["the tab waiting for the chat, the popups, the cart and the feature sheet", 'html:has(.ai-panel,#os26-layer [aria-modal="true"],.cd,.os26-sheet[open])']]) if (!kl.includes(s)) fails.push(`os26-klaviyo.liquid lacks ${what}`);
/* Nothing lies over "Check out" (the user, 12-23: "手机上的结账 有 bug"): neither the coupon popup nor, in a draft, Shopify's preview bar. */
if (!/html:has\(cart-drawer\.active\) \[role="dialog"\]:has\(>div>\[data-testid="POPUP"\]\)\{display:none!important\}/.test(kl) || !/template\.name == 'cart' %\}\s*\[role="dialog"\]:has\(>div>\[data-testid="POPUP"\]\)\{display:none!important\}/.test(kl)) fails.push("snippets/os26-klaviyo.liquid: the coupon popup must stay away from the open side cart and from the cart page: it covers \"Check out\"");
if (!/html:has\(cart-drawer\.active\) :is\(\[class\*="kl-teaser"\][^{]*\{visibility:hidden!important\}/.test(kl) || !/template\.name == 'cart' %\}[\s\S]*?:is\(\[class\*="kl-teaser"\][^{]*\{display:none!important\}[\s\S]*?\{%- endif/.test(kl)) fails.push("snippets/os26-klaviyo.liquid: where the coupon popup is kept away its tab goes too, or a tap on it does nothing");
for (const [f, re] of [["src/shopify/cartux.js", /new IntersectionObserver\([^\n]*seen = [^\n]*previewBar\(\)/], ["src/shopify/refurb.js", /strip\.hidden = e\.isIntersecting; \}, \{ rootMargin: [^\n]*previewBar\(\)/], ["src/pages/Supply.jsx", /setOn\(r\.bottom < menu \+ \d+ \|\| r\.top > window\.innerHeight - 20 - previewBar\(\)\)/], ["src/shopify/pdp.js", /window\.innerHeight - 20 - under/]]) if (!re.test(readFileSync(f, "utf8"))) fails.push(`${f}: a button under the preview's own bar counts as out of view (previewBar(), src/shopify/preview.js), or neither it nor our bar can be pressed`);
const lift = readFileSync("shopify-theme/snippets/os26-preview-bar.liquid", "utf8");
for (const f of ["layout/os26.liquid", "snippets/os26-chrome.liquid"]) if (!readFileSync(`shopify-theme/${f}`, "utf8").includes("{% render 'os26-preview-bar' %}")) fails.push(`${f} must render os26-preview-bar: in a draft Shopify's bar covers the checkout and buy bars`);
if (!/@media \(max-width: 860px\) \{ html:has\(#PBarNextFrameWrapper\) \.il-filter\{height:calc\(100% - 68px/.test(lift)) fails.push("snippets/os26-preview-bar.liquid: the phone's open filter ends above the bar, or its last button cannot be pressed");
if (!/if theme\.role != 'main'/.test(lift) || !/drawer__inner\{height:calc\(100% - 68px/.test(lift)) fails.push("snippets/os26-preview-bar.liquid: only for a theme that is not live, and the side cart ends above the bar");
for (const f of ["src/styles.css", "src/shopify/cart.css", "src/shopify/pdp.css", "src/shopify/refurb.css"]) for (const [, sel] of readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[{}])\s*(\.[\w-]*bar)\s*\{(?=[^}]*position: fixed)(?=[^}]*(?:bottom: 0|inset: auto 0 0))/g)) if (!lift.includes(sel)) fails.push(`${f}: ${sel} is pinned to the bottom of the screen: add it to snippets/os26-preview-bar.liquid, or in a draft Shopify's bar covers it`);
// phones (12-23, every button on a phone tapped): the open filter covers the whole screen, the empty cart's close button stands in the corner, the assistant's name fits
if (!/\.il-filter \{ display: none; position: fixed; inset: 0;[^}]*align-self: stretch;[^}]*height: 100%/.test(css)) fails.push("styles.css: the phone's .il-filter needs align-self: stretch and height: 100% (the desktop's flex-start leaves the page visible below it)");
if (!/\.cart-drawer__warnings \.drawer__close\{top:\d+px\}/.test(readFileSync("scripts/cart-drawer-snippets.mjs", "utf8"))) fails.push("scripts/cart-drawer-snippets.mjs: the empty side cart's close button needs a top of its own, or it floats next to \"Continue shopping\"");
if (!/\n\.ai-head \.ai-avatar\.sm \{ display: none; \}/.test(css)) fails.push("styles.css: the assistant's picture takes the room of its name (\"OneLaser Assist…\")");
if (fails.length) { console.error("popups:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("popups: one look, one close button");
