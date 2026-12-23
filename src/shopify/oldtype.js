import { FONT, SIZES, nearest, weight } from "../typeScale.js";

/* The pages of the old theme (product, cart, campaign pages: only menu and footer are new) follow the store's type too
   (docs/ui-spec.md): one font, Poppins, and the sizes and weights of the scale. Their content comes from many sections
   and apps, each with sizes of its own, so the text is aligned where it is drawn: every element that holds text gets
   the nearest size of the scale (its line height in the same proportion), the nearest weight, and Poppins. Icon fonts
   (stars of the reviews app and the like) are left alone. Done again when the window width changes (the theme has its
   own sizes per width) and for content the page adds later (variant change, cart drawer, apps). */
const OURS = ".__affirm-logo, #os26-header, #os26-footer, #os26-layer, #os26-root, svg";
const ICON = /icon|star|jdgm|awesome|glyph|material|swiper|slick|dashicons/i;
const FIELDS = "input, select, textarea, button";
const PROPS = ["font-size", "line-height", "font-weight", "font-family"];
// element → what its own inline style held for each property before we set it, so a fresh pass can put that back
const touched = new Map();

const holdsText = (el) => el.matches(FIELDS) || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());

function align(root) {
  const els = [root, ...root.querySelectorAll("*")].filter((el) => el.nodeType === 1 && !el.closest(OURS) && holdsText(el));
  // read everything first, then write: a change to one element must not shift what is read for the next
  const plan = [];
  for (const el of els) {
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    if (!size) continue;
    if (ICON.test(cs.fontFamily)) continue; // an icon font: its glyphs are pictures
    const to = nearest(size);
    const lh = parseFloat(cs.lineHeight); // NaN for "normal"
    const w = Number(cs.fontWeight) || 400;
    const family = /poppins/i.test(cs.fontFamily.split(",")[0]);
    plan.push([el, {
      "font-size": to !== size ? `${to}px` : null,
      "line-height": to !== size && lh ? `${Math.round((lh * to) / size)}px` : null,
      "font-weight": weight(w) !== w ? String(weight(w)) : null,
      "font-family": family ? null : FONT,
    }]);
  }
  for (const [el, set] of plan) {
    for (const p of PROPS) {
      if (!set[p]) continue;
      const before = touched.get(el) || {};
      if (!(p in before)) before[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
      touched.set(el, before);
      el.style.setProperty(p, set[p], "important");
    }
  }
}
function undo() {
  for (const [el, before] of touched) for (const [p, [value, priority]] of Object.entries(before)) {
    if (value) el.style.setProperty(p, value, priority); else el.style.removeProperty(p);
  }
  touched.clear();
}

export function alignOldType() {
  if (typeof document === "undefined") return;
  /* on the redesign's own pages only the store's cart drawer (snippets/os26-cart-drawer.liquid) */
  const root = document.getElementById("os26-root") ? document.querySelector("cart-drawer") : document.body;
  if (!root) return;
  const all = () => align(root);
  all();
  let width = window.innerWidth;
  let timer = 0;
  window.addEventListener("resize", () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(() => { undo(); all(); }, 200);
  });
  // web fonts and late sections can change what is drawn after the first pass
  window.addEventListener("load", () => { undo(); all(); }, { once: true });
  const added = new Set();
  let soon = 0;
  let removed = false;
  const take = (n) => {
    const el = n.nodeType === 1 ? n : n.nodeType === 3 ? n.parentElement : null; // text put into an element, or changed in place
    if (el && !el.closest(OURS)) added.add(el);
  };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") take(m.target);
      for (const n of m.addedNodes) take(n);
      if (m.removedNodes.length) removed = true;
    }
    if ((!added.size && !removed) || soon) return;
    // at most every 80 ms, never "once it has gone quiet": a page that keeps adding (falling snow, timers) never goes quiet
    soon = setTimeout(() => {
      soon = 0;
      if (removed) { removed = false; for (const el of touched.keys()) if (!el.isConnected) touched.delete(el); } // a redrawn cart drawer: forget the old one
      const now = [...added]; added.clear();
      for (const n of now) if (n.isConnected) align(n);
    }, 80);
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
export { SIZES };
