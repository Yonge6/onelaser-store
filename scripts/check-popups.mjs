/* Every popup looks alike (the user, 12-21: "所有弹窗的关闭统一下", "弹窗的圆角 样式 都统一"). Run by npm run theme.
   Fix: give a new popup's box and close button the shared look: add their classes to the lists at the end of
   src/styles.css (and here), or for a popup of the theme or an app on machine pages to the last part of src/shopify/pdp.css. */
import { readFileSync, readdirSync } from "node:fs";

const BOXES = ["tdlg", "tp-dialog", "ic-ask", "ic-offer", "qx", "lead-box"]; // cards over the page
const WHOLE = ["cd", "cm-sheet", "addbtn-sheet", "ai-panel", "is-modal", "lead"]; // side panel, whole page, chat, video, a card's veil
const CLOSES = ["tdlg-x", "tp-close", "cm-sheet-x", "ff-x", "ic-terms-x", "qx-x", "cd-x", "addbtn-close", "lead-x"];
const BARS = ["promo-bar-close", "icon-btn", "icon-btn only-mobile", "ai-icon"]; // the promo bar, the header's menus, the chat: no popups
const fails = [];
const css = readFileSync("src/styles.css", "utf8"), pdp = readFileSync("src/shopify/pdp.css", "utf8");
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
if (fails.length) { console.error("popups:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("popups: one look, one close button");
