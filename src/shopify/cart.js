import { useSyncExternalStore } from "react";
import { shopData, toast } from "./shop.js";

/* The real store cart. Header, home and listing only need the item count and "add"; the cart page itself is the
   store's own page. */
let count = shopData().cart?.count ?? 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const json = { Accept: "application/json", "Content-Type": "application/json" };
const FAILED = "This item could not be added to the cart.";
/* The count the store has right now (gifts included). Only a refresh of the number shown: if it fails, the number stays. */
const refresh = async () => {
  try {
    const r = await fetch("/cart.js", { headers: json, cache: "no-store" });
    if (!r.ok) return null;
    const cart = await r.json();
    count = cart.item_count; emit();
    return cart;
  } catch { return null; }
};

/** Adds to the store's cart. Resolves true once the store has confirmed the item is in the cart, false when it refused.
    Whether the item was added is decided by the store's answer to the add request alone, never by what happens afterwards. */
async function add(handle, variantId, qty = 1) {
  count += qty; emit(); // show it at once
  try {
    /* The theme's gift script (onelaser-bfcm-gift.js) offers "mutate": the same request, after which it puts the free
       gifts that belong to a machine into the cart. Without it (script not loaded yet) the store adds them on the next page. */
    const send = window.OneLaserGiftCart?.mutate || ((url, options) => fetch(url, options));
    const r = await send("/cart/add.js", { method: "POST", headers: json, body: JSON.stringify({ items: [{ id: Number(variantId), quantity: qty }] }) });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(typeof e.description === "string" ? e.description : typeof e.message === "string" ? e.message : FAILED);
    }
  } catch (err) {
    count = Math.max(0, count - qty); emit();
    await refresh(); // the request may have reached the store even though its answer did not reach us: show the real count
    toast(err.message || FAILED);
    return false;
  }
  toast("Added to your cart.", ["View cart", "/cart"]);
  const cart = await refresh();
  document.dispatchEvent(new CustomEvent("os26:cart-added", { detail: { handle, variantId, qty, cart } }));
  return true;
}
export { add as addToShopCart }; // for scripts/check-shop-cart.mjs
const noop = () => {};
const api = { items: [], picked: [], subtotal: 0, savings: 0, add, setQty: noop, clear: noop, toggle: noop, toggleAll: noop, clearPicked: noop };
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
const read = () => count;
export const useShopCart = () => ({ ...api, count: useSyncExternalStore(sub, read, read) });
