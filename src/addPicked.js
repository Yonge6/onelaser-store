/* "Mix colors" on a material's page (src/pages/Supply.jsx): several options go into the cart one after the other. What is
   still to be added is a plain list, option id → packs; whatever has reached the cart has left it, so pressing the button
   again after a failure sends only the rest. Kept apart from the page so scripts/check-shop-cart.mjs can run it. */

/** The list without "n" packs of an option that is now in the cart (all of it when n is not given). */
export const less = (list, id, n) => {
  const left = { ...list };
  if (n && left[id] > n) left[id] -= n; else delete left[id];
  return left;
};

/** Adds everything on the list. now(): the list as it is this moment (an option whose earlier add had no answer can turn
    up in the cart, and leave the list, while others are being added); took(id): it is in the cart, or there is no more of
    it. Only the last add opens the cart ("more" false), so Checkout is not offered with half of them in.
    Resolves true when nothing is left to add. */
export async function addPicked({ now, took, add, gone }) {
  const ids = Object.keys(now());
  for (const [i, id] of ids.entries()) {
    if (!now()[id]) continue;
    const ok = await add(id, now()[id], ids.slice(i + 1).some((x) => now()[x]));
    if (ok || gone(id)) took(id); // refused for lack of stock: what there was is in the cart, no more of it to wait for
    if (!ok) return false; // the rest stays on the list
  }
  return true;
}
