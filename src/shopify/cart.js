import { useSyncExternalStore } from "react";
import { shopData, toast } from "./shop.js";

/* The real store cart. Header, home and listing only need the item count and "add"; the cart page itself is the
   store's own page. Several React roots (header, page, popups) share this one store. */
let count = shopData().cart?.count ?? 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const json = { Accept: "application/json", "Content-Type": "application/json" };

async function add(handle, variantId, qty = 1) {
  count += qty; emit(); // show it at once; corrected below from the store's answer
  try {
    /* The theme's gift script (onelaser-bfcm-gift.js) offers "mutate": the same request, after which it puts the free
       gifts that belong to a machine into the cart. Without it (script not loaded yet) the store adds them on the next page. */
    const send = window.OneLaserGiftCart?.mutate || ((url, options) => fetch(url, options));
    const r = await send("/cart/add.js", { method: "POST", headers: json, body: JSON.stringify({ items: [{ id: Number(variantId), quantity: qty }] }) });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(e.description || e.message || "This item could not be added to the cart.");
    }
    const cart = await fetch("/cart.js", { headers: json }).then((x) => x.json());
    count = cart.item_count; emit();
    document.dispatchEvent(new CustomEvent("os26:cart-added", { detail: { handle, variantId, qty, cart } }));
    toast("Added to your cart.", ["View cart", "/cart"]);
  } catch (err) {
    count = Math.max(0, count - qty); emit();
    toast(err.message || "This item could not be added to the cart.");
  }
}
const noop = () => {};
const api = { items: [], picked: [], subtotal: 0, savings: 0, add, setQty: noop, clear: noop, toggle: noop, toggleAll: noop, clearPicked: noop };
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
const read = () => count;
export const useShopCart = () => ({ ...api, count: useSyncExternalStore(sub, read, read) });
