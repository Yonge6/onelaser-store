/* Pre-orders must always be buyable (the user, 12-20: "不能出现这个，预定依然可以付款"), and with the real express buttons
   (12-21: "需要真实的快捷支付"). A machine out of stock sells as a pre-order: its option keeps selling at 0. Its line goes to
   the cart with a note, "Pre-order: Ships within 30 business days" (a line item property: on the cart, the checkout, the
   order and its emails), and WITHOUT the pre-order app's selling plan: Shopify draws no express buttons on a cart that
   holds one (tried both ways on 12-21). The plan stays on the product and says which options are on pre-order.
   - Every add gets the note, from the machine pages (theme-patches/preorder-selling-plan-guard.liquid) and from the
     redesign's own (menu, home, list: os26-product-data.liquid gives the words, cart.js sends them).
   - When the store still answers "already sold out", the reason is not stock: the cart carries an address the store
     does not ship to (Alaska, Hawaii, a territory). The visitor reads that, and the button works again.
   Kept by scripts/check-preorder.mjs. */
import { tf } from "../i18n.js";
import { PAGES, oldPageKey } from "./pagetext.js";
import { OLD_PAGE, shopData } from "./shop.js";

const PHONE = "(626) 800-4130";
const ADD = /\/cart\/add(\.js)?(\?|$)/;

/** The name of the note on the line, as the order shows it. */
export const NOTE = "Pre-order";
/** The note of an option on pre-order ("Ships within 30 business days"), or null when it sells from stock. */
export function noteOf(id) {
  const own = typeof window !== "undefined" && window.OneLaserPreorderNote?.(id);
  if (own) return own;
  for (const p of Object.values(shopData().live || {})) for (const v of p.v || []) if (String(v[0]) === String(id)) return v[5] || null;
  return null;
}

/** The single pre-order item an add request asks for (its id), or null (several items, or none on pre-order). */
export function preorderIn(body) {
  let id = null;
  if (typeof FormData !== "undefined" && body instanceof FormData) id = body.get("id");
  else if (typeof body === "string") {
    try {
      const b = JSON.parse(body);
      id = (Array.isArray(b.items) ? (b.items.length === 1 ? b.items[0] : null) : b)?.id;
    } catch { return null; }
  }
  return id && noteOf(id) ? id : null;
}

/** The same request, each item on pre-order with its note and without the app's plan. */
export function withNotes(body) {
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    const note = body.get("id") && noteOf(body.get("id"));
    if (note) { body.delete("selling_plan"); body.set(`properties[${NOTE}]`, note); }
    return body;
  }
  if (typeof body !== "string") return body;
  try {
    const b = JSON.parse(body);
    let changed = false;
    for (const it of Array.isArray(b.items) ? b.items : [b]) {
      const note = it?.id && noteOf(it.id);
      if (note) { delete it.selling_plan; it.properties = { ...it.properties, [NOTE]: note }; changed = true; }
    }
    return changed ? JSON.stringify(b) : body;
  } catch { return body; }
}

const soldOut = async (r) => {
  if (r?.status !== 422) return false;
  const e = await r.clone().json().catch(() => ({}));
  return /sold out/i.test(`${e.description || ""} ${e.message || ""}`);
};

const REFUSED = "We couldn't add this pre-order. If it ships outside the lower 48 states, call {phone} and we'll arrange it.";
/* The theme's product form locks its button after any refusal, so a second click did nothing. */
const unlock = (id) => document.querySelectorAll('product-form [type="submit"][aria-disabled="true"]').forEach((b) => {
  if (String(b.form?.elements?.id?.value || "") !== String(id)) return; // this request's button, no other product's
  b.removeAttribute("aria-disabled");
  const said = b.querySelector(".sold-out-message");
  if (said) { said.classList.add("hidden"); b.querySelector("span.hidden:not(.sold-out-message)")?.classList.remove("hidden"); }
});

/** Every add of the page goes through window.fetch: the theme's form, the pre-order app's button, the gift script, ours. */
export function guardPreorders() {
  if (typeof window === "undefined" || typeof window.fetch !== "function" || window.__os26Preorders) return;
  window.__os26Preorders = true;
  const own = window.fetch;
  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : input?.url || String(input || "");
    if (!ADD.test(url) || !init?.body) return own.call(this, input, init);
    const id = preorderIn(init.body);
    const r = await own.call(this, input, { ...init, body: withNotes(init.body) }); // one request, every pre-order line with its note
    if (!id) return r;
    if (!(await soldOut(r))) return r;
    const english = OLD_PAGE() && !PAGES[oldPageKey()]; // a page without a word list stays English
    const say = english ? REFUSED.replace("{phone}", PHONE) : tf(REFUSED, { phone: PHONE });
    setTimeout(() => unlock(id), 300);
    return new Response(JSON.stringify({ status: 422, message: say, description: say }), { status: 422, headers: { "Content-Type": "application/json" } });
  };
}

/** A cart filled before 12-21 holds its pre-orders with the app's plan, and so without express buttons (the user,
    12-21: "4个快速结算按钮不见了"). Each such line is changed once, as the page loads: the same item, quantity and price,
    the note in place of the plan. Another kind of plan (a subscription) is left alone. Resolves true when a line changed. */
export async function noteOldPreorders(ask = (url, o) => window.fetch(url, o)) {
  const root = window.Shopify?.routes?.root || "/";
  const json = { "Content-Type": "application/json", Accept: "application/json" };
  let changed = false;
  try {
    const r = await ask(`${root}cart.js`, { headers: json, cache: "no-store" });
    if (!r.ok) return false;
    for (const item of (await r.json()).items || []) {
      const words = item.selling_plan_allocation?.selling_plan?.description || "";
      if (!/"displayCondition":/.test(words)) continue; // syncX writes this on its pre-order plans
      const note = /"deliveryMessage":"([^"\\]+)"/.exec(words)?.[1] || "Yes";
      const a = await ask(`${root}cart/change.js`, { method: "POST", headers: json, body: JSON.stringify({ id: item.key, quantity: item.quantity, selling_plan: null, properties: { ...item.properties, [NOTE]: note } }) });
      if (!a.ok) return changed; // the line stays as it was; checkout works with it
      changed = true;
    }
  } catch { /* no answer: the cart is as it was, or the next page looks again */ }
  return changed;
}

/** The pre-order button (syncX app) submits the product form itself. "Frequently bought together" (Selleasy app) puts
    the ticked items in the cart only when the theme's own add button is clicked, so with a pre-order they were left out
    (the user, 12-21). The pre-order button now clicks the theme's button: Selleasy adds what is ticked, then the machine
    goes in, with its note (guardPreorders). Anything unexpected on the page, and the app's own way stays. */
export function preorderWithExtras(e) {
  const pre = e.target.closest?.("#spb__pre-order-button");
  if (!pre || pre.disabled) return;
  const real = pre.closest("product-form")?.querySelector('button[name="add"]');
  const id = real?.form?.querySelector('[name="id"]')?.value;
  if (!real || real.disabled || !id || !noteOf(id)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (real.classList.contains("loading")) return; // the add before is still on its way
  real.removeAttribute("aria-disabled"); // left by the theme after a refusal
  real.form.querySelectorAll('input[type="hidden"][name="selling_plan"]').forEach((x) => x.remove()); // left by the app
  real.click();
}
