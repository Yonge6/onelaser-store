/* From "Add to cart" to checkout on the old theme's pages (the user, 12-21: "加载很久…没有加载提示", "整个购物车结算你都优化下").
   - Every add button and Check out say at once that they are working, and an add button cannot be pressed twice.
   - A machine with no free gift goes to the cart without the gift script's extra reads (onelaser-bfcm-gift.js "mutate").
   - A pre-order in the cart says when it ships, in the words of the pre-order campaign.
   - On a phone the cart page keeps the total and Check out at the bottom while the page's own button is out of view.
   - An empty cart leads somewhere: machines, accessories, materials.
   Kept by scripts/check-cart-ux.mjs. */
import { t, tf } from "../i18n.js";
import { spoken } from "./pagetext.js";
import { NOTE, planWords } from "./preorder.js";
import { previewBar } from "./preview.js";
import { COLLECTION_URL } from "./shop.js";
import { drawTurn, swaps } from "./swap.js";

const ADDS = '#spb__pre-order-button, product-form button[name="add"], .os26-bar-buy';
const OUTS = 'button[name="checkout"], a[href="/checkout"]';
const own = spoken; // a page without a word list stays English, our words on it too
const say = (s) => (own() ? t(s) : s);

/** The button shows a turning ring and what is going on, over its own words (they are the theme's or an app's). */
export function busy(btn, words) {
  if (btn.querySelector(":scope > .os26-busy-in")) return;
  const s = document.createElement("span");
  s.className = "os26-busy-in";
  s.setAttribute("role", "status");
  s.textContent = words;
  btn.classList.add("os26-busy");
  btn.append(s);
}
export function idle(btn) {
  btn.classList.remove("os26-busy");
  btn.querySelector(":scope > .os26-busy-in")?.remove();
}

/* The gift script reads the cart before and after every add. An item that brings no gift changes none, so its add goes
   straight to the store; at checkout the script looks at the gifts again anyway (its guardCheckout). */
export function withoutGiftReads(gifts, send) {
  if (!gifts || gifts.os26 || typeof gifts.mutate !== "function" || typeof gifts.qualifies !== "function") return;
  const full = gifts.mutate;
  gifts.os26 = true;
  gifts.mutate = (url, o) => {
    const id = /\/cart\/add(\.js)?(\?|$)/.test(String(url)) && typeof FormData !== "undefined" && o?.body instanceof FormData ? o.body.get("id") : null;
    return id && !gifts.qualifies(id) ? send(url, o) : full(url, o);
  };
}

function addFeedback() {
  let working = false, stopped = false;
  document.addEventListener("os26:add-stopped", () => { stopped = true; }); // something ticked did not go in (swap.js)
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(ADDS);
    if (!b) return;
    if (working) { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } return; } // the apps press the button again themselves: those go through
    if (b.disabled || (b.id !== "spb__pre-order-button" && b.getAttribute("aria-disabled") === "true")) return;
    withoutGiftReads(window.OneLaserGiftCart, (url, o) => window.fetch(url, o));
    working = true; stopped = false;
    const all = [...document.querySelectorAll(ADDS)];
    const drawer = document.querySelector("cart-drawer");
    const real = document.querySelector('product-form button[name="add"]');
    const open = drawer?.classList.contains("active");
    all.forEach((x) => busy(x, say("Adding…")));
    const t0 = Date.now();
    let sent = false;
    const look = setInterval(() => {
      const loading = real?.classList.contains("loading");
      sent ||= loading;
      const err = document.querySelector(".product-form__error-message-wrapper:not([hidden]) .product-form__error-message")?.textContent.trim();
      const done = stopped || (!open && drawer?.classList.contains("active")) || (sent && !loading) || (err && Date.now() - t0 > 600) || Date.now() - t0 > 25000;
      if (!done) return;
      clearInterval(look);
      working = false;
      all.forEach(idle);
      if (err && !stopped) document.dispatchEvent(new CustomEvent("os26:machine-refused"));
      if (err) real?.removeAttribute("aria-disabled"); // the theme locks its button after any refusal: a second press did nothing
    }, 120);
  }, true);
}

/* Check out: the store's page takes a moment, and the apps look at the cart first. The buttons stay usable: an app may ask something. */
function checkoutFeedback() {
  let off = 0;
  const clear = () => { clearTimeout(off); document.querySelectorAll(OUTS).forEach(idle); };
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(OUTS);
    if (!b || b.disabled || !b.closest("cart-drawer, #main-cart-footer, .os26-paybar")) return;
    busy(b, say("Opening checkout…"));
    clearTimeout(off);
    off = setTimeout(clear, 10000);
  }, true);
  window.addEventListener("pageshow", (e) => { if (e.persisted) clear(); });
  document.querySelectorAll("#cart-errors, #CartDrawer-CartErrors").forEach((el) => new MutationObserver(clear).observe(el, { childList: true, characterData: true, subtree: true }));
}

/** "Ships within 30 business days": the line's note (preorder.js), or for a cart from before 12-21 the plan's description. */
export function shipsOf(item) {
  const note = item?.properties?.[NOTE];
  if (note) return note === "Yes" ? "" : note;
  const plan = item?.selling_plan_allocation?.selling_plan?.description || "";
  if (!/"displayCondition":/.test(plan)) return null; // none, or a subscription
  const words = planWords(plan);
  return words === "Yes" ? "" : words;
}
/** That message in the page's language when it is the usual one; any other stays as the campaign has it. */
export function shipWords(msg, sayf = tf) {
  const m = /^Ships within (\d+) business days\.?$/i.exec(msg);
  if (m) return sayf("Ships within {n} business days", { n: m[1] });
  const part = /^(\d+) of (\d+), ships within (\d+) business days\.?$/i.exec(msg);
  return part ? sayf("{wait} of {all}, ships within {n} business days", { wait: part[1], all: part[2], n: part[3] }) : msg;
}

/** Marks the pre-orders among the drawn lines (they are drawn in the cart's order). Written in English like the rest of
    these pages: pagetext.js puts it in the visitor's language, and follows a change of it. */
export function markPreorders(cart) {
  (cart.items || []).forEach((item, i) => {
    const ships = shipsOf(item);
    if (ships === null) return;
    for (const row of [document.getElementById(`CartItem-${i + 1}`), document.getElementById(`CartDrawer-Item-${i + 1}`)]) {
      if (!row || row.querySelector(".os26-pre")) continue;
      const old = [...row.querySelectorAll(".product-option")].find((x) => x.querySelector("dt")?.textContent.trim().startsWith(NOTE)) // the note as the theme writes it
        || [...row.querySelectorAll("p.product-option")].find((x) => x.textContent.trim()); // the plan's bare name (options and prices are not a p)
      const p = document.createElement("p");
      p.className = "os26-pre";
      const tag = document.createElement("b");
      tag.textContent = "Pre-order";
      p.append(tag);
      if (ships) p.append(` ${ships}`);
      if (old) old.replaceWith(p); else row.querySelector(".cart-item__details")?.append(p);
    }
  });
}

/* The cart page on a phone. */
function payBar() {
  const foot = document.getElementById("main-cart-footer");
  if (!foot || !("IntersectionObserver" in window)) return;
  const bar = document.createElement("div");
  bar.className = "os26-paybar";
  bar.innerHTML = '<span><small></small><b></b></span><button type="submit" form="cart" name="checkout" class="cart__checkout-button button">Check out</button>';
  document.body.append(bar);
  let seen = true;
  const draw = () => {
    const empty = !!document.querySelector("cart-items.is-empty") || !document.querySelector("#main-cart-items .cart-item");
    const all = foot.querySelector(".os26-cost-total:not(.os26-cost-asking) b"), goods = foot.querySelector(".totals__total-value");
    if (bar.dataset.all !== String(!!all)) { bar.dataset.all = String(!!all); bar.querySelector("small").textContent = all ? "Total before tax" : "Items total"; }
    bar.querySelector("b").textContent = (all || goods)?.textContent.trim() || "";
    bar.querySelector("button").disabled = !!foot.querySelector("#checkout")?.disabled; // while the page holds its own button, this one too
    const on = !empty && !seen;
    bar.classList.toggle("on", on);
    document.documentElement.classList.toggle("os26-paybar-on", on);
  };
  const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; draw(); }, { rootMargin: `0px 0px -${previewBar()}px` });
  const main = foot.querySelector("#checkout");
  if (main) io.observe(main);
  if (main) new MutationObserver(draw).observe(main, { attributes: true, attributeFilter: ["disabled"] });
  new MutationObserver(draw).observe(foot, { childList: true, subtree: true });
  const items = document.querySelector("cart-items");
  if (items) new MutationObserver(draw).observe(items, { attributes: true, attributeFilter: ["class"] });
}

function emptyCart() {
  const box = document.querySelector("cart-items .cart__warnings");
  if (!box || box.querySelector(".os26-empty")) return;
  const nav = document.createElement("nav");
  nav.className = "os26-empty";
  const link = (href, words, main) => { const a = document.createElement("a"); a.href = href; a.textContent = words; if (main) a.className = "main"; nav.append(a); };
  link(COLLECTION_URL.machines, "Shop machines", true);
  link(COLLECTION_URL.accessories, "Accessories");
  link(COLLECTION_URL.materials, "Materials");
  const go = box.querySelector(".cart__empty-text + a.button");
  if (go) go.replaceWith(nav); else box.append(nav);
}

/* A line between Check out and the store's express buttons (the user, 12-21: "需要加一个提示可以快捷支付"); the drawer has its own
   in the "pay" snippet. cart.css hides it when the store draws none. */
function expressWords() {
  const box = document.querySelector("#main-cart-footer .cart__dynamic-checkout-buttons");
  if (!box || box.querySelector(".os26-or")) return;
  const p = document.createElement("p");
  p.className = "os26-or";
  p.textContent = "Or pay faster with";
  box.prepend(p);
}

/* "Pairs well with your machine" on the cart page too (the user, 12-21: "像侧面购物车一样，继续推荐商品加购"): the drawer's own list
   (snippets/os26-cart-pairs.liquid, drawn on this page for this cart), so both always offer the same. Beside the summary
   on a computer, under it on a phone. An add draws the page anew (oldtheme.js). add: the store's add of cart.js. */
function pairsOnPage(add) {
  const from = document.querySelector("cart-drawer .os26-cd-pairs"), form = document.querySelector("cart-items form#cart"), foot = document.getElementById("main-cart-footer");
  if (!from || !form || !foot || document.querySelector("cart-items.is-empty")) return;
  const box = from.cloneNode(true);
  box.className = "os26-pairs";
  for (const i of box.querySelectorAll("img")) { i.removeAttribute("srcset"); i.src = i.src.replace(/width=\d+/, "width=360"); }
  drawTurn(box, "page"); // three of each kind
  const phone = window.matchMedia("(max-width: 989px)");
  const place = () => (phone.matches ? foot : form).after(box);
  place();
  phone.addEventListener("change", place);
  const list = document.querySelector("cart-items"); // the last item taken out: nothing to go with it
  new MutationObserver(() => { box.hidden = list.classList.contains("is-empty"); }).observe(list, { attributes: true, attributeFilter: ["class"] });
  box.addEventListener("click", async (e) => {
    const b = e.target.closest?.("[data-os26-pair]");
    if (!b || box.dataset.busy) return; // one at a time: the page is drawn anew after it
    box.dataset.busy = "1";
    busy(b, say("Adding…"));
    const ok = await Promise.resolve(add(b.dataset.os26Handle || "", Number(b.dataset.os26Pair), 1)).catch(() => null);
    if (ok === true) return;
    delete box.dataset.busy;
    idle(b);
  });
}

/** Affirm shows a monthly figure and its own popup up to $20,000. Above that the drawer's line opens our ways-to-pay popup,
    with the cart's amount (the user, 12-21: "需要保留 可以点击，点击弹窗"). */
export function payOverTime(e) {
  const line = e.target.closest?.("[data-os26-fin]");
  if (!line || e.target.closest(".affirm-modal-trigger") || line.querySelector(".affirm-modal-trigger")) return; // Affirm's own popup
  // until the page script works (class os26-on) nobody listens for the popup: the link leads to the financing page as before
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !document.documentElement.classList.contains("os26-on")) return;
  e.preventDefault();
  window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "financing", amount: Number(line.dataset.os26Fin) / 100 } }));
}

/** "Get a quote" in the drawer and on the cart page: the written quote for what is in the cart (src/components/Quote.jsx). Asked for before
    the page script works, it is kept and opens then (early.js). */
export function quoteCart(e) {
  if (!e.target.closest?.('[data-os26-quote="cart"]') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "quote", from: "cart" } }));
}

/** cart: { onArrival, refill }, how cart.js tells of a late add and draws the drawer anew. */
export function cartUx(add, cart) {
  document.addEventListener("click", payOverTime);
  document.addEventListener("click", quoteCart);
  addFeedback();
  checkoutFeedback();
  if (document.getElementById("main-cart-footer")) { payBar(); emptyCart(); expressWords(); pairsOnPage(add); }
  swaps(add, cart); // after addFeedback: it hears the click first
}
