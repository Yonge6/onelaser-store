/* From "Add to cart" to checkout on the old theme's pages (the user, 12-21: "加载很久…没有加载提示", "整个购物车结算你都优化下").
   - Every add button and Check out say at once that they are working, and an add button cannot be pressed twice.
   - A machine with no free gift goes to the cart without the gift script's extra reads (onelaser-bfcm-gift.js "mutate").
   - A pre-order in the cart says when it ships, in the words of the pre-order campaign.
   - On a phone the cart page keeps the total and Check out at the bottom while the page's own button is out of view.
   - An empty cart leads somewhere: machines, accessories, materials.
   Kept by scripts/check-cart-ux.mjs. */
import { t, tf } from "../i18n.js";
import { PAGES, oldPageKey } from "./pagetext.js";
import { COLLECTION_URL, shopAsset } from "./shop.js";

const ADDS = '#spb__pre-order-button, product-form button[name="add"], .os26-bar-buy';
const OUTS = 'button[name="checkout"], a[href="/checkout"]';
const own = () => !!PAGES[oldPageKey()]; // a page without a word list stays English, our words on it too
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
  let working = false;
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(ADDS);
    if (!b) return;
    if (working) { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } return; } // the apps press the button again themselves: those go through
    if (b.disabled || (b.id !== "spb__pre-order-button" && b.getAttribute("aria-disabled") === "true")) return;
    withoutGiftReads(window.OneLaserGiftCart, (url, o) => window.fetch(url, o));
    working = true;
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
      const done = (!open && drawer?.classList.contains("active")) || (sent && !loading) || (err && Date.now() - t0 > 600) || Date.now() - t0 > 25000;
      if (!done) return;
      clearInterval(look);
      working = false;
      all.forEach(idle);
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

/** "Ships within 30 business days", from the plan's description (the app keeps its delivery message there). */
export function shipsOf(item) {
  const plan = item?.selling_plan_allocation?.selling_plan;
  if (!plan) return null;
  return (/"deliveryMessage":"((?:[^"\\]|\\.)*)"/.exec(plan.description || "")?.[1] || "").trim();
}
/** That message in the page's language when it is the usual one; any other stays as the campaign has it. */
export function shipWords(msg, sayf = tf) {
  const m = /^Ships within (\d+) business days\.?$/i.exec(msg);
  return m ? sayf("Ships within {n} business days", { n: m[1] }) : msg;
}

/** Marks the pre-orders among the drawn lines (they are drawn in the cart's order). Written in English like the rest of
    these pages: pagetext.js puts it in the visitor's language, and follows a change of it. */
export function markPreorders(cart) {
  expressRow(); // the foot is drawn anew with the lines
  (cart.items || []).forEach((item, i) => {
    const ships = shipsOf(item);
    if (ships === null) return;
    for (const row of [document.getElementById(`CartItem-${i + 1}`), document.getElementById(`CartDrawer-Item-${i + 1}`)]) {
      if (!row || row.querySelector(".os26-pre")) continue;
      const old = [...row.querySelectorAll("p.product-option")].find((x) => x.textContent.trim()); // the plan's bare name (options and prices are not a p)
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

/* Express pay with a pre-order in the cart (the user, 12-21: "下面加上那4个快速结算按钮"). The store draws no express buttons
   on the cart then (its component comes with wallet-configs="[]"), but its checkout page offers these four at the top
   (seen 12-21; Amazon Pay is not among them). So ours lead there, through the page's own Check out, and say so. */
export const EXPRESS = [["shop-pay", "Shop Pay"], ["paypal", "PayPal"], ["apple-pay", "Apple Pay"], ["google-pay", "Google Pay"]];
export function expressRow() {
  for (const none of document.querySelectorAll('shopify-accelerated-checkout-cart[has-selling-plan][wallet-configs="[]"]')) {
    const place = none.closest(".additional-checkout-buttons");
    const foot = place?.closest("cart-drawer, #main-cart-footer"); // in the drawer one short row, no words (the user, 12-21)
    if (!foot || foot.querySelector(".os26-express")) continue;
    const row = document.createElement("div");
    row.className = "os26-express";
    const p = document.createElement("p");
    p.textContent = "Or pay faster on the checkout page";
    row.append(p);
    for (const [file, name] of EXPRESS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `os26-express-${file}`;
      b.setAttribute("aria-label", name);
      const i = document.createElement("img");
      i.src = shopAsset(`pay/${file}.svg`);
      i.alt = "";
      b.append(i);
      const rest = file === "shop-pay" ? name.slice(5) : file === "paypal" ? name : ""; // these two logo files hold only part of the name
      if (rest) { const s = document.createElement("span"); s.textContent = rest; b.append(s); }
      b.addEventListener("click", () => foot.querySelector('button[name="checkout"]')?.click());
      row.append(b);
    }
    place.before(row);
  }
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
    const all = foot.querySelector(".os26-cost-total b"), goods = foot.querySelector(".totals__total-value");
    if (bar.dataset.all !== String(!!all)) { bar.dataset.all = String(!!all); bar.querySelector("small").textContent = all ? "Total before tax" : "Items total"; }
    bar.querySelector("b").textContent = (all || goods)?.textContent.trim() || "";
    const on = !empty && !seen;
    bar.classList.toggle("on", on);
    document.documentElement.classList.toggle("os26-paybar-on", on);
  };
  const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; draw(); });
  const main = foot.querySelector("#checkout");
  if (main) io.observe(main);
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

export function cartUx() {
  addFeedback();
  checkoutFeedback();
  if (document.getElementById("main-cart-footer")) { payBar(); emptyCart(); expressRow(); }
}
