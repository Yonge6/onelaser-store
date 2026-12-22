/* "Mix colors" on a material's page (src/pages/Supply.jsx): several options go into the cart one after the other. What is
   still to be added is a plain list, option id → packs; whatever has reached the cart has left it, so pressing the button
   again after a failure sends only the rest. Kept apart from the page so scripts/check-shop-cart.mjs can run it. */

/** The list without "n" packs of an option that is now in the cart (all of it when n is not given). */
const less = (list, id, n) => {
  const left = { ...list };
  if (n && left[id] > n) left[id] -= n; else delete left[id];
  return left;
};

/** The list and the only ways to change it. show: draws it. While it is being added the visitor's changes are not taken
    (edit does nothing): emptying it halfway once made the rest look added, and Buy Now went to checkout with one colour. */
export function pickList(show = () => {}) {
  let list = {}, sending = false;
  const set = (l) => { list = l; show(l); };
  return {
    now: () => list,
    edit: (f) => { if (!sending) set(typeof f === "function" ? f(list) : f); },
    /** An option turned up in the cart by itself (its earlier add had no answer): off the list. Is there still something on it? */
    arrived: (id, n) => { if (list[id]) set(less(list, id, n)); return Object.keys(list).length > 0; },
    /** Adds everything on the list. add(id, packs, more): true once it is in the cart; gone(id): there is no more of it.
        Only the last add opens the cart ("more" false), so Checkout is not offered with half of them in.
        Resolves true when everything that was on the list at the press is in the cart. */
    async send({ add, gone }) {
      if (sending) return false;
      sending = true;
      try {
        const ids = Object.keys(list);
        for (const [i, id] of ids.entries()) {
          if (!list[id]) continue; // it arrived by itself meanwhile
          const ok = await add(id, list[id], ids.slice(i + 1).some((x) => list[x]));
          if (ok || gone(id)) set(less(list, id)); // refused for lack of stock: what there was is in the cart, no more of it to wait for
          if (!ok) return false; // the rest stays on the list
        }
        return ids.length > 0;
      } finally { sending = false; }
    },
  };
}
