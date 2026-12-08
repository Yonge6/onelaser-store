import { useSyncExternalStore } from "react";
import { shopData, toast } from "./shop.js";
import { t } from "../i18n.js";
import { bridgeOldTheme, oldDrawerAnswers } from "./oldtheme.js";

/* The real store cart. Header, home and listing only need the item count and "add"; the cart page itself is the
   store's own page. */
let count = shopData().cart?.count ?? 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const json = { Accept: "application/json", "Content-Type": "application/json" };
const FAILED = "This item could not be added to the cart.";
const UNSURE = "We couldn't confirm this was added. Check your cart before adding again.";
/* How many of each option the cart holds (option id → quantity), as last read from the store; null when not known.
   Only used to tell whether an add went through when the store's answer to it never arrived. */
const tally = (pairs) => { const m = new Map(); for (const [id, q] of pairs) m.set(String(id), (m.get(String(id)) || 0) + q); return m; };
let lines = Array.isArray(shopData().cart?.lines) ? tally(shopData().cart.lines) : null;
let adding = 0;
/* The count the store has right now (gifts included). Only a refresh of what is shown: if it fails, nothing changes. */
const refresh = async () => {
  try {
    const r = await fetch("/cart.js", { headers: json, cache: "no-store" });
    if (!r.ok) return null;
    const cart = await r.json();
    count = cart.item_count; lines = tally((cart.items || []).map((i) => [i.variant_id, i.quantity])); emit();
    return cart;
  } catch { return null; }
};
/* Coming back to this tab (the cart may have changed in another one) or to this page with the Back button. */
if (typeof window !== "undefined" && window.addEventListener) {
  const again = () => { if (!adding) refresh(); };
  window.addEventListener("pageshow", (e) => { if (e.persisted) again(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") again(); });
}

/* Adds whose result could not be found out (no answer, 5xx or time-out, and the cart did not show the item yet):
   option id → { want, seen }. "want" is the quantity the cart holds once that add has arrived (null when what it held
   before is not known). Such a request can still reach the cart later, however long that takes, and the store's cart
   has no way to tell a repeated request from a new one. So the same option is not sent again by itself or because time
   has passed: only when the cart shows the item (then the click is answered by it), or after the visitor has opened the
   cart ("seen") and adds it again knowing what is in there. */
const unsure = new Map();
const LOOKS = [4000, 12000, 30000, 60000]; // when the cart is read again by itself after such an add
const LIMIT = 8000; // a cart read that takes longer counts as "could not be read"
const within = (p, ms) => Promise.race([p, new Promise((r) => { setTimeout(() => r(null), ms); })]);
const arrived = (id, entry) => entry.want !== null && !!lines && (lines.get(id) || 0) >= entry.want;
const landed = (handle, variantId, qty, cart) => {
  if (!oldDrawerAnswers()) toast(t("Added to your cart."), [t("View cart"), "/cart"]); // on an old page the theme's cart drawer slides in instead (oldtheme.js)
  document.dispatchEvent(new CustomEvent("os26:cart-added", { detail: { handle, variantId, qty, cart } }));
  return true;
};
const notKnown = () => { toast(t(UNSURE), [t("View cart"), "/cart"]); return null; };
/* The item of an unconfirmed add turned up in the cart after all: say so (once), and show the new count. */
const lookLater = (handle, variantId, qty, entry) => {
  const id = String(variantId);
  for (const ms of LOOKS) setTimeout(async () => {
    if (unsure.get(id) !== entry || adding) return;
    const cart = await within(refresh(), LIMIT);
    if (cart && unsure.get(id) === entry && arrived(id, entry)) { unsure.delete(id); landed(handle, variantId, qty, cart); }
  }, ms);
};
/* The visitor opens the cart (the link in the message, the cart in the header): from then on an unconfirmed option may be added again. */
const looked = () => { for (const entry of unsure.values()) entry.seen = true; };
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("click", (e) => { const a = e.target?.closest?.("a[href]"); if (a && /^\/cart(\?|#|$)/.test(a.getAttribute("href"))) looked(); }, true);
}

/** Adds to the store's cart. Resolves true once the item is in the cart, false when the store refused it, and null when
    it could not be found out (the message then asks to look at the cart first).
    A clear answer of the store to the add request decides (added, or refused with a 4xx). When no such answer arrives
    (connection dropped, 5xx, time-out), the cart is read again and compared with what it held before: more of this
    option means added. Anything else is "not known", never "failed": the request may still be on its way, and a
    visitor told "failed" adds the item again and ends up with two. For the same reason the same option is then held
    back (see "unsure" above). What happens after the add (refreshing the number shown) never changes the result. */
async function add(handle, variantId, qty = 1) {
  const id = String(variantId);
  const before = unsure.get(id);
  if (before) { // an earlier add of this option has no known result yet: look at the cart before anything is sent
    const now = await within(refresh(), LIMIT);
    if (unsure.get(id) !== before) return true; // found in the cart and announced meanwhile (lookLater)
    if (now && arrived(id, before)) { unsure.delete(id); return landed(handle, variantId, qty, now); } // that add did arrive: this click is answered by it
    if (!now || !before.seen) return notKnown();
    unsure.delete(id); // the visitor has opened the cart since, it can be read and does not hold the item: this is a new add
  }
  const had = lines ? lines.get(id) || 0 : null;
  count += qty; emit(); // show it at once
  adding += 1;
  let answer = null;
  let cart = null;
  try {
    /* The theme's gift script (onelaser-bfcm-gift.js) offers "mutate": the same request, after which it puts the free
       gifts that belong to a machine into the cart. Without it (script not loaded yet) the store adds them on the next page. */
    const send = window.OneLaserGiftCart?.mutate || ((url, options) => fetch(url, options));
    answer = await send("/cart/add.js", { method: "POST", headers: json, body: JSON.stringify({ items: [{ id: Number(variantId), quantity: qty }] }) });
  } catch { /* no answer: handled below */ }
  adding -= 1;
  if (answer && !answer.ok && answer.status >= 400 && answer.status < 500) { // the store refused it (sold out, wrong quantity…)
    const e = await answer.json().catch(() => ({}));
    count = Math.max(0, count - qty); emit();
    toast(typeof e.description === "string" ? e.description : typeof e.message === "string" ? e.message : t(FAILED));
    refresh();
    return false;
  }
  if (!answer || !answer.ok) { // no answer, or an error on the way (5xx, time-out): the item may be in the cart anyway, so ask the store
    count = Math.max(0, count - qty); emit();
    cart = await within(refresh(), LIMIT);
    if (!cart) lines = null; // what the cart holds is not known any more
    if (!cart || had === null || (lines.get(id) || 0) < had + qty) {
      const entry = { want: had === null ? null : had + qty, seen: false };
      unsure.set(id, entry);
      lookLater(handle, variantId, qty, entry);
      return notKnown();
    }
  }
  if (!cart) cart = await within(refresh(), LIMIT);
  if (!cart) lines = null; // the item is in, but the number read earlier is now too low: never compare against it
  return landed(handle, variantId, qty, cart);
}
export { add as addToShopCart, looked as cartLookedAt }; // for scripts/check-shop-cart.mjs
bridgeOldTheme(() => { if (!adding) refresh(); });
const noop = () => {};
const api = { items: [], picked: [], subtotal: 0, savings: 0, add, setQty: noop, clear: noop, toggle: noop, toggleAll: noop, clearPicked: noop };
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
const read = () => count;
export const useShopCart = () => ({ ...api, count: useSyncExternalStore(sub, read, read) });
