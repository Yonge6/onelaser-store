import { CODE, ISO, figure, getLang, onLang, UNIT } from "../i18n.js";
import { loadPageDict } from "./lang.js";
import { HEADINGS, joinWords } from "./headwords.js";

/* A product page of the old theme in the visitor's language. The store itself is English and these pages are drawn by
   the theme and its apps, so their words are swapped in the browser, like the rest of the redesign: every piece of
   text on the page is looked up in that page's own list (src/locales/pages/<page>/<code>.json; the English pieces are
   src/locales/pages/<page>/keys.json, scripts/check-page-text.mjs makes sure every language has all of them).
   Numbers are left out of the lookup and put back afterwards ({0}, {1}…), so a price or a month count that changes
   with the option chosen still finds its sentence. Text the page or an app adds later (option change, accessory
   offers, pop-ups) is translated as it appears; switching back to English puts every original back. */
export const PAGES = {
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": "xrf-gen2",
  // the four Hydra Gen2 sizes share one list
  "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": "hydra-gen2",
  "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": "hydra-gen2",
  "hydra-13-gen-2-70w-rf-co2-dual-laser-machine": "hydra-gen2",
  "hydra-16-gen-2-70w-rf-co2-dual-laser-machine": "hydra-gen2",
  // the pages made after the Hydra Gen2 one (12-21); both XRF pages, both first Hydras and the three Cobras share a list
  "onelaser-xrf-desktop-laser-machine": "xrf-gen2",
  "vertigo-vertical-laser-engraver": "vertigo",
  "onelaser-hydra-9-laser-engraving-machine": "hydra-gen1",
  "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube": "hydra-gen1",
  "cobra-8-90w-co2-laser-engraver-cutter": "cobra",
  "cobra-10-100w-co2-laser-engraver-cutter": "cobra",
  "cobra-14-130w-co2-laser-engraver-cutter": "cobra",
  "cobra-galvo-fiber-laser-marking-machine": "cobra-galvo",
  "100-gift-card": "gift", "150-gift-card": "gift", "200-gift-card": "gift", "300-gift-card": "gift", "1000-gift-card": "gift", "rf-recharge-voucher": "gift", "sales-consultation-call": "gift",
  "/cart": "cart", // the store's cart page
  // the team's own pages (src/shopify/pages.css; the same list is in snippets/os26-chrome.liquid) share one list
  "/pages/troubleshooting": "team-pages",
  "/pages/after-sales-service": "team-pages",
  "/pages/demoroom": "team-pages",
  "/pages/community-videos": "team-pages",
  "/pages/find-demo-host": "team-pages",
  "/pages/user-manual": "team-pages",
  "/pages/machine-comparison": "team-pages",
  "/pages/trade-up": "team-pages",
  "/pages/customer-feedback": "team-pages",
  "/pages/support-and-feedback": "team-pages",
  "/pages/engineer-1-on-1-feedback": "team-pages",
  "/pages/education": "team-pages",
  "/pages/makerboost": "team-pages",
  "/pages/sample-testing": "team-pages",
  "/pages/wood-laser-engraving-cutting-ideas": "team-pages",
  "/pages/questions": "team-pages",
  "/pages/product-pricing-delivery-changes": "team-pages",
};

/** Is this page in the visitor's language? The redesign's own pages always; a page of the old layout when it has a list. */
export const spoken = () => !!document.getElementById("os26-root") || !!PAGES[oldPageKey()];

/** This page's place in PAGES: a product's handle, "/cart" or "/pages/<handle>". */
// a product that is still a draft is previewed at /products_preview: its own address stands in the canonical link
const productPath = () => (/\/products_preview\/?$/.test(window.location.pathname) && document.querySelector('link[rel="canonical"]')?.href) || window.location.pathname;
export const oldPageKey = () => decodeURIComponent((productPath().match(/\/products\/([^/?#]+)/) || [])[1] || (/^\/(cart|pages\/[^/]+)\/?$/.exec(window.location.pathname) || [""])[0].replace(/\/$/, ""));

/* Our own blocks translate themselves: read once more here, a review word by word became "cuts 和 engraves" (12-21). */
/* [data-os26-typed]: what a customer wrote (the message on a gift card), shown in the cart as they wrote it. */
const SKIP = "#os26-revs, #os26-compare, [data-os26-typed], .os26-costs, .os26-cost-items, #os26-header, #os26-footer, #os26-layer, #os26-assistant, script, style, noscript, template, textarea, option:not([value]), .develic-map, .jdgm-popup-widget-wrapper, .jdgm-review-widget";
/* A comma belongs to a number only between its digits (12,000): in "1 of 2, ships within" it is the sentence's. */
export const NUM = /(?<![A-Za-z])\$?\d+(?:,\d{3})*(?:\.\d+)?/g;
const HEADS = ".tab-item, h2, h3, h4, .tech-showcase__badge";
const ATTRS = ["placeholder"];
// text node → { orig, shown }: what the page wrote and what we put in its place
const texts = new WeakMap();
const attrs = new WeakMap(); // element → { [attr]: { orig, shown } }
let dict = null;

/** The translation of one piece of text, or null when the list does not have it. Spaces around it are kept. */
export function translate(text, words, beside = ["", ""]) {
  const core = text.replace(/\s+/g, " ").trim();
  if (!core || !words) return null;
  const nums = [];
  const key = core.replace(NUM, (m) => `{${nums.push(m) - 1}}`);
  const hit = words[key];
  if (!hit) return null;
  const lead = text.match(/^\s*/)[0];
  const trail = text.match(/\s*$/)[0];
  return own(lead + hit.replace(/\{(\d+)\}/g, (_, i) => nums[i] ?? "") + trail, ...beside);
}

/* A value the list does not have ("1,200 mm/s", "2,000 DPI"; or "1,200" with its "mm/s" in the next element) still gets the
   language's figures. A lone number without a unit is left alone: it may be a price whose $ stands in another element. */
const WITH_UNIT = new RegExp(`\\d\\s*${UNIT}`), UNIT_NEXT = new RegExp(`^\\s*${UNIT}`), PRICED = new RegExp(`(?:\\p{Sc}|\\b${CODE}|\\b${ISO}(?=\\u00a0))\\s*$`, "u"), PRICE_NEXT = new RegExp(`^\\s?(?:\\p{Sc}|${CODE}(?![A-Za-z]))`, "u");
/* The $ of a price may stand in the element before or after ("$" + "1,200 for 600 mm/s"): it is put beside the figure while the
   figures are written, so that one is left as the store wrote it and the others are not. */
const own = (text, before, after) => {
  const a = PRICED.test(before) && /^\s*\d/.test(text) ? "$" : "", b = PRICE_NEXT.test(after) && /\d\s?$/.test(text) ? "$" : "";
  return figure(a + text + b).slice(a.length, b ? -1 : undefined);
};
export const spec = (text, before = "", after = "") => (WITH_UNIT.test(text) || (/^[\s\d.,–-]+$/.test(text) && UNIT_NEXT.test(after) && !PRICED.test(before)) ? own(text, before, after) : text);
/** What stands right before and right after a piece of text, inside the element around its own. */
const beside = (node) => {
  const box = node.parentElement.parentElement || node.parentElement, r = document.createRange();
  r.selectNodeContents(box); r.setEndBefore(node); const before = r.toString();
  r.selectNodeContents(box); r.setStartAfter(node);
  return [before, r.toString()];
};

/** Is this text looked after here? */
export const isSwapped = (node) => texts.has(node);
/** What the store wrote in this element, whatever language it is shown in. */
export const storeWords = (el) => [...(el?.childNodes || [])].map((n) => (n.nodeType === 3 ? texts.get(n)?.orig ?? n.nodeValue : storeWords(n))).join("");
function swapText(node) {
  if (!node.parentElement || node.parentElement.closest(SKIP)) return;
  const was = texts.get(node);
  const orig = was && node.nodeValue === was.shown ? was.orig : node.nodeValue; // the page may have written new text since
  const near = /\d,\d{3}/.test(orig) ? beside(node) : undefined;
  let next = (dict && translate(orig, dict, near)) || (near ? spec(orig, ...near) : orig);
  if (dict && getLang() === "zh" && node.parentElement.closest(HEADINGS)) next = joinWords(next); // headings keep their words whole
  texts.set(node, { orig, shown: next });
  // a heading keeps its English words, so a card that opens at "Supercharged GT5" still finds it (src/shopify/pdp.js)
  const el = node.parentElement;
  if (next !== orig && !el.dataset.os26En && el.matches(HEADS)) el.dataset.os26En = orig.replace(/\s+/g, " ").trim();
  if (node.nodeValue !== next) node.nodeValue = next;
}
function swapAttrs(el) {
  if (el.closest(SKIP)) return;
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const all = attrs.get(el) || {};
    const was = all[a];
    const cur = el.getAttribute(a);
    const orig = was && cur === was.shown ? was.orig : cur;
    const next = (dict && translate(orig, dict)) || orig;
    all[a] = { orig, shown: next };
    attrs.set(el, all);
    if (cur !== next) el.setAttribute(a, next);
  }
}
function sweep(root) {
  if (root.nodeType === 3) { swapText(root); return; }
  if (root.nodeType !== 1) return;
  swapAttrs(root);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) (n.nodeType === 3 ? swapText(n) : swapAttrs(n));
}

/** The page's own words; on the redesign's pages, which speak for themselves, only the store's cart drawer, with the words of the cart page. */
export function translateOldPage() {
  if (typeof document === "undefined") return;
  const ours = document.getElementById("os26-root");
  const page = ours ? "cart" : PAGES[oldPageKey()], root = ours ? document.querySelector("cart-drawer") : document.body;
  if (!page || !root) return;
  let pending = new Set();
  let frame = 0;
  const flush = () => { frame = 0; const list = pending; pending = new Set(); list.forEach((n) => n.isConnected && sweep(n)); };
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") { const w = texts.get(r.target); if (!w || r.target.nodeValue !== w.shown) pending.add(r.target); }
      else r.addedNodes.forEach((n) => pending.add(n));
    }
    if (pending.size && !frame) frame = requestAnimationFrame(flush);
  }).observe(root, { childList: true, subtree: true, characterData: true });
  const apply = () => {
    const code = getLang();
    if (code === "en") { dict = null; sweep(root); return; }
    // the cart drawer is on every page: its words (the "cart" list) go with each page's own
    // each list on its own: one that does not arrive leaves only its own words in English
    Promise.allSettled([...new Set(["cart", page])].map((p) => loadPageDict(p, code))).then((all) => { const got = all.filter((x) => x.status === "fulfilled").map((x) => x.value); if (got.length && getLang() === code) { dict = Object.assign({}, ...got); sweep(root); } });
  };
  onLang(apply);
  apply();
}
