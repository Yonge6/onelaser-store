/* Pre-orders must always be buyable (the user, 12-20: "不能出现这个，预定依然可以付款"). A machine out of stock sells as a
   pre-order: its option keeps selling at 0 and carries a selling plan (syncX). Two things went wrong:
   - The store sometimes answers such an add with "already sold out" although the option is on sale, and takes the very
     same request a moment later. A refusal puts nothing in the cart, so it is sent again, up to three times. If it is
     still refused, the visitor reads what to do instead of "sold out", and the button works again (the theme locks it).
   - The redesign's own pages (menu, home, list) sent the add without the plan, and the order looked like one from stock.
     os26-product-data.liquid now gives the plan with each option that is on pre-order; cart.js sends it.
   Plan ids are always read from the page: saving the campaign makes new ones. Kept by scripts/check-preorder.mjs. */
import { tf } from "../i18n.js";
import { PAGES, oldPageKey } from "./pagetext.js";
import { OLD_PAGE, shopData } from "./shop.js";

const PHONE = "(626) 800-4130";
const ADD = /\/cart\/add(\.js)?(\?|$)/;
const WAITS = [800, 1600, 2600];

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

const soldOut = async (r) => {
  if (r?.status !== 422) return false;
  const e = await r.clone().json().catch(() => ({}));
  return /sold out/i.test(`${e.description || ""} ${e.message || ""}`);
};

/** Sends a pre-order add; "sold out" is asked again. Resolves to the last answer, and whether it is still that refusal. */
export async function sendPreorder(send, waits = WAITS) {
  let r = await send();
  for (const ms of waits) {
    if (!(await soldOut(r))) return { r, refused: false };
    await new Promise((done) => setTimeout(done, ms));
    r = await send();
  }
  return { r, refused: await soldOut(r) };
}

const RETRY = "Your pre-order wasn't added. Please try again in a minute, or call {phone}.";
/* The theme's product form locks its button after any refusal, so a second click did nothing. */
const unlock = () => document.querySelectorAll('product-form [type="submit"][aria-disabled="true"]').forEach((b) => {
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
    if (!ADD.test(url) || !preorderIn(init?.body)) return own.call(this, input, init);
    const { r, refused } = await sendPreorder(() => own.call(this, input, init));
    if (!refused) return r;
    const english = OLD_PAGE() && !PAGES[oldPageKey()]; // a page without a word list stays English
    const say = english ? RETRY.replace("{phone}", PHONE) : tf(RETRY, { phone: PHONE });
    setTimeout(unlock, 300);
    return new Response(JSON.stringify({ status: 422, message: say, description: say }), { status: 422, headers: { "Content-Type": "application/json" } });
  };
}
