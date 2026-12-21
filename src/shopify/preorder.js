/* Pre-orders must always be buyable (the user, 12-20: "不能出现这个，预定依然可以付款"). A machine out of stock sells as a
   pre-order: its option keeps selling at 0 and carries a selling plan (syncX).
   - The redesign's own pages (menu, home, list) sent the add without the plan, and the order looked like one from stock.
     os26-product-data.liquid now gives the plan with each option that is on pre-order; cart.js sends it.
   - When the store still answers "already sold out" for such an option, the reason is not stock: the cart carries an
     address the store does not ship to (Alaska, Hawaii, a territory). The visitor reads that, not "sold out", and the
     button works again (the theme locks it). Asking again does not help, so nothing is repeated.
   Plan ids are always read from the page: saving the campaign makes new ones. Kept by scripts/check-preorder.mjs. */
import { tf } from "../i18n.js";
import { PAGES, oldPageKey } from "./pagetext.js";
import { OLD_PAGE, shopData } from "./shop.js";

const PHONE = "(626) 800-4130";
const ADD = /\/cart\/add(\.js)?(\?|$)/;

/** The pre-order plan of an option (id), or null when it sells from stock. */
export function planOf(id) {
  const own = typeof window !== "undefined" && window.OneLaserPreorderPlans?.[id];
  if (own) return own;
  for (const p of Object.values(shopData().live || {})) for (const v of p.v || []) if (String(v[0]) === String(id)) return v[5] || null;
  return null;
}

/** The single pre-order item an add request asks for ({ id }), or null (several items, or none on pre-order). */
export function preorderIn(body) {
  let item = null;
  if (typeof FormData !== "undefined" && body instanceof FormData) item = { id: body.get("id"), plan: body.get("selling_plan") };
  else if (typeof body === "string") {
    try {
      const b = JSON.parse(body);
      const one = Array.isArray(b.items) ? (b.items.length === 1 ? b.items[0] : null) : b;
      item = one && { id: one.id, plan: one.selling_plan };
    } catch { return null; }
  }
  return item?.id && (item.plan || planOf(item.id)) ? item : null;
}

/** The same request, each item on pre-order with the plan it left out; plans already named are kept. */
export function withPlans(body) {
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    const plan = !body.get("selling_plan") && body.get("id") && planOf(body.get("id"));
    if (plan) body.set("selling_plan", plan);
    return body;
  }
  if (typeof body !== "string") return body;
  try {
    const b = JSON.parse(body);
    let changed = false;
    for (const it of Array.isArray(b.items) ? b.items : [b]) {
      const plan = it?.id && !it.selling_plan && planOf(it.id);
      if (plan) { it.selling_plan = plan; changed = true; }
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
    const item = preorderIn(init.body);
    const r = await own.call(this, input, { ...init, body: withPlans(init.body) }); // one request, every line with its plan
    if (!item) return r;
    if (!(await soldOut(r))) return r;
    const english = OLD_PAGE() && !PAGES[oldPageKey()]; // a page without a word list stays English
    const say = english ? REFUSED.replace("{phone}", PHONE) : tf(REFUSED, { phone: PHONE });
    setTimeout(() => unlock(item.id), 300);
    return new Response(JSON.stringify({ status: 422, message: say, description: say }), { status: 422, headers: { "Content-Type": "application/json" } });
  };
}

/** The pre-order button (syncX app) submits the product form itself. "Frequently bought together" (Selleasy app) puts
    the ticked items in the cart only when the theme's own add button is clicked, so with a pre-order they were left out
    (the user, 12-21). The pre-order button now clicks the theme's button: Selleasy adds what is ticked, then the machine
    goes in, with its plan (guardPreorders). Anything unexpected on the page, and the app's own way stays. */
export function preorderWithExtras(e) {
  const pre = e.target.closest?.("#spb__pre-order-button");
  if (!pre || pre.disabled) return;
  const real = pre.closest("product-form")?.querySelector('button[name="add"]');
  const id = real?.form?.querySelector('[name="id"]')?.value;
  if (!real || real.disabled || !id || !planOf(id)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (real.classList.contains("loading")) return; // the add before is still on its way
  real.removeAttribute("aria-disabled"); // left by the theme after a refusal
  real.click();
}
