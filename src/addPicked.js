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
  const inCart = new Set(); // what reached the cart since the visitor's last change
  const set = (l) => { list = l; show(l); };
  return {
    now: () => list,
    edit: (f) => { if (sending) return; inCart.clear(); set(typeof f === "function" ? f(list) : f); },
    has: (id) => inCart.has(String(id)),
    /** An option turned up in the cart by itself (its earlier add had no answer): off the list. Is there still something on it? */
    arrived: (id, n) => { if (list[id]) { inCart.add(String(id)); set(less(list, id, n)); } return Object.keys(list).length > 0; },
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
          if (ok) inCart.add(String(id));
          if (ok || gone(id)) set(less(list, id)); // refused for lack of stock: what there was is in the cart, no more of it to wait for
          if (!ok) return false; // the rest stays on the list
        }
        return ids.length > 0;
      } finally { sending = false; }
    },
  };
}

/** An accessory bought with or without what goes with it (Supply.jsx, "Goes with it"). What the page shows is what is wanted;
    what this purchase has put in the cart is kept beside it, option by option; a press sends only the difference. So nothing the
    visitor changes between two presses can put the item in twice, and one taken out of the cart again is no longer counted
    (gpt-review 12-23, blocked twice). Kept by scripts/check-shop-cart.mjs.
    want: [[option id, pieces], …], the item itself first. show: told whenever what is in the cart changes. */
export function pairBuy(show = () => {}) {
  let want = [], inside = {}, sending = false;
  const waiting = new Map(); // sent, and what became of it is not known: option id → pieces
  const put = (id, n) => { if ((inside[id] || 0) === n) return; inside = { ...inside }; if (n > 0) inside[id] = n; else delete inside[id]; show(inside); };
  const rest = () => want.map(([id, n]) => [id, n - (inside[id] || 0)]).filter(([, n]) => n > 0);
  const recount = (holds) => { for (const [id, n] of Object.entries(inside)) { const h = holds(id); if (h !== null && h < n) put(id, h); } };
  return {
    wish: (w) => { want = w.map(([id, n]) => [String(id), n]); },
    rest,
    /** Some of it is in the cart. */
    begun: () => want.some(([id]) => inside[id]),
    /** The cart changed (an item taken out in the drawer, an order placed): holds(id) = pieces in the cart, null when not known. */
    check: (holds) => { if (!sending) recount(holds); },
    /** An add without an answer turned up in the cart. Is there still something to add? */
    arrived: (id, n) => {
      const k = String(id);
      if (!waiting.has(k)) return false;
      put(k, (inside[k] || 0) + (n || waiting.get(k))); waiting.delete(k);
      return rest().length > 0;
    },
    /** One press. add(id, pieces, more): true in the cart, false refused, null not known. look(): reads the cart again, false when it can't.
        "paid": all of it is in, on to checkout when that was asked. "unread": all in, but the cart could not be read: show the cart first.
        "alone": the item is in, the other one sold out. "out": the item sold out: the other one is not bought without it.
        "": something is still to be added (or was taken out again), by the next press. */
    async send({ add, gone, holds, look }) {
      if (sending) return "";
      sending = true;
      try {
        let read = true;
        if (Object.keys(inside).length) {
          const all = !rest().length;
          read = await look();
          if (read) recount(holds);
          if (all && rest().length) return ""; // it said "Check out" for an item that is no longer in the cart
        }
        const todo = rest(), item = want[0][0];
        for (const [i, [id, n]] of todo.entries()) {
          const had = inside[id] || 0;
          waiting.set(id, n);
          const ok = await add(id, n, i < todo.length - 1);
          if (ok === true) { waiting.delete(id); put(id, had + n); continue; }
          if (ok === false || gone(id)) waiting.delete(id);
          return gone(id) ? (id === item ? "out" : "alone") : "";
        }
        const h = holds(item);
        if (h !== null && h < (inside[item] || 0)) { recount(holds); return ""; } // taken out while the rest went in
        inside = {}; waiting.clear(); show(inside); // done: the next press is a new purchase
        return read ? "paid" : "unread";
      } finally { sending = false; }
    },
  };
}
