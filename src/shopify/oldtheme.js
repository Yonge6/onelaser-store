/* The store's own cart: the theme's drawer on every page (on the redesign's pages snippets/os26-cart-drawer.liquid puts it there),
   the cart page, and the "Add to cart" of the pages that keep the old layout. This file keeps that cart and the new menu
   telling the same story. */
import { STORE_CART } from "./shop.js";
import { dialogOpen } from "../dialogs.js";
import { walletScript } from "./wallets.js";

const drawer = () => (STORE_CART() ? document.querySelector("cart-drawer") : null);
/* The old theme rewrites its cart icon after every change of the cart. On these pages that icon is a hidden stand-in
   with the same id (snippets/os26-chrome.liquid), which also opens the drawer when it is clicked (assets/cart-drawer.js). */
const oldIcon = () => document.getElementById("cart-icon-bubble");

/** True when adding from the new menu is answered by the old theme's cart drawer sliding in (so no message of ours is needed).
    Not while a popup of ours is open (the machine finder, the payment estimate): everything outside that popup cannot be
    clicked then (lib.js, refreshInert), the drawer included. The add is then answered by our own message inside the
    popup, and the drawer only takes the new contents without opening. */
export const oldDrawerAnswers = () => typeof drawer()?.renderContents === "function" && !dialogOpen();

/* The drawer's contents from the store, put in place without opening it: what its own renderContents does (assets/cart-drawer.js),
   minus the opening. */
function fillQuietly(d, sections) {
  if (typeof d.getSectionsToRender !== "function" || typeof d.getSectionInnerHTML !== "function") return;
  for (const s of d.getSectionsToRender()) {
    const el = s.selector ? document.querySelector(s.selector) : document.getElementById(s.id);
    if (el && typeof sections[s.id] === "string") el.innerHTML = d.getSectionInnerHTML(sections[s.id], s.selector);
  }
  d.querySelector(".drawer__inner")?.classList.remove("is-empty");
  d.classList.toggle("is-empty", !!d.querySelector(".drawer__inner-empty")); // emptied in another tab, or filled there
  d.querySelector("#CartDrawer-Overlay")?.addEventListener("click", () => d.close()); // the overlay was replaced with the contents
}

/** The cart symbol of the new menu: on an old page with a cart drawer it opens that drawer, as the old symbol did. */
export function openOldCart(e) {
  const icon = drawer() && oldIcon();
  if (!icon) return; // no drawer on this page (the cart page itself, or one of the redesign's pages): the link goes to the cart
  e.preventDefault();
  icon.click();
}

/* The order note of the drawer (theme setting "show cart note"). It is saved from here, not by the theme's <cart-note>, so we know
   whether what stands in the field has reached the store: another tab's note replaces it only then (gpt-review 12-23). */
let typed = null; // written here and not saved yet: { text, timer }
let saving = Promise.resolve();
const noteBox = (d) => d.querySelector('textarea[name="note"]');
const sameNote = (a, b) => String(a ?? "").replace(/\r\n/g, "\n").trim() === String(b ?? "").replace(/\r\n/g, "\n").trim();
function saveNote() {
  if (typed) clearTimeout(typed.timer);
  saving = saving.then(async () => { // one after the other: a slow, older save never lands on a newer one
    const mine = typed;
    if (mine && await ask("cart/update.js", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ note: mine.text }) }) && typed === mine) typed = null;
  });
  return saving;
}
function ownNote(d) {
  d.addEventListener("input", (e) => {
    if (e.target?.name !== "note") return;
    e.stopPropagation();
    if (typed) clearTimeout(typed.timer);
    typed = { text: e.target.value, timer: setTimeout(saveNote, 300) };
  }, true);
}
/** Draws the drawer anew; a note that is not saved yet stays as typed, with the cursor in it. */
function drawKeepingNote(d, draw) {
  const was = typed && noteBox(d), at = was && document.activeElement === was ? [was.selectionStart, was.selectionEnd] : null;
  draw();
  const box = typed && noteBox(d);
  if (!box) return;
  box.value = typed.text;
  if (at) { box.focus({ preventScroll: true }); box.setSelectionRange(...at); }
}

/* numbers of the drawer refreshes (bridgeOldTheme) */
let asked = 0, shown = 0, drawing = false;

/** Keeps both sides up to date. "refresh" reads the store's cart again for the new menu's count. */
/** refresh: re-read the cart; addToCart: cart.js's add (passed in, as cart.js loads this file). */
export function bridgeOldTheme(refresh, addToCart) {
  if (!STORE_CART()) return;
  // The old theme changed the cart (product page, drawer, cart page) → the count in the new menu.
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 150); };
  const icon = oldIcon();
  if (icon) new MutationObserver(soon).observe(icon, { childList: true, subtree: true, characterData: true });
  /* Each drawer refresh asked of the store gets a number, and an answer is put in the drawer only when it is newer than
     what the drawer already shows. Two adds in a row ask twice, and the answers may come back in the other order: the
     older one would otherwise put the drawer back to one item fewer than the cart holds. A change made by the old theme
     itself (it redraws the drawer with its own, newer answer) makes every answer still on its way too old as well;
     not when that change is announced while we are filling the drawer ourselves ("drawing"), which is no news.
     Kept by scripts/check-old-drawer.mjs. */
  if (typeof window.subscribe === "function") window.subscribe("cart-update", () => { if (!drawing) shown = asked; soon(); }); // assets/pubsub.js of the old theme
  // The new menu changed the cart (an "Add to cart" in the menu) → the old theme's drawer, or the cart page itself.
  document.addEventListener("os26:cart-added", (e) => { redrawn = redraw(e); });
  async function redraw(e) {
    if (document.querySelector("cart-items:not(cart-drawer-items)")) { window.location.reload(); return; } // the cart page lists the cart itself
    const d = drawer();
    if (typeof d?.renderContents !== "function") return;
    const quiet = dialogOpen(); // decided now, as the message was (oldDrawerAnswers): the popup may be closed by the time the store answers
    if (typed) await saveNote();
    const mine = (asked += 1);
    /* The item is in the cart; a drawer that cannot be redrawn would show the old items and total next to Check out.
       One more try at once, then the drawer is marked stale: open, the cart page takes over; closed, the cart symbol goes
       there. Kept by scripts/check-old-drawer.mjs. */
    const ask = askSections;
    walletScript();
    try {
      let sections = await ask();
      if (!sections) sections = await ask();
      if (!sections) { if (mine > shown) staleDrawer(d); return; }
      delete d.dataset.os26Stale;
      if (mine <= shown) return; // the drawer already shows a newer cart than this answer holds
      shown = mine;
      d.classList.remove("is-empty");
      drawing = true;
      try {
        drawKeepingNote(d, () => {
          if (quiet) fillQuietly(d, sections);
          else d.renderContents({ id: e.detail?.variantId, sections }); // the theme's own way of showing what was added
        });
      } finally { drawing = false; }
    } catch { if (mine > shown) staleDrawer(d); } // drawing it failed: the drawer may hold the old cart
  }
  // one of several options is in, the others are on their way: the drawer shows it without opening
  document.addEventListener("os26:cart-behind", () => {
    const d = drawer();
    if (!d) return;
    redrawn = refillDrawer().then(async (ok) => { if (!ok && !(await refillDrawer())) staleDrawer(d); });
    holdCheckout(drawnNow); // until then it shows fewer items than Check out would charge
  });
  drawerExtras(addToCart);
}

/** The drawer with the cart as it is now, not opened by it. True once it shows it (or something newer). */
export async function refillDrawer() {
  const d = drawer();
  if (!d) return false;
  if (typed) await saveNote();
  const mine = (asked += 1); // before asking: an answer that comes back late never covers a newer one
  const sections = await askSections();
  if (!sections) return false;
  if (mine <= shown) return true;
  shown = mine;
  delete d.dataset.os26Stale;
  drawing = true;
  try { drawKeepingNote(d, () => fillQuietly(d, sections)); } finally { drawing = false; }
  walletScript();
  return true;
}

/* No answer in this time counts as none: Check out is held meanwhile and must not wait for ever. */
const ANSWER = 8000;
async function ask(path, options) {
  let timer = 0;
  try {
    return await Promise.race([
      fetch(`${window.Shopify?.routes?.root || "/"}${path}`, options).then((r) => (r.ok ? r.json() : null)),
      new Promise((r) => { timer = setTimeout(() => r(null), ANSWER); }),
    ]);
  } catch { return null; } finally { clearTimeout(timer); }
}
/* No "Accept: application/json" here: asked that way, the store leaves the quick-pay buttons out of the drawer (measured 12-23). */
async function askSections() {
  const sections = await ask("?sections=cart-drawer,cart-icon-bubble", { cache: "no-store" });
  return typeof sections?.["cart-drawer"] === "string" ? sections : null;
}

/* Does the drawer show the store's cart? Line by line (key: option, plan and notes; quantity) and the total, as the drawer was
   drawn with them (snippets/os26-cart-pay.liquid): two items of the same price swapped in another tab leave the total as it is.
   The order note too, unless it is being written here. null = can't tell. */
async function drawerMatchesCart(d) {
  const drawn = d.querySelector("[data-os26-cart]")?.dataset.os26Cart;
  if (typeof drawn !== "string") return null;
  const cart = await ask("cart.js", { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!Array.isArray(cart?.items)) return null;
  const box = noteBox(d);
  return `${cart.items.map((i) => `${i.key}:${i.quantity}`).join(",")}|${cart.total_price}` === drawn && (!box || !!typed || sameNote(box.value, cart.note));
}
/* Check out is free only when the drawer is known to show the store's cart: when it does not, or nobody can tell, it is
   filled again; still not known, and the cart page takes over. */
async function makeSure(d) {
  if (typed) await saveNote();
  if ((await drawerMatchesCart(d)) === true) return;
  if (!(await refillDrawer()) || (await drawerMatchesCart(d)) !== true) staleDrawer(d);
}

/** The drawer's redraw after the latest add (done when the drawer shows the new cart, or was marked stale). */
let redrawn = Promise.resolve();
/* Waits for the latest one (another may start meanwhile); after 10 s without it the cart page takes over. */
async function drawnNow() {
  const d = drawer(), all = async () => { for (let r = null; r !== redrawn;) { r = redrawn; await r; } return true; };
  let timer = 0;
  const known = await Promise.race([all(), new Promise((f) => { timer = setTimeout(() => f(false), 10000); })]);
  clearTimeout(timer);
  if (!known && d) staleDrawer(d);
}
/** Check out, the quick-pay buttons, View cart and the item quantities of the drawer are held while job() runs. */
let holding = 0;
async function holdCheckout(job) {
  const d = drawer();
  if (!d) return;
  holding += 1;
  d.classList.add("os26-adding");
  try { await job(); } finally {
    holding -= 1;
    if (!holding) d.classList.remove("os26-adding");
  }
}
const CART_URL = () => window.Shopify?.routes?.cart_url || window.routes?.cart_url || "/cart";
/* The drawer could not be redrawn after an add: it would show the old items and total. */
function staleDrawer(d) {
  d.dataset.os26Stale = "1";
  if (d.classList.contains("active")) window.location.assign(CART_URL());
}

/* The drawer's own additions (snippets/os26-cart-*.liquid, scripts/cart-drawer-snippets.mjs).
   - Its heading says "Added to your cart" when it opens after an add (it is then filled by renderContents, whoever added:
     the product page, the new menu, its own Add buttons) and "Your cart" when opened from the cart symbol.
   - "Add" in its "Pairs well with it" list adds that item, and the drawer is redrawn as after any add from the new menu. */
function drawerExtras(addToShopCart) {
  const d = drawer();
  if (!d) return;
  const mark = (on) => d.classList.toggle("os26-added", on);
  const wrap = () => {
    const own = d.renderContents;
    if (typeof own !== "function" || own.os26) return;
    const wrapped = function (state) { mark(true); return own.call(this, state); };
    wrapped.os26 = true;
    d.renderContents = wrapped;
  };
  wrap();
  window.customElements?.whenDefined?.("cart-drawer").then(wrap);
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("#cart-icon-bubble")) return;
    if (d.dataset.os26Stale) { e.preventDefault(); e.stopPropagation(); window.location.assign(CART_URL()); return; } // its items are out of date
    mark(false);
  }, true);
  /* "Add" goes through the same add as the rest of the redesign (cart.js): an add whose answer is lost is looked up in
     the cart before anything is sent again, so a second press never puts the item in twice. Added → "os26:cart-added"
     redraws the drawer; refused or not known → cart.js says so and the button can be pressed again. */
  /* While such an add runs, Check out, the quick-pay buttons, View cart and the item quantities are held
     ("os26-adding"): checking out then could leave the item out, or charge a total the drawer does not show yet.
     Released once the store has answered and the drawer shows the store's cart (makeSure: compared with /cart.js; if
     not, the drawer is filled again, and if it still differs the cart page takes over), or the add is refused / not
     known. Kept by scripts/check-old-drawer.mjs. */
  const HELD = '[name="checkout"], .os26-cd-wallets, .cart__dynamic-checkout-buttons, .os26-cd-view, quantity-input, cart-remove-button';
  const hold = (e) => {
    if (!holding || !e.target.closest?.(HELD) && !(e.type === "submit" && e.target.id === "CartDrawer-Form")) return;
    e.preventDefault(); e.stopPropagation();
  };
  for (const type of ["click", "submit"]) d.addEventListener(type, hold, true);
  ownNote(d);
  /* Any add of ours, wherever it was pressed: the drawer can be opened from the header while it is on its way. Of several added
     one after the other each is on its way before the one before it is let go (that waits for a redraw), so Check out is held from
     the first to the last; then the drawer is compared with the store's cart (gpt-review 12-23). swap.js tells of its adds, which
     end with the theme's own add of the machine, in the same way. */
  document.addEventListener("os26:cart-adding", (e) => {
    const { done, more } = e.detail;
    holdCheckout(async () => {
      await Promise.resolve(done).catch(() => null);
      await drawnNow();
      if (more) await makeSure(d);
    });
  });
  d.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-os26-pair]");
    if (!b || b.getAttribute("aria-busy") === "true") return undefined;
    b.setAttribute("aria-busy", "true");
    return holdCheckout(async () => {
      const ok = typeof addToShopCart === "function" ? await addToShopCart(b.dataset.os26Handle || "", Number(b.dataset.os26Pair), 1).catch(() => null) : null;
      if (ok === true) { // wait for the redraw the "os26:cart-added" of this add started
        await drawnNow();
        if (!d.dataset.os26Stale) await makeSure(d); // a quantity change of the theme may have crossed the add
      }
      else if (b.isConnected) b.removeAttribute("aria-busy");
    });
  });
  /* The cart may have been changed in another tab: coming back to this one, the drawer is compared with the store's cart and
     filled again when it is behind. Check out waits for that (gpt-review 12-21). */
  document.addEventListener("visibilitychange", () => (document.visibilityState === "visible" && d.querySelector("#CartDrawer") ? holdCheckout(() => makeSure(d)) : undefined));
  /* The phone bar's total is drawn with the drawer; some of the theme's own redraws replace only the items and the
     footer, so it takes the footer's total whenever the drawer changes. */
  const sync = () => {
    const from = d.querySelector(".os26-cost-total:not(.os26-cost-asking) b") || d.querySelector(".drawer__footer .totals__total-value"); // with shipping, when the store gave it (costs.js)
    const to = d.querySelector(".os26-cd-bar-total b");
    if (from && to && to.textContent !== from.textContent.trim()) to.textContent = from.textContent.trim();
  };
  if (typeof MutationObserver === "function") new MutationObserver(sync).observe(d, { childList: true, subtree: true, characterData: true });
}
