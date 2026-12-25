import { sized } from "./picurl.js";
import { useEffect, useState } from "react";
import catalog from "./data/catalog.json";

import { COMPARE_EXTRA, HIDDEN, saleOn, soon } from "./data/site.js";
import { SPECS } from "./data/compare.js";
import { dialogs, isTopDialog, dialogOpen } from "./dialogs.js";
import { productHandle } from "./shopify/handle.js";
import { SHOP, cur, mergeLive, shopAsset, shopData, shopUrl } from "./shopify/shop.js";

/* After Black Friday every item goes back to its regular (compare-at) price, so no page can show an expired discount. */
const regular = (v) => (v.compareAt > v.price ? { ...v, price: v.compareAt, compareAt: null } : v);
/* Inside the Shopify theme (SHOP) prices and stock come from the store itself, sale or not. */
/* A machine the bundled catalog does not hold yet (COMPARE_EXTRA) comes with the store's long title and nothing else: it gets its short
   name, who it is for, and its spec table (the assistant's "Key specs"). */
const LEAD = ["Laser source", "Work area", "Max engraving speed", "Acceleration", "Positioning accuracy", "Max resolution"]; // in the order of the catalog's machines
const lead = (specs) => ({ ...Object.fromEntries(LEAD.filter((k) => k in specs).map((k) => [k, specs[k]])), ...specs });
export const known = (p) => (COMPARE_EXTRA[p.handle] ? { ...p, ...COMPARE_EXTRA[p.handle], specs: lead(SPECS[p.handle] || {}) } : p);
/* A machine of HIDDEN is known on its own page only: no card, comparison or answer can lead to it from anywhere else. */
const ownPage = (handle) => productHandle() === handle;
/* A machine whose price nobody has typed in yet (0) is not in the catalog at all: every card, table and answer would say "$0". */
const unpriced = (p) => p.kind === "machine" && !(p.price > 0);
export const products = SHOP ? mergeLive(catalog.products).map(known).filter((p) => !unpriced(p) && (!HIDDEN.includes(p.handle) || ownPage(p.handle))) : saleOn ? catalog.products : catalog.products.map((p) => {
  const variants = p.variants.map(regular);
  const prices = variants.map((v) => v.price);
  return { ...p, variants, price: Math.min(...prices), compareAt: null, priceVaries: new Set(prices).size > 1 };
});
/* The home card of a machine that has no price yet: name, clip and "Coming soon", nothing else. The theme says which machines may show and where
   the card leads (teasers in snippets/os26-data.liquid): on the live store only once the product itself can be opened there. */
export const teaser = (handle) => {
  const to = shopData().teasers?.[handle], x = COMPARE_EXTRA[handle];
  return to && x && soon(handle) && !HIDDEN.includes(handle) ? { handle, ...x, kind: "machine", to, teaser: true, variants: [], images: [], available: false } : null;
};
/** Where a machine's page opens: the address the theme gives for it first (a draft product with a price is known on its own page, but opens in its preview only). */
export const pageOf = ({ handle, to }) => shopData().teasers?.[handle] || to || `/products/${handle}`;
export const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));
export const machines = products.filter((p) => p.kind === "machine");
export const accessories = products.filter((p) => p.kind === "accessory");
export const materials = products.filter((p) => p.kind === "material");

export const asset = (name) => (SHOP ? shopAsset(name) : `${import.meta.env.BASE_URL}assets/${name}`);
/** Something that moves by itself is held while the mouse is on it or the keyboard is in it. The two are kept apart: the mouse
    leaving does not let go of what the keyboard holds, nor the other way round (gpt-review 12-22, blocked). A finger only passes over it.
    [held, handlers for the element] */
export function useHeld() {
  const [mouse, setMouse] = useState(false);
  const [keys, setKeys] = useState(false);
  const over = (on) => (e) => { if (e.pointerType === "mouse") setMouse(on); };
  return [mouse || keys, {
    onPointerEnter: over(true), onPointerLeave: over(false),
    onFocus: (e) => setKeys(e.target.matches(":focus-visible")),
    onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setKeys(false); },
  }];
}

/** Shopify CDN image at a given width. */
export const img = (src, width = 800) => (src ? sized(src, width) : "");
/* Straight front views of each series, from the 1laser.com home page product row (transparent PNGs).
   One photo per series: the Cobra shot shows a Cobra 8, the Hydra shot a Hydra 7 Gen2. */
const FRONT = {
  xrf: "https://www.1laser.com/cdn/shop/files/home-product-xrf.png",
  cobra: "https://www.1laser.com/cdn/shop/files/home-product-cobra.png",
  hydra: "https://www.1laser.com/cdn/shop/files/home-product-hydra-gen2_d4d95d1f-482d-48b9-bbe2-82d96bd9ac39.png",
  vertigo: "https://www.1laser.com/cdn/shop/files/home-product-vertigo.png",
};
/* One straight front render per model for Cobra and Hydra Gen2, from the team's image library
   (yonge6.github.io/onelaser-product-images, "… 正面渲染"), cropped to the machine with 3% margin and saved as WebP. */
const MODEL_FRONT = {
  "cobra-8-90w-co2-laser-engraver-cutter": "cobra-8-front",
  "cobra-10-100w-co2-laser-engraver-cutter": "cobra-10-front",
  "cobra-14-130w-co2-laser-engraver-cutter": "cobra-14-front",
  "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": "hydra-7-gen2-front",
  "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": "hydra-9-gen2-front",
  "hydra-13-gen-2-70w-rf-co2-dual-laser-machine": "hydra-13-gen2-front",
  "hydra-16-gen-2-70w-rf-co2-dual-laser-machine": "hydra-16-gen2-front",
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": "xrf-gen2-front", // our own render of the 3D model, straight from the front, without the riser base
  "cobra-galvo-fiber-laser-marking-machine": "cobra-galvo-front", // Codex's render of the F30, from the front left: its name is on that side
  /* XT's catalog photo has "XT Standalone" printed above the machine, which ran into the card subtitle; this is that photo cut to the machine. */
  "onelaser-xt-desktop-laser-machine": "xt-front.png",
};
/** Front view of exactly this model when we have one, then the series front view, otherwise its first product photo. */
export const frontImg = (p) => (MODEL_FRONT[p?.handle] && asset(`front/${MODEL_FRONT[p.handle]}${MODEL_FRONT[p.handle].includes(".") ? "" : ".webp"}`)) || (p?.kind === "machine" && FRONT[p.series]) || p?.images?.[0];
/* Amounts carry the store's own currency sign (cur(): USD today, the only currency the store sells in), so a sale tag such
   as "Save $1,000" can never show dollars next to prices in another currency. */
export const money = (n) => {
  const digits = { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 };
  return new Intl.NumberFormat("en-US", { style: "currency", currency: cur(), ...digits }).format(n); // dollars read "$4,499" as before
};
export const saving = (p) => (p.compareAt ? p.compareAt - p.price : 0);

/* ---------- tiny hash router: #/path?query ---------- */
const parse = () => {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  return { path, query: new URLSearchParams(query) };
};
/* Scroll memory for the hash router.
   - A link click or go() is a new page: jump to the top at once (no smooth animation).
   - Back / forward and a page reload: return to where that page was left.
   - A link with data-keep-scroll (e.g. the model switcher on a product page) keeps the current position. */
const SCROLL_KEY = "onelaser-scroll-v1";
const readPos = () => { try { return JSON.parse(sessionStorage.getItem(SCROLL_KEY)) || {}; } catch { return {}; } };
const positions = readPos();
const savePos = () => { try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify(positions)); } catch { /* private mode */ } };
let intent = null; // "new" | "keep" | null (null = back/forward)
let current = typeof window !== "undefined" ? window.location.hash : "";
const jump = (y) => window.scrollTo({ top: y, left: 0, behavior: "instant" });
/** Content (products, images) renders after the route changes and keeps growing while images load,
    so hold the target for up to 4 s (slow phone connections), and stop as soon as the visitor scrolls by hand. */
const restore = (y) => {
  const until = performance.now() + 4000;
  let user = false;
  let last = null; // where our own last jump left the page; any other movement is the visitor scrolling (scrollbar, keys, trackpad)
  const stop = () => { user = true; };
  const evs = ["wheel", "touchstart", "keydown", "mousedown", "pointerdown"];
  evs.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
  const step = () => {
    if (!user && last != null && Math.abs(window.scrollY - last) > 2 && Math.abs(window.scrollY - y) > 2) user = true;
    if (user) { evs.forEach((e) => window.removeEventListener(e, stop)); return; }
    if (Math.abs(window.scrollY - y) > 2) jump(y);
    last = window.scrollY;
    if (performance.now() < until) requestAnimationFrame(step);
    else evs.forEach((e) => window.removeEventListener(e, stop));
  };
  requestAnimationFrame(step);
};
if (typeof window !== "undefined") {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  let t = 0;
  window.addEventListener("scroll", () => {
    positions[window.location.hash] = window.scrollY;
    clearTimeout(t);
    t = setTimeout(savePos, 150);
  }, { passive: true });
  window.addEventListener("pagehide", savePos);
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href^='#']");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    intent = a.hasAttribute("data-keep-scroll") ? "keep" : "new";
    // a link to the page we are already on changes nothing: drop the flag so a later back / forward is not mistaken for a new page
    const was = window.location.hash;
    setTimeout(() => { if (window.location.hash === was) intent = null; }, 0);
  }, true);
}
export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    if (positions[window.location.hash]) restore(positions[window.location.hash]); // after a reload
    const on = () => {
      positions[current] = positions[current] ?? window.scrollY;
      current = window.location.hash;
      const how = intent;
      intent = null;
      setRoute(parse());
      if (how === "keep") { positions[current] = window.scrollY; savePos(); return; }
      if (how === "new" || !positions[current]) { delete positions[current]; jump(0); }
      else restore(positions[current]);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
export const go = (path) => {
  if (SHOP) { window.location.assign(shopUrl(path)); return; }
  const same = window.location.hash.replace(/^#/, "") === path;
  intent = same ? null : "new"; // same page: no hashchange will consume the flag
  window.location.hash = path;
};

/** Freeze the page behind a dialog. overflow:hidden alone still lets iOS Safari scroll the page under a sheet, so the body is
    pinned with position:fixed at the current offset and put back exactly where it was on release. Nested dialogs share one lock. */
let locks = 0, lockedAt = 0, lockedRoute = "";
export function lockScroll() {
  if (typeof document === "undefined") return () => {};
  if (locks++ === 0) {
    lockedAt = window.scrollY;
    lockedRoute = location.hash;
    const b = document.body.style;
    Object.assign(b, { position: "fixed", top: `-${lockedAt}px`, left: "0", right: "0", width: "100%", overflow: "hidden" });
  }
  let done = false;
  return () => {
    if (done) return; done = true;
    if (--locks === 0) {
      const b = document.body.style;
      Object.assign(b, { position: "", top: "", left: "", right: "", width: "", overflow: "" });
      // Put the page back only if we are still on it. When a link inside the dialog moved to another page
      // (e.g. "Pick a time" to the booking page), the new page keeps its own scroll position.
      if (location.hash === lockedRoute) window.scrollTo({ top: lockedAt, left: 0, behavior: "instant" });
    }
  };
}

/** Keep keyboard focus inside an open dialog: focus moves in when it opens, Tab and Shift+Tab cycle inside it,
    and focus goes back to the control that opened it on close. Without this, Tab reaches the page behind the
    dialog, where Enter can submit a form the visitor cannot see. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, iframe, [tabindex]';
export { isTopDialog, dialogOpen };

/** Make everything outside the TOP dialog unreachable (inert): siblings of it and of each of its ancestors up to <body>.
    Recomputed from scratch whenever a dialog opens or closes, so two dialogs can never lock each other out
    (for example the assistant turning into a phone sheet while another dialog is open). A dialog's own backdrop
    is marked data-dialog-backdrop and stays clickable. */
let inertApplied = [];
function refreshInert() {
  inertApplied.forEach((x) => { x.inert = false; });
  inertApplied = [];
  const top = dialogs[dialogs.length - 1];
  for (let node = top; node && node !== document.body; node = node.parentElement) {
    const parent = node.parentElement;
    if (!parent) break;
    for (const sib of parent.children) {
      if (sib === node) continue;
      /* On a page of the old theme our popups, lists and messages go into "os26-layer" instead of the end of <body>
         (shopify/shop.js, layer). It is treated like <body>: what is in it now is locked, the place itself is not,
         so what a dialog elsewhere puts there afterwards (an option list, the "added" message) can be used. */
      for (const x of sib.id === "os26-layer" ? sib.children : [sib]) {
        if (x.inert || x.hasAttribute("data-dialog-backdrop") || x.hasAttribute("data-focus-sentinel") || ["SCRIPT", "STYLE", "LINK"].includes(x.tagName)) continue;
        x.inert = true; inertApplied.push(x);
      }
    }
  }
}
export function useFocusTrap(ref, on = true) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return undefined;
    const back = document.activeElement;
    dialogs.push(el);
    // The page behind can no longer be reached by Tab, click or a screen reader.
    refreshInert();
    // Sentinels at both ends: focus leaving an embedded player (a YouTube iframe swallows our Tab key)
    // lands on one of them and is sent back into the dialog.
    const mk = () => { const s = document.createElement("span"); s.tabIndex = 0; s.setAttribute("aria-hidden", "true"); s.dataset.focusSentinel = ""; s.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none"; return s; };
    const head = mk(), tail = mk();
    el.prepend(head); el.append(tail);
    const items = () => [...el.querySelectorAll(FOCUSABLE)].filter((x) => !("focusSentinel" in x.dataset) && x.tabIndex >= 0 && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== "hidden");
    head.addEventListener("focus", () => { const l = items(); (l[l.length - 1] || el).focus({ preventScroll: true }); });
    tail.addEventListener("focus", () => { (items()[0] || el).focus({ preventScroll: true }); });
    if (!el.contains(document.activeElement)) {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      (items()[0] || el).focus({ preventScroll: true });
    }
    const onKey = (e) => {
      if (e.key !== "Tab" || !isTopDialog(el)) return;
      const list = items();
      if (!list.length) { e.preventDefault(); el.focus({ preventScroll: true }); return; }
      const first = list[0], last = list[list.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || cur === el || !el.contains(cur))) { e.preventDefault(); last.focus({ preventScroll: true }); }
      else if (!e.shiftKey && (cur === last || !el.contains(cur))) { e.preventDefault(); first.focus({ preventScroll: true }); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      const at = dialogs.lastIndexOf(el); if (at >= 0) dialogs.splice(at, 1);
      head.remove(); tail.remove();
      refreshInert();
      if (back && typeof back.focus === "function" && document.contains(back)) back.focus({ preventScroll: true });
    };
  }, [ref, on]);
}

/** Open a popup over the current page (Popup in App.jsx): "finder", "financing" ({ h, amount }) or "book" (the free-call picker). */
export const openPopup = (kind, detail = {}) => window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind, ...detail } }));
/** Props for a link that opens a popup instead of leaving the page. Keeps the page's address as href, so a new tab or
    no-JS still reaches the full page. Marked data-popup so an open popup does not treat it as "leaving". */
/* In the store the fallback address is the store's own page (booking: the booking page, whose calendar the popup also shows). */
export const popupLink = (kind, detail, href) => ({ href: SHOP && href?.startsWith("#/") ? shopUrl(href.slice(1)) : href, "data-popup": "", onClick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openPopup(kind, detail); } });

/* The one monthly-payment estimate shown anywhere on the site (product cards, finder, cart, payment popup):
   a standard loan payment at 15% APR. Pages never divide a price themselves (scripts/check-monthly.mjs). */
export const FIN_APR = 15;
export const FIN_MONTHS = 24;
export const perMonth = (amount, apr = FIN_APR, n = FIN_MONTHS) => { const r = apr / 1200; return r ? (amount * r) / (1 - (1 + r) ** -n) : amount / n; };
export const monthlyText = (amount) => `$${perMonth(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
