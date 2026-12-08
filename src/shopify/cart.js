import { useSyncExternalStore } from "react";
import { shopData, toast } from "./shop.js";
import { t } from "../i18n.js";

/* The real store cart. Header, home and listing only need the item count and "add"; the cart page itself is the
   store's own page. */
let count = shopData().cart?.count ?? 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const json = { Accept: "application/json", "Content-Type": "application/json" };
const FAILED = "This item could not be added to the cart.";
const UNSURE = "We could not confirm this item was added. Check your cart before adding it again.";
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

/** Adds to the store's cart. Resolves true once the item is in the cart, false when it is not, and null when that could
    not be found out (the message then asks to look at the cart first).
    A clear answer of the store to the add request decides (added, or refused with a 4xx). When no such answer arrives
    (connection dropped, 5xx, time-out), the item may be in the cart anyway: the cart is read again and compared with
    what it held before; if either is not known, the result is null. What happens after the add (refreshing
    the number shown) never changes the result. */
async function add(handle, variantId, qty = 1) {
  const id = String(variantId);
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
    await refresh();
    toast(typeof e.description === "string" ? e.description : typeof e.message === "string" ? e.message : t(FAILED));
    return false;
  }
  if (!answer || !answer.ok) { // no answer, or an error on the way (5xx, time-out): the item may be in the cart anyway, so ask the store
    count = Math.max(0, count - qty); emit();
    cart = await refresh();
    if (!cart) lines = null; // what the cart holds is not known any more
    if (!cart || had === null) { toast(t(UNSURE), [t("View cart"), "/cart"]); return null; }
    if ((lines.get(id) || 0) < had + qty) { toast(t(FAILED)); return false; }
  }
  toast(t("Added to your cart."), [t("View cart"), "/cart"]);
  if (!cart) cart = await refresh();
  if (!cart) lines = null; // the item is in, but the number read earlier is now too low: never compare against it
  document.dispatchEvent(new CustomEvent("os26:cart-added", { detail: { handle, variantId, qty, cart } }));
  return true;
}
export { add as addToShopCart }; // for scripts/check-shop-cart.mjs
const noop = () => {};
const api = { items: [], picked: [], subtotal: 0, savings: 0, add, setQty: noop, clear: noop, toggle: noop, toggleAll: noop, clearPicked: noop };
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
const read = () => count;
export const useShopCart = () => ({ ...api, count: useSyncExternalStore(sub, read, read) });
