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
/** What the page knows of an option that goes on selling: { words: "Ships within 30 business days", left: in stock }, or null. */
export function stockOf(id) {
  for (const p of Object.values(shopData().live || {})) for (const v of p.v || []) if (String(v[0]) === String(id)) return v[5] ? { words: v[5], left: Number(v[6]) || 0 } : null;
  return null;
}
/** The note of an option that is out of stock, or null when it sells from stock. */
export function noteOf(id) {
  const own = typeof window !== "undefined" && window.OneLaserPreorderNote?.(id);
  if (own) return own;
  const s = stockOf(id);
  return s && s.left <= 0 ? s.words : null;
}
/** The syncX plan of an option, or a plan like it: the only kind the note takes the place of. */
const syncx = (item) => { const d = item?.selling_plan_allocation?.selling_plan?.description || ""; return /"displayCondition":/.test(d) ? d : ""; };
/** The ship words of such a plan: its message, or its date while that is still to come. */
export function planWords(d) {
  const end = /"endDate":"([^"]+)"/.exec(d)?.[1];
  if (end && new Date(end) <= new Date()) return "Yes"; // an ended campaign promises nothing (snippets/os26-preorder-plan.liquid)
  const say = /"deliveryMessage":"([^"\\]+)"/.exec(d)?.[1];
  if (say) return say;
  const day = new Date(/"deliveryDate":"([^"]+)"/.exec(d)?.[1] || "");
  return day > new Date() ? `Ships by ${day.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric" })}` : "Yes";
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

/** A plan that is not the pre-order app's, chosen on purpose: that line keeps it. */
const other = (id, plan) => { const own = window.OneLaserPreorderPlans?.[id]; return !!(plan && own && String(plan) !== String(own) && !String(window.OneLaserPreorderAppPlans || "").includes(`,${plan},`)); };

/** The same request, each item on pre-order with its note and without the app's plan. */
export function withNotes(body) {
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    const note = body.get("id") && noteOf(body.get("id"));
    if (note && !other(body.get("id"), body.get("selling_plan"))) { body.delete("selling_plan"); body.set(`properties[${NOTE}]`, note); }
    return body;
  }
  if (typeof body !== "string") return body;
  try {
    const b = JSON.parse(body);
    let changed = false;
    for (const it of Array.isArray(b.items) ? b.items : [b]) {
      const note = it?.id && noteOf(it.id);
      if (note && !other(it.id, it.selling_plan)) { delete it.selling_plan; it.properties = { ...it.properties, [NOTE]: note }; changed = true; }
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

/** The first line of a cart whose note is not right, as { line, item, note }, or null. Right is:
    - out of stock: the option's words, "Ships within 30 business days";
    - more in the cart than in stock: how many of them wait, "1 of 2, ships within 30 business days" (gpt-review 12-21,
      blocked: the whole order looked like one from stock); lines of the same option use the stock up in their order;
    - all in stock: none;
    - with the app's plan (a cart from before 12-21, which gets no express buttons): the note in its place.
    An option the page knows nothing of keeps what it has. */
export function wrongNote(cart) {
  const used = new Map();
  for (const [i, item] of (cart.items || []).entries()) {
    const id = item.variant_id, s = stockOf(id), plan = syncx(item);
    if (item.selling_plan_allocation && !plan) continue; // a subscription, or another app's plan
    const has = item.properties?.[NOTE] || null;
    let note = plan ? planWords(plan) : has;
    if (s) {
      const from = Math.max(0, s.left - (used.get(id) || 0));
      const wait = Math.max(0, item.quantity - from);
      used.set(id, (used.get(id) || 0) + item.quantity);
      note = !wait ? null : wait === item.quantity ? s.words : `${wait} of ${item.quantity}${s.words === "Yes" ? "" : `, ${s.words[0].toLowerCase()}${s.words.slice(1)}`}`;
    }
    if (plan || note !== has) return { line: i + 1, item, note };
  }
  return null;
}

/** The lines of a written quote ({ id, qty, note }) with the note each would carry in a cart, by the same rule. Nothing is sent. */
export function notedLines(items) {
  const cart = { items: items.map((i) => ({ variant_id: i.id, quantity: i.qty, properties: { [NOTE]: i.note || noteOf(i.id) || "" } })) };
  for (let n = 0; n < items.length; n += 1) { const w = wrongNote(cart); if (!w) break; w.item.properties[NOTE] = w.note || ""; }
  return items.map((i, n) => ({ ...i, note: cart.items[n].properties[NOTE] }));
}

/** Puts the notes of a cart right, one line at a time, each on the cart the store has just answered with. Same items,
    quantities and prices. Resolves to { cart, changed }; a line the store will not change ends it, with nothing lost. */
export async function settleNotes(cart, ask = (url, o) => window.fetch(url, o)) {
  const url = `${window.Shopify?.routes?.root || "/"}cart/change.js`;
  let changed = false;
  try {
    for (let turn = 0; turn < 20; turn += 1) {
      const w = wrongNote(cart);
      if (!w) break;
      const properties = { ...w.item.properties };
      if (w.note || properties[NOTE] != null) properties[NOTE] = w.note || ""; // the store takes no property away: an empty one is not shown
      // by line number, as Shopify asks for a change of selling plan
      const r = await ask(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ line: w.line, quantity: w.item.quantity, properties, ...(w.item.selling_plan_allocation && { selling_plan: null }) }) });
      const next = r.ok ? await r.json() : null;
      if (!next?.items || next.item_count !== cart.item_count) return { cart: next?.items ? next : cart, changed };
      const again = wrongNote(next);
      if (again && again.line === w.line && again.item.variant_id === w.item.variant_id) return { cart: next, changed }; // taken, but not kept: do not ask for ever
      cart = next;
      changed = true;
    }
  } catch { /* no answer: the next look at the cart tries again */ }
  return { cart, changed };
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
