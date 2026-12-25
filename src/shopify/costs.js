/* Shipping and sales tax under the cart's total (the user, 12-20: "运费和税没有看见有展示"): on the store's cart page, in
   the store's cart drawer, which every page has (oldtheme.js).
   - Shipping is the store's own answer for these items, never a figure kept here, asked with a cart made only for the
     question (Storefront API). NEVER ask with the buyer's cart (/cart/shipping_rates.json): the address asked about stays
     on that cart, and one the store does not ship to empties it and makes every later add "already sold out" (it
     happened to the user, 12-21).
   - The store charges the same in all lower 48 states (checked in 11 of them, 12-20), so one address there stands for
     all; Alaska, Hawaii and the territories get no rate and are quoted by phone, as the machine pages say.
   - Sales tax needs the buyer's address, and the store gives it only at checkout: it is named, with no figure.
   - No answer, or a cart in another currency than the page: "Calculated at checkout", and no total of ours.
   The theme's own total stays as it is, a figure the drawer is checked against (oldtheme.js, drawerMatchesCart): it is
   shown as "Items total" and ours goes under it. Kept by scripts/check-cart-costs.mjs. */
import { onLang, t, tf } from "../i18n.js";
import { spoken } from "./pagetext.js";
import { cur, shopData } from "./shop.js";
import { settleNotes } from "./preorder.js";
import { markPreorders } from "./cartux.js";
import { refillDrawer } from "./oldtheme.js";

const WHERE = { countryCode: "US", provinceCode: "CA", zip: "90001" };
const ASK = `fragment D on Cart { deliveryGroups(first: 20, withCarrierRates: true) { nodes { deliveryOptions { estimatedCost { amount currencyCode } } } } }
mutation ($lines: [CartLineInput!]!, $codes: [String!], $to: [CartSelectableAddressInput!]) { cartCreate(input: { lines: $lines, discountCodes: $codes, delivery: { addresses: $to } }) { cart { id cost { subtotalAmount { amount } } discountAllocations { discountedAmount { amount } } ...D @defer } userErrors { message } warnings { message } } }`;
const API = "/api/2026-10/graphql.json";
const KEEP = 10 * 60 * 1000;
const KEY = "os26-cart-shipping";
const root = () => window.Shopify?.routes?.root || "/";
const json = { Accept: "application/json" };
export const PHONE = "(626) 800-4130";

const codesOf = (cart) => (cart.discount_codes || []).filter((d) => d.applicable !== false && d.code).map((d) => d.code);
/** What the shipping of a cart depends on: its lines, and what they cost now. A discount can take a cart below the
    free-shipping line without a change to its lines (gpt-review 12-21, blocked). */
export const cartKey = (cart) => [(cart.items || []).map((i) => `${i.variant_id}x${i.quantity}p${i.selling_plan_allocation?.selling_plan?.id || ""}`).sort().join(","), cart.total_price, cart.currency || "", codesOf(cart).sort().join(",")].join("|");

const known = new Map(); // cart key → { cents, at }
try { for (const [k, v] of JSON.parse(sessionStorage.getItem(KEY) || "[]")) known.set(k, v); } catch { /* blocked */ }

/** The deliveries (shipments) in the store's answer, which comes in parts: the rates follow the cart. */
export function groupsIn(text) {
  const found = [];
  found.goods = null; // what the items cost in that cart (cents), after its discounts
  found.warned = false; // the store changed something: a code refused, an item dropped
  const cents = (m) => Math.round(Number(m?.amount) * 100);
  const look = (v) => {
    if (!v || typeof v !== "object") return;
    if (v.cost?.subtotalAmount) found.goods = cents(v.cost.subtotalAmount) - (v.discountAllocations || []).reduce((n, d) => n + cents(d.discountedAmount), 0);
    if (v.warnings?.length || v.userErrors?.length) found.warned = true;
    if (Array.isArray(v.deliveryGroups?.nodes)) found.push(...v.deliveryGroups.nodes);
    else Object.values(v).forEach(look);
  };
  for (const line of text.split(/\r?\n/)) if (line.startsWith("{")) { try { look(JSON.parse(line)); } catch { /* not a whole part */ } }
  return found;
}
/** Their cost together (cents): the cheapest option of each, the one checkout starts with. null when one has no rate. */
export function costOf(groups, currency = cur()) {
  let sum = 0;
  for (const g of groups) {
    const all = (g.deliveryOptions || []).filter((o) => o.estimatedCost?.currencyCode === currency && o.estimatedCost.amount != null && o.estimatedCost.amount !== "") // no price is not "free"
      .map((o) => Math.round(Number(o.estimatedCost.amount) * 100)).filter((n) => Number.isFinite(n) && n >= 0);
    if (!all.length) return null;
    sum += Math.min(...all);
  }
  return groups.length ? sum : null;
}

/** Shipping of a cart (/cart.js) to the lower 48, in cents; null when the store does not say. */
export async function shippingOf(cart) {
  if (cart.currency && cart.currency !== cur()) return null; // the prices on this page are in another currency
  if (cart.requires_shipping === false) return 0;
  if (shopData().signedIn) return null; // a customer may ship free where nobody else does, and the question cannot tell (gpt-review 12-21, blocked)
  const key = cartKey(cart);
  const had = known.get(key);
  if (had && Date.now() - had.at < KEEP) return had.cents;
  try {
    const lines = cart.items.map((i) => {
      const plan = i.selling_plan_allocation?.selling_plan?.id;
      return { merchandiseId: `gid://shopify/ProductVariant/${i.variant_id}`, quantity: i.quantity, ...(plan && { sellingPlanId: `gid://shopify/SellingPlan/${plan}` }) };
    });
    const r = await fetch(API, { // "omit": no cookie goes out or comes back, so the buyer's own cart is not part of it
      method: "POST", credentials: "omit", cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "multipart/mixed; deferSpec=20220824, application/json" },
      body: JSON.stringify({ query: ASK, variables: { lines, codes: codesOf(cart), to: [{ selected: true, oneTimeUse: true, address: { deliveryAddress: WHERE } }] } }),
    });
    const groups = r.ok ? groupsIn(await r.text()) : null;
    /* The cart of the question is nobody's: a discount only this buyer gets (a member's price) is not in it, and its
       rate may be another. Unless its items cost exactly what this cart's cost, the figure is left to checkout
       (gpt-review 12-21, blocked). */
    const cents = groups && !groups.warned && groups.goods === cart.total_price ? costOf(groups) : null;
    if (cents == null) return null;
    known.set(key, { cents, at: Date.now() });
    try { sessionStorage.setItem(KEY, JSON.stringify([...known].slice(-5))); } catch { /* full or blocked */ }
    return cents;
  } catch { return null; }
}

export const money = (cents) => "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The lines to show. ship: cents, null (the store does not say) or undefined (still asking). say: the page's words. */
export function costLines(cart, ship, say = t, sayf = tf) {
  const digital = cart.requires_shipping === false;
  const at = say("Calculated at checkout");
  return {
    asking: ship === undefined, // the store has not answered yet: both figures wait in place (rows below), the total line does not come and go
    free: ship === 0 && !digital, // said in green everywhere (the user, 12-23)
    shipping: ship === undefined ? "…" : digital ? say("No shipping needed") : ship == null ? at : ship ? money(ship) : say("Free"),
    where: digital || ship == null ? "" : say("Lower 48 states"),
    tax: say("Added at checkout"),
    total: ship == null ? null : money(cart.total_price + ship),
    note: digital ? "" : sayf("Outside the lower 48? Call {phone} for a shipping quote.", { phone: PHONE }),
  };
}

/* ---------- the old theme's cart page and drawer ---------- */
const FOOTS = "#main-cart-footer .js-contents, cart-drawer .cart-drawer__footer";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const WAIT = '<i class="os26-cost-wait" aria-hidden="true"></i>';
function rows(cart, ship, say, sayf) {
  const l = costLines(cart, ship, say, sayf);
  /* While the store is asked (about 2 s after a changed quantity) a moving block stands where each figure will be: the
     total line left and came back before, and the lines under it jumped twice (seen on a phone, 12-24). */
  const row = (k, name, sub, v, green) => `<p class="os26-cost${k}"><span>${esc(name)}${sub ? ` <small>${esc(sub)}</small>` : ""}</span><b${green ? ' class="os26-free"' : ""}>${v === WAIT ? WAIT : esc(v)}</b></p>`;
  return row("", say("Shipping"), l.asking ? "" : l.where, l.asking ? WAIT : l.shipping, l.free) + row("", say("Sales tax"), say("varies by state"), l.tax)
    + (l.asking && cart.requires_shipping !== false ? row(" os26-cost-total os26-cost-asking", say("Total before tax"), "", WAIT) : l.total ? row(" os26-cost-total", say("Total before tax"), "", l.total) : "")
    + (l.note ? `<small class="os26-cost-note">${esc(l.note)}</small>` : "");
}

/** Draws the lines whenever the theme redraws its totals. */
export function cartCosts() {
  const d = document.querySelector("cart-drawer");
  const page = document.getElementById("main-cart-footer");
  if (!d && !page) return;
  // our words follow the page: a page without a word list stays English (pagetext.js), so these lines do too
  const own = spoken();
  const say = (s) => (own ? t(s) : s);
  const sayf = (s, v) => (own ? tf(s, v) : s.replace(/\{(\w+)\}/g, (_, k) => v[k]));
  const open = (foot) => !d || !d.contains(foot) || d.classList.contains("active"); // a closed drawer asks the store nothing
  const feet = () => [...document.querySelectorAll(FOOTS)].filter((f) => f.querySelector(".totals__total-value") && open(f));
  const same = (f, cart) => Number((f.querySelector(".totals__total-value")?.textContent || "").replace(/\D/g, "")) === cart.total_price;
  let last = 0;
  let shown = null;
  const put = (foot, cart, ship) => {
    let box = foot.querySelector(".os26-costs");
    if (!box) {
      box = document.createElement("div");
      box.className = "os26-costs";
      const value = foot.querySelector(".totals__total-value");
      const name = document.createElement("p");
      name.className = "os26-cost-items";
      value.before(name);
      for (const p of ["font-size", "line-height", "font-weight"]) value.style.removeProperty(p); // the size oldtype.js gave it as the big total
      (value.closest(".totals-container") || value.closest(".totals")).after(box);
      foot.classList.add("os26-has-costs");
    }
    foot.querySelector(".os26-cost-items").textContent = say("Items total");
    box.dataset.for = String(cart.total_price);
    box.innerHTML = rows(cart, ship, say, sayf);
    box.setAttribute("aria-busy", String(ship === undefined)); // a screen reader is told the figures are on their way, the moving blocks are for the eye
    foot.classList.toggle("os26-costs-known", ship != null);
  };
  const clear = (foot) => {
    foot.querySelectorAll(".os26-costs, .os26-cost-items").forEach((n) => n.remove());
    foot.classList.remove("os26-has-costs", "os26-costs-known");
  };
  // a foot with no lines yet, or with those of another total
  const due = (f) => { const box = f.querySelector(".os26-costs"); return !box || Number(box.dataset.for) !== Number(f.querySelector(".totals__total-value").textContent.replace(/\D/g, "")); };
  const draw = async () => {
    const todo = feet().filter(due);
    if (!todo.length) return;
    todo.forEach((f) => f.querySelector(".os26-costs") && clear(f));
    const mine = (last += 1);
    const cart = await fetch(`${root()}cart.js`, { headers: json, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (mine !== last || !cart) return;
    // only under the total this cart has: a drawer that still shows the cart before is redrawn by the theme, and comes back here
    const mineToo = () => feet().filter((f) => cart.item_count && same(f, cart));
    mineToo().forEach((f) => put(f, cart, undefined));
    markPreorders(cart);
    const notes = await settleNotes(cart); // a changed quantity may go past the stock, or back under it
    if (notes.changed) { if (page) window.location.reload(); else refillDrawer(); return; }
    const ship = await shippingOf(cart);
    if (mine !== last) return;
    shown = { cart, ship };
    // a drawer closed meanwhile gets its figure too: it would show "…" when it is opened again
    [...document.querySelectorAll(FOOTS)].filter((f) => cart.item_count && f.querySelector(".os26-costs") && same(f, cart)).forEach((f) => put(f, cart, ship));
  };
  let timer = 0;
  const soon = () => {
    if (!feet().some(due)) return;
    clearTimeout(timer); timer = setTimeout(draw, 80);
  };
  for (const el of [d, page]) if (el) new MutationObserver(soon).observe(el, { childList: true, subtree: true });
  if (d) new MutationObserver(soon).observe(d, { attributes: true, attributeFilter: ["class"] });
  onLang(() => { // an older cart's figures are never drawn again: that foot is asked for anew
    for (const f of document.querySelectorAll(FOOTS)) { if (!f.querySelector(".os26-costs")) continue; clear(f); if (shown && same(f, shown.cart)) put(f, shown.cart, shown.ship); }
    soon();
  });
  soon();
}
