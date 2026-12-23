import { useSyncExternalStore } from "react";
import { OLD_PAGE, STORE_CART, shopData, toast } from "./shop.js";
import { langReady, t, tf } from "../i18n.js";
import { bridgeOldTheme, oldDrawerAnswers, refillDrawer } from "./oldtheme.js";
import { dialogOpen } from "../dialogs.js";
import { cartCosts } from "./costs.js";
import { cartUx } from "./cartux.js";
import { NOTE, guardPreorders, noteOf, preorderWithExtras, settleNotes, stockOf } from "./preorder.js";
import { bookingUrl, isBooked } from "../data/supplies.js";
import { soon } from "../data/site.js";

/* The real store cart. Header, home and listing only need the item count and "add"; the cart page itself is the
   store's own page. */
let count = shopData().cart?.count ?? 0;
const subs = new Set();
let state = { count }; // new whenever the cart was read or changed: two items swapped in another tab leave the count as it was
const emit = () => { state = { count }; subs.forEach((f) => f()); };
const json = { Accept: "application/json", "Content-Type": "application/json" };
const FAILED = "This item could not be added to the cart.";
const DOUBLE = "This item may have gone into your cart twice. Please check the quantity before checkout.";
const UNSURE = "We couldn't confirm this was added. Check your cart before adding again.";
const EARLIER = "Your earlier add is now in your cart. Please check the quantity before checkout.";
const SOME = "We could only add {n} of {m}. That's all we have in stock right now.";
/* How many of each option the cart holds (option id → quantity), as last read from the store; null when not known.
   Only used to tell whether an add went through when the store's answer to it never arrived. */
const tally = (pairs) => { const m = new Map(); for (const [id, q] of pairs) m.set(String(id), (m.get(String(id)) || 0) + q); return m; };
let lines = Array.isArray(shopData().cart?.lines) ? tally(shopData().cart.lines) : null;
let adding = 0;
/* Options the store has no more of (it said so: sold out or fewer left): option id → how many the cart held then.
   They no longer count towards free shipping. Known for as long as nothing says otherwise: coming back to the tab is no
   reason to forget it; one added after all, or taken out of the cart (so there is stock again), is. */
const short = new Map();
/* The store answers 422 to every add it refuses: sold out, but also a purchase limit or a wrong quantity. Only its own words
   (or a part of the packs having gone in) say the stock is used up; anything else leaves the option on the visitor's list,
   with the store's reason shown. Taking a refused colour off the list sent Buy Now to checkout without it (12-21). */
const NO_STOCK = /sold out|out of stock|all \d+\b.{0,200}\bin your cart/i;
/* "Only 2 available" is not sold out: nothing went in and two can still be bought. Used up only once the cart holds them. */
const FEWER = /only (\d+) (?:left|in stock|available)/i;
const usedUp = (words, held) => { const few = FEWER.exec(words); return few ? held >= Number(few[1]) : NO_STOCK.test(words); };
/* Refurbished machines in the cart ("only", "mixed" or ""), as snippets/os26-data.liquid wrote it when the page loaded:
   the assistant answers return and warranty questions by it (components/Assistant.jsx). */
const noteRefurb = (items) => {
  const n = items.filter((i) => i.product_type === "Refurbished machine").length, d = shopData();
  d.cart = { ...d.cart, refurb: !n ? "" : n === items.length ? "only" : "mixed" };
};
/* The count the store has right now (gifts included). Only a refresh of what is shown: if it fails, nothing changes. */
let asked = 0, shown = 0, newest = null; // readings are numbered: a slow, older one never replaces what a newer one said, and whoever waited for it gets the newer one
/* Adds since a reading was sent: { qty, after }, "after" being the last reading asked for before the add. A reading from before an add
   does not know of it: its number alone put the count in the menu back to 0 (gpt-review 12-23). */
const begun = new Set();
const newer = (mine) => { let n = 0; for (const b of begun) { if (b.after >= mine) n += b.qty; else if (b.in) begun.delete(b); } return n; };
const refresh = async () => {
  const mine = (asked += 1);
  try {
    const r = await fetch("/cart.js", { headers: json, cache: "no-store" });
    if (!r.ok) return null;
    const cart = await r.json();
    if (mine < shown) return newest;
    shown = mine; newest = cart; count = cart.item_count + newer(mine); noteRefurb(cart.items || []); lines = tally((cart.items || []).map((i) => [i.variant_id, i.quantity])); emit();
    settle();
    return cart;
  } catch { return null; }
};
/** Something may have gone into the cart before this script was here to hear of it (the store's own form on a product page, on a slow
    line): read once when the script starts (entry.jsx, run). */
export const syncCart = () => { if (!adding) refresh(); };
/* Coming back to this tab (the cart may have changed in another one) or to this page with the Back button. */
if (typeof window !== "undefined" && window.addEventListener) {
  const again = () => { if (!adding) refresh(); };
  window.addEventListener("pageshow", (e) => { if (e.persisted) { recall(); watchAll(); again(); } }); // brought back as it was left: what the pages after it noted comes first
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") again(); });
}

/* Adds whose result could not be found out (no answer, 5xx or time-out, and the cart did not show the item yet):
   option id → { want, seen }. "want" is the quantity the cart holds once that add has arrived (null when what it held
   before is not known). Such a request can still reach the cart later, however long that takes, and the store's cart
   has no way to tell a repeated request from a new one. So the same option is not sent again by itself or because time
   has passed: only when the cart shows the item (then the click is answered by it), or after the visitor has opened the
   cart ("seen") and adds it again knowing what is in there. */
const unsure = new Map();
/* Pages that add several options one after the other (Supply.jsx, "Mix colors") keep a list of what is still to be added.
   They are told of every unsure add that turns out to be in the cart, whichever way that is found out, so it leaves their
   list and is not sent once more with the rest. Each answers whether it still has something to add: the cart is then not
   opened over a half-added list. found() is the only place that settles an unsure add as arrived. */
const lists = new Set();
const onArrival = (f) => { lists.add(f); return () => lists.delete(f); };
const tell = (id, qty) => [...lists].map((f) => f(id, qty)).some(Boolean);
const found = (id, entry) => { unsure.delete(id); afterLanding(id, entry.extra, entry.want); return tell(id, entry.qty); };
/* An add sent again after the visitor had opened the cart and did not find the item, while the first one of it had no
   known result: option id → { keep, extra, until }. "keep" is what the cart holds with the add that was confirmed. If
   the first request still reaches the cart (a late 5xx/time-out), the cart holds "keep + extra" or more: the visitor is
   asked once (within WATCH) to check the quantity. Nothing is taken out by the page: the store's cart cannot tell a late
   copy from one the visitor added on purpose (on the store's own cart page, say), and removing that one is worse. */
const doubles = new Map();
const WATCH = 10 * 60 * 1000;
/* Both are kept for this tab across pages: "View cart" is a page of its own, and the first request may land while the
   visitor is on it or after coming back. */
const KEY = "os26-cart-unsure";
const box = (() => { try { return typeof sessionStorage === "undefined" ? null : sessionStorage; } catch { return null; } })();
/* Adds sent from this page whose answer has not come yet: token → { id, want, qty, extra }. Written before the request
   goes out, so when the visitor reloads or leaves the page while it is on its way, the next page knows an add of that
   option may still land: it starts as "unsure" there (the drawn cart may not show it yet, and sending it again could put
   in two). */
const sending = new Map();
let sent = 0;
const save = () => { try { box?.setItem(KEY, JSON.stringify({ u: [...unsure], d: [...doubles], s: [...sending] })); } catch { /* storage full or blocked */ } };
function recall() {
  try {
    const kept = JSON.parse(box?.getItem(KEY) || "null");
    if (!kept) return;
    const was = [...unsure];
    unsure.clear(); doubles.clear();
    for (const [id, e] of kept.u || []) unsure.set(id, e);
    for (const [id, d] of kept.d || []) doubles.set(id, d);
    for (const [token, s] of kept.s || []) { // the page was left while these were on their way
      if (sending.has(token)) continue; // this page's own: its answer is still awaited here
      const e = unsure.get(s.id);
      if (e) { e.extra = (e.extra || 0) + s.qty; e.seen = false; } // two of it may now land; the visitor must look again
      else unsure.set(s.id, { want: s.want, seen: false, qty: s.qty, extra: s.extra || 0 });
      doubles.delete(s.id); // a second copy could no longer be told from this add
    }
    for (const [id, e] of was) if (!unsure.has(id)) tell(id, e.qty); // brought back by the Back button: a later page has found it
  } catch { /* nothing kept */ }
}
recall();
const LOOKS = [4000, 12000, 30000, 60000]; // when the cart is read again by itself after such an add
const LIMIT = 8000; // a cart read that takes longer counts as "could not be read"
const POST_LIMIT = 20000; // an add with no answer by then is handled as "no answer" (it may still arrive)
/* While a late first request may still land, the cart is read again by itself, so the question comes even if the visitor
   stays on this page and goes straight on (the store's cart page, where checkout starts, also asks on arrival). */
const WATCH_LOOKS = [4000, 12000, 30000, 60000, 120000, 300000];
const watchLater = (id) => { for (const ms of WATCH_LOOKS) setTimeout(() => { if (doubles.has(id) && !busy) within(refresh(), LIMIT); }, ms); };
const within = (p, ms) => Promise.race([p, new Promise((r) => { setTimeout(() => r(null), ms); })]);
const arrived = (id, entry) => entry.want !== null && !!lines && (lines.get(id) || 0) >= entry.want;
/* An add of this option is confirmed. "keep" is what the cart held before it plus its quantity (null when not known):
   counted, not read afterwards, so a late first request that lands before the next read is not taken for part of it.
   If an earlier lost request of this option is still pending ("extra"), watch for it to land as a second copy. */
const afterLanding = (id, extra, keep) => {
  const d = doubles.get(id);
  if (extra && keep !== null) { doubles.set(id, { keep, extra, until: Date.now() + WATCH }); watchLater(id); }
  else if (d && keep !== null) d.keep = keep; // more of it added on purpose here: that is not a second copy
  else if (d) doubles.delete(id); // what the cart holds is not known: a second copy could not be told any more
  save();
};
let redrawing = false; // the cart page is being drawn anew: nothing is asked on the way out
let busy = 0; // an add is under way: its own item must not be mistaken for a second copy
function settle() {
  if (redrawing || busy || !lines || !doubles.size) return;
  for (const [id, d] of [...doubles]) {
    const q = lines.get(id) || 0;
    if (Date.now() > d.until || q < d.keep) { doubles.delete(id); continue; } // too late to tell, or the visitor took some out
    if (q < d.keep + d.extra) continue;
    if (staleCartPage() && !d.again) { d.again = 1; redrawing = true; save(); location.reload(); return; } // the list and total below still show one: drawn anew first, the question comes then
    doubles.delete(id);
    behind();
    toast(t(DOUBLE), [t("View cart"), "/cart"]); // once; the visitor decides
  }
  save();
}
/* The store's own cart page is drawn by the store: a number read later is not in its list or total until it is drawn again. */
const drawn = lines;
const staleCartPage = () => onCartPage() && lines !== drawn;
const onCartPage = () => typeof location !== "undefined" && /(^|\/)cart\/?$/.test(location.pathname || "");
/* The cart holds something the drawer does not show, and no "added" will tell it (part of an add went in, an earlier add turned
   up, a second copy landed): the drawer takes it in without opening (oldtheme.js). */
const behind = () => document.dispatchEvent(new CustomEvent("os26:cart-behind"));
/* "more": one of several options added together; only the last one is announced, so Check out is not offered while the rest are on their way. */
const landed = (handle, variantId, qty, cart, more) => {
  /* The drawer takes it in quietly at once: when a later one fails, nothing else would redraw it, and it would show the old
     items over a Check out that charges the new ones (gpt-review 12-23). */
  if (more) { behind(); return true; }
  /* The store's cart drawer slides in instead (oldtheme.js), unless a popup of ours is open. */
  if (!oldDrawerAnswers()) toast(t("Added to your cart."), [t("View cart"), "/cart"]);
  document.dispatchEvent(new CustomEvent("os26:cart-added", { detail: { handle, variantId, qty, cart } }));
  return true;
};
const notKnown = (say = UNSURE) => { if (say === EARLIER) behind(); toast(t(say), [t("View cart"), "/cart"]); return null; };
/* A click is answered by an earlier add only when both ask for the same quantity. Otherwise the cart holds another
   number than the one just chosen: nothing more is sent, and the visitor looks before paying. */
const answered = (entry, handle, variantId, qty, cart, more) => (entry.qty == null || entry.qty === qty ? landed(handle, variantId, qty, cart, more) : notKnown(EARLIER));
/* The item of an unconfirmed add turned up in the cart after all: say so (once), and show the new count. */
const lookLater = (handle, variantId, qty, entry) => {
  const id = String(variantId);
  for (const ms of LOOKS) setTimeout(async () => {
    if (unsure.get(id) !== entry || adding) return;
    const cart = await within(refresh(), LIMIT);
    if (cart && unsure.get(id) === entry && arrived(id, entry)) { if (found(id, entry)) notKnown(EARLIER); else landed(handle, variantId, qty, cart); } // others still to be added: a message, not the cart with its Checkout
  }, ms);
};
/* The visitor opens the cart (the link in the message, the cart in the header): from then on an unconfirmed option may be added again. */
const looked = () => { for (const entry of unsure.values()) entry.seen = true; save(); };
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("click", (e) => { const a = e.target?.closest?.("a[href]"); if (a && /^\/cart(\?|#|$)/.test(a.getAttribute("href"))) looked(); }, true);
}
/* A new page: the cart it was drawn with may already show a pending add (then it is no longer unsure), a second copy to
   take out, and on the cart page itself the visitor sees what is in the cart. */
for (const [id, entry] of [...unsure]) if (arrived(id, entry)) found(id, entry);
if (onCartPage()) looked();
save();
/* A first request that may still land as a second copy is watched on every page of the tab until its time is up, not
   only on the page where the item was added again: it can land after the visitor has gone on to the next page. */
function watchAll() {
for (const [id, d] of doubles) if (Date.now() <= d.until) for (const ms of WATCH_LOOKS) if (Date.now() + ms <= d.until + WATCH_LOOKS[0]) setTimeout(() => { if (doubles.get(id) === d && !busy && !adding) within(refresh(), LIMIT); }, ms);
/* Adds still unsure from an earlier page are looked for again here too (quietly: the number in the menu goes up when
   one lands, and the option can be added straight away again). */
for (const [id, entry] of unsure) for (const ms of LOOKS) setTimeout(async () => {
  if (unsure.get(id) !== entry || adding || busy) return;
  if (await within(refresh(), LIMIT) && unsure.get(id) === entry && arrived(id, entry)) { found(id, entry); if (staleCartPage()) location.reload(); else behind(); }
}, ms);
}
watchAll(); // and again when the Back button brings the page back (its own timers were for the entries it had then)
langReady().then(settle); // a question asked on arrival is asked in the visitor's language

/** Adds to the store's cart. Resolves true once the item is in the cart, false when the store refused it, and null when
    it could not be found out (the message then asks to look at the cart first).
    A clear answer of the store to the add request decides (added, or refused with a 4xx). When no such answer arrives
    (connection dropped, 5xx, time-out), the cart is read again and compared with what it held before: more of this
    option means added. Anything else is "not known", never "failed": the request may still be on its way, and a
    visitor told "failed" adds the item again and ends up with two. For the same reason the same option is then held
    back (see "unsure" above). What happens after the add (refreshing the number shown) never changes the result. */
async function add(handle, variantId, qty = 1, more = false) {
  if (isBooked(handle)) { window.location.assign(bookingUrl(handle)); return null; } // never in the cart without a booked time
  if (soon(handle)) return false; // not for sale yet: its buttons say so
  busy += 1;
  const going = put(handle, variantId, qty, more);
  document.dispatchEvent(new CustomEvent("os26:cart-adding", { detail: { done: going, more } })); // the drawer's Check out waits for it (oldtheme.js)
  try { return await going; } finally { busy -= 1; settle(); }
}
async function put(handle, variantId, qty, more) {
  const id = String(variantId);
  const before = unsure.get(id);
  if (before) { // an earlier add of this option has no known result yet: look at the cart before anything is sent
    const now = await within(refresh(), LIMIT);
    if (unsure.get(id) !== before) return before.qty == null || before.qty === qty ? true : notKnown(EARLIER); // found in the cart and announced meanwhile (lookLater)
    if (now && arrived(id, before)) { found(id, before); return answered(before, handle, variantId, qty, now, more); } // that add did arrive: this click is answered by it
    if (!now || !before.seen) return notKnown();
    unsure.delete(id); save(); // the visitor has opened the cart since, it can be read and does not hold the item: this is a new add
  }
  /* The earlier request(s) of this option may still land: carried along, so a second copy can be taken out (doubles). */
  const extra = before ? (before.qty || 0) + (before.extra || 0) : 0;
  const had = lines ? lines.get(id) || 0 : null;
  count += qty; emit(); // show it at once
  const mark = { qty, after: asked, in: false }; begun.add(mark);
  adding += 1;
  const token = `${Date.now()}-${(sent += 1)}`;
  sending.set(token, { id, want: had === null ? null : had + qty, qty, extra }); save(); // before it goes out (see "sending")
  let answer = null;
  let cart = null;
  try {
    /* The theme's gift script (onelaser-bfcm-gift.js) offers "mutate": the same request, after which it puts the free
       gifts that belong to a machine into the cart. Without it (script not loaded yet) the store adds them on the next page. */
    const send = window.OneLaserGiftCart?.mutate || ((url, options) => fetch(url, options));
    answer = await within(send("/cart/add.js", { method: "POST", headers: json, body: JSON.stringify({ items: [{ id: Number(variantId), quantity: qty, ...(noteOf(id) && { properties: { [NOTE]: noteOf(id) } }) }] }) }), POST_LIMIT); // no answer in time: as if none came
  } catch { /* no answer: handled below */ }
  adding -= 1;
  /* The record stays until what became of the add is known and written down in the same save (refused, added, or
     "unsure"): a reload while the cart is read back below must still find it. */
  const done = () => { sending.delete(token); };
  if (answer && !answer.ok && answer.status >= 400 && answer.status < 500) { // the store refused it (sold out, wrong quantity…)
    const e = await answer.json().catch(() => ({}));
    begun.delete(mark); count = Math.max(0, count - qty); emit();
    /* Asked for more than is left, the store may put in what it has and still answer with an error: read what went in. */
    const now = await within(refresh(), LIMIT), got = now && had !== null ? (lines.get(id) || 0) - had : 0;
    done(); save(); if ((got > 0 && got < qty) || (answer.status === 422 && usedUp(`${e.description || ""} ${e.message || ""}`, lines?.get(id) || 0))) short.set(id, lines?.get(id) || 0);
    if (got > 0) behind();
    if (got > 0 && got < qty) { toast(tf(SOME, { n: got, m: qty }), [t("View cart"), "/cart"]); return null; }
    toast(typeof e.description === "string" ? e.description : typeof e.message === "string" ? e.message : t(FAILED));
    return false;
  }
  if (!answer || !answer.ok) { // no answer, or an error on the way (5xx, time-out): the item may be in the cart anyway, so ask the store
    begun.delete(mark); count = Math.max(0, count - qty); emit();
    cart = await within(refresh(), LIMIT);
    if (!cart) lines = null; // what the cart holds is not known any more
    if (!cart || had === null || (lines.get(id) || 0) < had + qty) {
      const entry = { want: had === null ? null : had + qty, seen: false, qty, extra };
      unsure.set(id, entry); doubles.delete(id); done(); save(); // a second copy could no longer be told from this add
      lookLater(handle, variantId, qty, entry);
      return notKnown();
    }
  }
  mark.in = true; // a reading asked for from here on holds it
  if (!cart) cart = await within(refresh(), LIMIT);
  if (!cart) lines = null; // the item is in, but the number read earlier is now too low: never compare against it
  done(); short.delete(id);
  afterLanding(id, extra, had === null ? null : had + qty); // saves
  return landed(handle, variantId, qty, cart, more);
}
const gone = (id) => { const k = String(id); return short.has(k) && !(lines && (lines.get(k) || 0) < short.get(k)); }; // no more of this option to add
const nowCount = () => count;
export { add as addToShopCart, looked as cartLookedAt, gone, onArrival, holds as cartHolds, look as readCart, nowCount as cartCount }; // for scripts/check-shop-cart.mjs
guardPreorders(); // every pre-order line goes out with its note; a refused one says why
if (STORE_CART()) cartUx(add, { onArrival, refill: refillDrawer }); // says at once that an add or Check out is under way; before the next line, which presses another button
if (OLD_PAGE()) document.addEventListener("click", preorderWithExtras, true); // the ticked "Frequently bought together" items go with a pre-order
if (STORE_CART()) cartCosts(); // shipping and tax under the theme's own totals
bridgeOldTheme(() => { if (!adding) refresh(); }, add); // add: the drawer's own "Add" buttons use it too
/* The pre-order notes of the cart this page was drawn with (preorder.js). Later changes: costs.js. */
if (shopData().cart?.planned || (shopData().cart?.lines || []).some(([id]) => stockOf(id))) {
  within(refresh(), LIMIT).then((cart) => cart && settleNotes(cart)).then((done) => {
    if (!done?.changed) return;
    if (onCartPage()) window.location.reload(); // settled now: the page drawn anew finds nothing to change
    else refillDrawer();
  });
}
const noop = () => {};
const api = { items: [], picked: [], subtotal: 0, savings: 0, add, setQty: noop, clear: noop, toggle: noop, toggleAll: noop, clearPicked: noop };
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
const read = () => state;
/** How many of these options the cart holds (0 when the cart could not be read). */
const held = (ids) => ids.reduce((n, id) => n + (lines?.get(String(id)) || 0), 0);
/** Of one option: null when what the cart holds is not known. */
const holds = (id) => (lines ? lines.get(String(id)) || 0 : null);
/** Reads the cart again now; false when it could not be read. */
const look = async () => !!(await within(refresh(), LIMIT));
export const useShopCart = () => ({ ...api, held, holds, look, gone, onArrival, count: useSyncExternalStore(sub, read, read).count });
